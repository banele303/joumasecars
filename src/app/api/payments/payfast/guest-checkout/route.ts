import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import * as z from "zod";
import { db } from "@/lib/db";
import { getPayFastConfig } from "@/lib/payfast/config";
import { buildRedirectUrl } from "@/lib/payfast/utils";
import { BobGoClient } from "@/lib/bobgo/client";
import { getDeliveryDetailsForStoreByCountry, getShippingDetails } from "@/queries/product";
import {
  checkGuestCheckoutRateLimit,
  createGuestOrderCookieValue,
  GUEST_ORDERS_COOKIE,
} from "@/lib/guest-checkout";

const GuestCheckoutSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters.")
    .max(50, "First name cannot exceed 50 characters.")
    .regex(/^[\p{L}\p{M}\s.'-]+$/u, "First name contains invalid characters."),
  lastName: z
    .string()
    .trim()
    .min(2, "Last name must be at least 2 characters.")
    .max(50, "Last name cannot exceed 50 characters.")
    .regex(/^[\p{L}\p{M}\s.'-]+$/u, "Last name contains invalid characters."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number.")
    .max(20, "Phone number is too long.")
    .regex(/^\+?[\d\s\-()]{7,20}$/, "Invalid phone number format."),
  address1: z
    .string()
    .trim()
    .min(5, "Street address must be at least 5 characters.")
    .max(120, "Street address is too long."),
  address2: z.string().trim().max(120).optional().default(""),
  city: z
    .string()
    .trim()
    .min(2, "City / Suburb is required.")
    .max(60, "City name is too long."),
  state: z
    .string()
    .trim()
    .min(2, "Province / State is required.")
    .max(60, "Province name is too long."),
  zip_code: z
    .string()
    .trim()
    .min(2, "Postal code is required.")
    .max(20, "Postal code is too long."),
  countryId: z.string().min(1, "Country is required."),
  shippingService: z.string().optional(),
  shippingFee: z.number().nonnegative().optional(),
  couponCode: z.string().trim().optional(),
  website: z.string().optional(), // Honeypot field
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        sizeId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Your cart is empty."),
});

export async function POST(req: NextRequest) {
  try {
    const fwd = req.headers.get("x-forwarded-for");
    const clientIp = fwd
      ? fwd.split(",")[0].trim()
      : req.headers.get("x-real-ip") || "unknown";

    const rateCheck = checkGuestCheckoutRateLimit(clientIp);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many checkout attempts. Please try again in ${rateCheck.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = GuestCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Invalid checkout details." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot check: bots often fill hidden fields
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    // Validate PayFast config before creating DB records
    let cfg;
    try {
      cfg = getPayFastConfig();
    } catch {
      return NextResponse.json(
        { error: "PayFast payment gateway is not configured. Please contact support." },
        { status: 503 }
      );
    }

    // Validate country exists
    const dbCountry = await db.country.findUnique({
      where: { id: data.countryId },
    });
    if (!dbCountry) {
      return NextResponse.json({ error: "Selected country not found." }, { status: 400 });
    }

    // Validate items strictly from DB (server-side pricing & stock)
    const validatedItems = await Promise.all(
      data.items.map(async (item) => {
        const product = await db.product.findUnique({
          where: { id: item.productId },
          include: {
            store: true,
            freeShipping: {
              include: { eligibaleCountries: true },
            },
            variants: {
              where: { id: item.variantId },
              include: {
                sizes: { where: { id: item.sizeId } },
                images: true,
              },
            },
          },
        });

        if (
          !product ||
          product.variants.length === 0 ||
          product.variants[0].sizes.length === 0
        ) {
          throw new Error("One or more items in your cart are no longer available.");
        }

        const variant = product.variants[0];
        const size = variant.sizes[0];

        if (size.quantity < item.quantity) {
          throw new Error(
            `Only ${size.quantity} unit(s) left in stock for ${product.name}.`
          );
        }

        const price = size.discount
          ? size.price - size.price * (size.discount / 100)
          : size.price;

        let details = {
          shippingFee: 0,
          extraShippingFee: 0,
          isFreeShipping: false,
        };

        const tempDetails = await getShippingDetails(
          product.shippingFeeMethod,
          { name: dbCountry.name, code: dbCountry.code, city: "" },
          product.store,
          product.freeShipping
        );
        if (typeof tempDetails !== "boolean") {
          details = tempDetails;
        }

        let itemShippingFee = 0;
        if (product.shippingFeeMethod === "ITEM") {
          itemShippingFee =
            item.quantity === 1
              ? details.shippingFee
              : details.shippingFee + details.extraShippingFee * (item.quantity - 1);
        } else if (product.shippingFeeMethod === "WEIGHT") {
          itemShippingFee = details.shippingFee * variant.weight * item.quantity;
        } else if (product.shippingFeeMethod === "FIXED") {
          itemShippingFee = details.shippingFee;
        }

        return {
          productId: product.id,
          variantId: variant.id,
          sizeId: size.id,
          productSlug: product.slug,
          variantSlug: variant.slug,
          storeId: product.storeId,
          sku: variant.sku,
          name: `${product.name}${
            variant.variantName && variant.variantName !== product.name
              ? ` · ${variant.variantName}`
              : ""
          }`,
          image: variant.images?.[0]?.url || "",
          size: size.size,
          quantity: item.quantity,
          price,
          shippingFee: itemShippingFee,
          totalPrice: price * item.quantity + itemShippingFee,
        };
      })
    );

    // Server-side BobGo shipping rate verification
    let verifiedShippingFee: number | undefined = data.shippingFee;
    let verifiedShippingService: string | undefined = data.shippingService;

    try {
      const parcels = validatedItems.map((i) => ({
        submitted_length_cm: 30,
        submitted_width_cm: 20,
        submitted_height_cm: 10,
        submitted_weight_kg: Math.max(1, i.quantity || 1),
      }));

      const rates = await BobGoClient.getRates({
        collection_address: {
          street_address: "123 Main St",
          local_area: "Sandton",
          city: "Johannesburg",
          zone: "Gauteng",
          country: "ZA",
          code: "2196",
        },
        delivery_address: {
          street_address: data.address1,
          local_area: data.city,
          city: data.city,
          zone: data.state,
          country: dbCountry.code || "ZA",
          code: data.zip_code,
        },
        parcels,
      });

      if (Array.isArray(rates) && rates.length > 0) {
        const matched = rates.find(
          (r) =>
            `${r.courier_name} - ${r.service_level_name}` === data.shippingService
        );
        const chosen =
          matched || [...rates].sort((a, b) => a.total_charge - b.total_charge)[0];
        verifiedShippingFee = chosen.total_charge;
        verifiedShippingService = `${chosen.courier_name} - ${chosen.service_level_name}`;
      }
    } catch (rateErr) {
      console.warn("Guest checkout BobGo rate verification fallback:", rateErr);
    }

    // Optional coupon validation
    let validCoupon: { id: string; discount: number; storeId: string } | null = null;
    if (data.couponCode) {
      const coupon = await db.coupon.findUnique({
        where: { code: data.couponCode },
      });
      if (coupon) {
        const now = new Date();
        if (new Date(coupon.startDate) <= now && new Date(coupon.endDate) >= now) {
          validCoupon = {
            id: coupon.id,
            discount: coupon.discount,
            storeId: coupon.storeId,
          };
        }
      }
    }

    // Create an isolated guest User record (never collides with or accesses registered Clerk users)
    const guestUuid = crypto.randomUUID();
    const guestUserId = `guest_${guestUuid}`;
    const guestSyntheticEmail = `guest+${guestUuid}@guest.joumasecars.africa`;

    const address2WithEmail = data.address2
      ? `${data.address2} | Email: ${data.email}`
      : `Email: ${data.email}`;

    const guestUser = await db.user.create({
      data: {
        id: guestUserId,
        name: `${data.firstName} ${data.lastName}`,
        email: guestSyntheticEmail,
        picture: "/assets/images/default-user.avif",
        role: "USER",
      },
    });

    const shippingAddress = await db.shippingAddress.create({
      data: {
        userId: guestUser.id,
        countryId: dbCountry.id,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        address1: data.address1,
        address2: address2WithEmail,
        city: data.city,
        state: data.state,
        zip_code: data.zip_code,
        default: false,
      },
    });

    // Group items by store
    type GroupedItems = { [storeId: string]: typeof validatedItems };
    const groupedItems = validatedItems.reduce<GroupedItems>((acc, item) => {
      if (!acc[item.storeId]) acc[item.storeId] = [];
      acc[item.storeId].push(item);
      return acc;
    }, {});

    const order = await db.order.create({
      data: {
        userId: guestUser.id,
        shippingAddressId: shippingAddress.id,
        orderStatus: "Pending",
        paymentStatus: "Pending",
        subTotal: 0,
        shippingFees: 0,
        total: 0,
      },
    });

    let orderTotalPrice = 0;
    let orderShippingFee = 0;
    const storeIds = Object.keys(groupedItems);

    for (let idx = 0; idx < storeIds.length; idx++) {
      const storeId = storeIds[idx];
      const items = groupedItems[storeId];

      const groupedTotalPrice = items.reduce((acc, i) => acc + i.totalPrice, 0);
      const groupShippingFees = items.reduce((acc, i) => acc + i.shippingFee, 0);
      const itemsSubTotal = groupedTotalPrice - groupShippingFees;

      const { shippingService, deliveryTimeMin, deliveryTimeMax } =
        await getDeliveryDetailsForStoreByCountry(storeId, dbCountry.id);

      let discountedAmount = 0;
      const couponApplies = validCoupon && validCoupon.storeId === storeId;
      if (couponApplies && validCoupon) {
        discountedAmount = (itemsSubTotal * validCoupon.discount) / 100;
      }

      const finalGroupShippingFee =
        verifiedShippingFee !== undefined
          ? idx === 0
            ? verifiedShippingFee
            : 0
          : groupShippingFees;

      const finalShippingService =
        verifiedShippingService || shippingService || "BobGo Courier";

      const totalAfterDiscount = Math.max(0, itemsSubTotal - discountedAmount);

      const orderGroup = await db.orderGroup.create({
        data: {
          orderId: order.id,
          storeId,
          status: "Pending",
          subTotal: itemsSubTotal,
          shippingFees: finalGroupShippingFee,
          total: totalAfterDiscount + finalGroupShippingFee,
          shippingService: finalShippingService,
          shippingDeliveryMin: deliveryTimeMin || 2,
          shippingDeliveryMax: deliveryTimeMax || 5,
          couponId: couponApplies && validCoupon ? validCoupon.id : null,
        },
      });

      for (const item of items) {
        await db.orderItem.create({
          data: {
            orderGroupId: orderGroup.id,
            productId: item.productId,
            variantId: item.variantId,
            sizeId: item.sizeId,
            productSlug: item.productSlug,
            variantSlug: item.variantSlug,
            sku: item.sku,
            storeId: item.storeId,
            name: item.name,
            image: item.image,
            size: item.size,
            quantity: item.quantity,
            price: item.price,
            shippingFee: item.shippingFee,
            totalPrice: item.totalPrice,
          },
        });
      }

      orderTotalPrice += totalAfterDiscount + finalGroupShippingFee;
      orderShippingFee += finalGroupShippingFee;
    }

    const updatedOrder = await db.order.update({
      where: { id: order.id },
      data: {
        subTotal: orderTotalPrice - orderShippingFee,
        shippingFees: orderShippingFee,
        total: orderTotalPrice,
      },
    });

    // Build PayFast redirect
    let amount = updatedOrder.total;
    if (cfg.mode === "sandbox" && amount > 10000) {
      amount = 10000;
    }
    const amountStr = amount.toFixed(2);

    const entries: Array<[string, string]> = [
      ["merchant_id", cfg.merchantId],
      ["merchant_key", cfg.merchantKey],
      ["return_url", cfg.returnUrl],
      ["cancel_url", cfg.cancelUrl],
      ["notify_url", cfg.notifyUrl],
      ["name_first", data.firstName],
      ["name_last", data.lastName],
      ["email_address", data.email],
      ["m_payment_id", updatedOrder.id],
      ["amount", amountStr],
      ["item_name", `Order ${updatedOrder.id}`],
    ];

    const paymentRequest: Record<string, string> = {};
    for (const [k, v] of entries) {
      if (v !== undefined && v !== null && String(v) !== "") {
        paymentRequest[k] = v;
      }
    }

    const redirect = buildRedirectUrl(paymentRequest as any);

    const existingCookie = req.cookies.get(GUEST_ORDERS_COOKIE)?.value;
    const nextCookieVal = createGuestOrderCookieValue(
      existingCookie,
      updatedOrder.id
    );

    const res = NextResponse.json({
      orderId: updatedOrder.id,
      redirect,
      total: updatedOrder.total,
      contentIds: validatedItems.map((i) => i.productId),
    });

    res.cookies.set(GUEST_ORDERS_COOKIE, nextCookieVal, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (e: any) {
    console.error("Guest checkout error:", e);
    return NextResponse.json(
      { error: e?.message || "Failed to process guest checkout." },
      { status: 500 }
    );
  }
}
