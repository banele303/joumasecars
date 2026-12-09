"use client";
import { useState } from "react";
import { Button } from "@/components/store/ui/button";
import { trackMetaAddPaymentInfo } from "@/lib/meta-pixel";
import { GuestCheckoutValues } from "./guest-checkout-form";
import { useCartStore } from "@/cart-store/useCartStore";
import toast from "react-hot-toast";

export interface GuestCartItemPayload {
  productId: string;
  variantId: string;
  sizeId: string;
  quantity: number;
}

interface Props {
  cartId: string;
  shippingAddressId: string;
  shippingFee?: number;
  shippingService?: string;
  totalAmount?: number;
  contentIds?: string[];
  disabled?: boolean;
  isGuest?: boolean;
  guestValues?: GuestCheckoutValues;
  guestItems?: GuestCartItemPayload[];
  onValidateGuest?: () => boolean;
}

export default function PayFastButton({
  cartId,
  shippingAddressId,
  shippingFee,
  shippingService,
  totalAmount,
  contentIds,
  disabled,
  isGuest = false,
  guestValues,
  guestItems,
  onValidateGuest,
}: Props) {
  const [loading, setLoading] = useState(false);
  const emptyCart = useCartStore((state) => state.emptyCart);

  const handlePayNow = async () => {
    if (isGuest) {
      if (onValidateGuest && !onValidateGuest()) {
        toast.error("Please complete all required contact & delivery fields");
        return;
      }
      if (!guestValues || !guestItems || guestItems.length === 0) {
        toast.error("Your cart is empty");
        return;
      }
      if (disabled) {
        toast.error("Please wait for delivery rates to finish calculating");
        return;
      }

      try {
        setLoading(true);
        const res = await fetch("/api/payments/payfast/guest-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...guestValues,
            shippingFee,
            shippingService,
            items: guestItems,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to start guest checkout");
        }

        if (data.redirect) {
          trackMetaAddPaymentInfo({
            value: data.total ?? totalAmount,
            currency: "ZAR",
            contentIds: data.contentIds ?? contentIds,
          });
          // Clear local cart only once PayFast redirect URL is generated
          emptyCart();
          window.location.href = data.redirect;
        } else {
          toast.error("No redirect URL returned");
        }
      } catch (e: any) {
        console.error("Guest payment initiation error:", e);
        toast.error(e.message || "Payment initiation failed");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Signed-in flow
    if (!shippingAddressId) {
      toast.error("Please add or select a shipping address first");
      return;
    }

    if (disabled) {
      toast.error("Please wait for shipping options to calculate or select an option");
      return;
    }

    try {
      setLoading(true);
      // Step 1: Create order
      const orderRes = await fetch("/api/payments/payfast/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartId,
          shippingAddressId,
          shippingFee,
          shippingService,
        }),
      });

      if (!orderRes.ok) {
        const errJson = await orderRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to create order");
      }
      const order = await orderRes.json();
      if (!order.orderId) throw new Error("Invalid order response");

      // Step 2: Initiate PayFast
      const initRes = await fetch("/api/payments/payfast/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.orderId }),
      });

      if (!initRes.ok) {
        const initErr = await initRes.json().catch(() => ({}));
        throw new Error(initErr.error || "Failed to initiate payment");
      }

      const data = await initRes.json();
      if (data.redirect) {
        trackMetaAddPaymentInfo({
          value: totalAmount ?? shippingFee,
          currency: "ZAR",
          contentIds,
        });
        window.location.href = data.redirect;
      } else {
        toast.error("No redirect URL returned");
      }
    } catch (e: any) {
      console.error("Payment initiation error:", e);
      toast.error(e.message || "Payment initiation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      disabled={loading}
      onClick={handlePayNow}
      className={`w-full py-3.5 sm:py-3 text-base font-bold shadow-md transition-all active:scale-[0.99] ${
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          Processing...
        </span>
      ) : (
        "Pay with PayFast"
      )}
    </Button>
  );
}
