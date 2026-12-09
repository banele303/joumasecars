"use client";
import { CartWithCartItemsType, UserShippingAddressType } from "@/lib/types";
import { BobGoRate } from "@/lib/bobgo/types";
import { CartItem, Country, ShippingAddress } from "@prisma/client";
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import UserShippingAddresses from "../shared/shipping-addresses/shipping-addresses";
import CheckoutProductCard from "../cards/checkout-product";
import PlaceOrderCard from "../cards/place-order";
import GuestCheckoutForm, { GuestCheckoutValues } from "./guest-checkout-form";
import { Country as CountryType } from "@/lib/types";
import CountryNote from "../shared/country-note";
import { updateCheckoutProductstWithLatest } from "@/queries/user";
import { trackCheckoutStarted } from "@/lib/posthog-tracking";
import { useCartStore } from "@/cart-store/useCartStore";
import useFromStore from "@/hooks/useFromStore";

interface Props {
  isGuest?: boolean;
  cart: CartWithCartItemsType | null;
  countries: Country[];
  addresses: UserShippingAddressType[];
  userCountry: CountryType;
}

const CheckoutContainer: FC<Props> = ({
  isGuest = false,
  cart,
  countries,
  addresses,
  userCountry,
}) => {
  const storeCartItems = useFromStore(useCartStore, (state) => state.cart);

  const defaultCountryId = useMemo(() => {
    const za = countries.find(
      (c) => c.code === "ZA" || c.name.toLowerCase() === "south africa"
    );
    return za?.id || countries[0]?.id || "";
  }, [countries]);

  const [guestValues, setGuestValues] = useState<GuestCheckoutValues>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    zip_code: "",
    countryId: defaultCountryId,
    website: "",
  });
  const [guestErrors, setGuestErrors] = useState<
    Partial<Record<keyof GuestCheckoutValues, string>>
  >({});

  const initialGuestCart: CartWithCartItemsType = useMemo(() => {
    const items = storeCartItems || [];
    const mappedItems: CartItem[] = items.map((item, idx) => ({
      id: `guest-item-${idx}-${item.variantId}-${item.sizeId}`,
      productId: item.productId,
      variantId: item.variantId,
      sizeId: item.sizeId,
      productSlug: item.productSlug,
      variantSlug: item.variantSlug,
      sku: "",
      name: item.name,
      image: item.image,
      size: item.size,
      price: item.price,
      quantity: item.quantity,
      shippingFee: item.shippingFee || 0,
      totalPrice: item.price * item.quantity,
      cartId: "guest-cart",
      storeId: "",
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    const subTotal = mappedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return {
      id: "guest-cart",
      userId: "guest",
      couponId: null,
      coupon: null,
      shippingFees: 0,
      subTotal,
      total: subTotal,
      createdAt: new Date(),
      updatedAt: new Date(),
      cartItems: mappedItems,
    };
  }, [storeCartItems]);

  const [cartData, setCartData] = useState<CartWithCartItemsType>(
    cart || initialGuestCart
  );

  // Keep guest cartData synced with Zustand store until a rate overrides shippingFees
  useEffect(() => {
    if (isGuest) {
      setCartData((prev) =>
        selectedRateRef.current
          ? applyRateToCart(initialGuestCart, selectedRateRef.current)
          : initialGuestCart
      );
    }
  }, [isGuest, initialGuestCart]);

  const [selectedAddress, setSelectedAddress] =
    useState<ShippingAddress | null>(null);

  const [shippingRates, setShippingRates] = useState<BobGoRate[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [selectedRate, setSelectedRate] = useState<BobGoRate | null>(null);
  const selectedRateRef = useRef<BobGoRate | null>(null);

  const activeCountry = isGuest
    ? countries.find((c) => c.id === guestValues.countryId)
    : addresses.find((add) => add.countryId === selectedAddress?.countryId)
        ?.country;

  const cartItems = isGuest ? initialGuestCart.cartItems : cart?.cartItems || [];

  useEffect(() => {
    if (!cartItems.length) return;
    trackCheckoutStarted({
      total: cartData.total,
      itemCount: cartItems.reduce((sum, item) => sum + item.quantity, 0),
      contentIds: cartItems.map((item) => item.productId),
    });
  }, [cart?.id, isGuest]);

  const applyRateToCart = (
    prev: CartWithCartItemsType,
    rate: BobGoRate
  ): CartWithCartItemsType => {
    const discount = prev.coupon
      ? (prev.subTotal * prev.coupon.discount) / 100
      : 0;
    return {
      ...prev,
      shippingFees: rate.total_charge,
      total: Math.max(0, prev.subTotal + rate.total_charge - discount),
    };
  };

  const guestAddressReady = Boolean(
    guestValues.address1.trim().length >= 5 &&
      guestValues.city.trim().length >= 2 &&
      guestValues.state.trim().length >= 2 &&
      guestValues.zip_code.trim().length >= 2 &&
      guestValues.countryId
  );

  const fetchRatesForAddress = useCallback(
    async (
      delivery: {
        address1: string;
        city: string;
        state: string;
        zip_code: string;
        countryCode: string;
      },
      itemsToRate: CartItem[]
    ) => {
      if (!itemsToRate.length) return;

      setLoadingRates(true);
      setSelectedRate(null);
      selectedRateRef.current = null;

      try {
        const parcels = itemsToRate.map((item) => ({
          submitted_length_cm: 30,
          submitted_width_cm: 20,
          submitted_height_cm: 10,
          submitted_weight_kg: Math.max(1, item.quantity || 1),
        }));

        const collection_address = {
          street_address: "123 Main St",
          local_area: "Sandton",
          city: "Johannesburg",
          zone: "Gauteng",
          country: "ZA",
          code: "2196",
        };

        const delivery_address = {
          street_address: delivery.address1,
          local_area: delivery.city,
          city: delivery.city,
          zone: delivery.state,
          country: delivery.countryCode || "ZA",
          code: delivery.zip_code,
        };

        const res = await fetch("/api/shipping/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            collection_address,
            delivery_address,
            parcels,
          }),
        });

        const data = await res.json().catch(() => ({ rates: [] }));
        if (Array.isArray(data.rates) && data.rates.length > 0) {
          const sortedRates: BobGoRate[] = [...data.rates].sort(
            (a, b) => a.total_charge - b.total_charge
          );
          setShippingRates(sortedRates);
          const defaultRate = sortedRates[0];
          setSelectedRate(defaultRate);
          selectedRateRef.current = defaultRate;
          setCartData((prev) => applyRateToCart(prev, defaultRate));
        } else {
          setShippingRates([]);
        }
      } catch (error) {
        console.error("Failed to fetch shipping rates:", error);
        setShippingRates([]);
      } finally {
        setLoadingRates(false);
      }
    },
    []
  );

  // Signed-in rate fetching
  useEffect(() => {
    if (isGuest) return;
    if (!selectedAddress || !cartItems.length) {
      setShippingRates([]);
      setSelectedRate(null);
      selectedRateRef.current = null;
      return;
    }

    void fetchRatesForAddress(
      {
        address1: selectedAddress.address1,
        city: selectedAddress.city,
        state: selectedAddress.state,
        zip_code: selectedAddress.zip_code,
        countryCode: activeCountry?.code || "ZA",
      },
      cartItems
    );
  }, [isGuest, selectedAddress, cartItems, activeCountry?.code, fetchRatesForAddress]);

  // Guest debounced rate fetching when address fields are filled
  useEffect(() => {
    if (!isGuest) return;
    if (!guestAddressReady || !cartItems.length) {
      setShippingRates([]);
      setSelectedRate(null);
      selectedRateRef.current = null;
      return;
    }

    const timer = setTimeout(() => {
      void fetchRatesForAddress(
        {
          address1: guestValues.address1,
          city: guestValues.city,
          state: guestValues.state,
          zip_code: guestValues.zip_code,
          countryCode: activeCountry?.code || "ZA",
        },
        cartItems
      );
    }, 650);

    return () => clearTimeout(timer);
  }, [
    isGuest,
    guestAddressReady,
    guestValues.address1,
    guestValues.city,
    guestValues.state,
    guestValues.zip_code,
    activeCountry?.code,
    cartItems.length,
    fetchRatesForAddress,
  ]);

  const handleRateSelect = (rate: BobGoRate) => {
    setSelectedRate(rate);
    selectedRateRef.current = rate;
    setCartData((prev) => applyRateToCart(prev, rate));
  };

  useEffect(() => {
    if (isGuest || !cart) return;
    const hydrateCheckoutCart = async () => {
      if (!cart.cartItems.length) return;
      try {
        const updatedCart = await updateCheckoutProductstWithLatest(
          cart.cartItems,
          activeCountry
        );
        setCartData(
          selectedRateRef.current
            ? applyRateToCart(updatedCart, selectedRateRef.current)
            : updatedCart
        );
      } catch (error) {
        console.error("Failed to fetch latest checkout cart:", error);
      }
    };

    if (activeCountry) {
      void hydrateCheckoutCart();
    }
  }, [isGuest, activeCountry, cart]);

  const handleGuestFieldChange = (
    field: keyof GuestCheckoutValues,
    value: string
  ) => {
    setGuestValues((prev) => ({ ...prev, [field]: value }));
    if (guestErrors[field]) {
      setGuestErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateGuestForm = (): boolean => {
    const nextErrors: Partial<Record<keyof GuestCheckoutValues, string>> = {};
    if (guestValues.firstName.trim().length < 2) {
      nextErrors.firstName = "First name is required.";
    }
    if (guestValues.lastName.trim().length < 2) {
      nextErrors.lastName = "Last name is required.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestValues.email.trim())) {
      nextErrors.email = "Valid email address is required.";
    }
    if (!/^\+?[\d\s\-()]{7,20}$/.test(guestValues.phone.trim())) {
      nextErrors.phone = "Valid phone number is required.";
    }
    if (guestValues.address1.trim().length < 5) {
      nextErrors.address1 = "Street address is required.";
    }
    if (guestValues.city.trim().length < 2) {
      nextErrors.city = "City / Suburb is required.";
    }
    if (guestValues.state.trim().length < 2) {
      nextErrors.state = "Province is required.";
    }
    if (guestValues.zip_code.trim().length < 2) {
      nextErrors.zip_code = "Postal code is required.";
    }

    setGuestErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const guestItemsPayload = useMemo(
    () =>
      cartItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        sizeId: i.sizeId,
        quantity: i.quantity,
      })),
    [cartItems]
  );

  const effectiveCountryName =
    activeCountry?.name ||
    (selectedAddress?.countryId
      ? countries.find((c) => c.id === selectedAddress.countryId)?.name
      : undefined) ||
    (addresses.length > 0 && addresses[0]?.country?.name
      ? addresses[0].country.name
      : undefined) ||
    (userCountry?.name &&
    userCountry.name !== "United States" &&
    userCountry.name !== "United Kingdom"
      ? userCountry.name
      : "South Africa");

  if (isGuest && storeCartItems !== undefined && cartItems.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-8 text-center max-w-lg mx-auto my-8 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="text-sm text-slate-500">
          Add parts or accessories to your cart before checking out.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-full bg-orange-background hover:bg-orange-hover text-white font-bold px-6 py-2.5 text-sm transition-colors"
        >
          Browse Parts
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row px-1 sm:px-3 lg:px-0 gap-4">
      {/* Left Column on Desktop / Top & Bottom on Mobile */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Addresses or Guest Form */}
        <div className="order-1">
          {isGuest ? (
            <GuestCheckoutForm
              values={guestValues}
              onChange={handleGuestFieldChange}
              countries={countries}
              errors={guestErrors}
              loadingRates={loadingRates}
              onRefreshRates={() => {
                if (guestAddressReady) {
                  void fetchRatesForAddress(
                    {
                      address1: guestValues.address1,
                      city: guestValues.city,
                      state: guestValues.state,
                      zip_code: guestValues.zip_code,
                      countryCode: activeCountry?.code || "ZA",
                    },
                    cartItems
                  );
                }
              }}
            />
          ) : (
            <UserShippingAddresses
              addresses={addresses}
              countries={countries}
              selectedAddress={selectedAddress}
              setSelectedAddress={setSelectedAddress}
            />
          )}
          <div className="my-2">
            <CountryNote country={effectiveCountryName} />
          </div>
        </div>

        {/* Mobile PlaceOrderCard - shown directly under address on mobile screens (< lg) */}
        <div className="order-2 lg:hidden w-full my-2">
          <PlaceOrderCard
            cartData={cartData}
            setCartData={setCartData}
            shippingAddress={selectedAddress}
            shippingRates={shippingRates}
            selectedRate={selectedRate}
            onSelectRate={handleRateSelect}
            loadingRates={loadingRates}
            isGuest={isGuest}
            hasAddressReady={isGuest ? guestAddressReady : Boolean(selectedAddress)}
            guestValues={guestValues}
            guestItems={guestItemsPayload}
            onValidateGuest={validateGuestForm}
          />
        </div>

        {/* Cart items list - on mobile comes after PlaceOrderCard; on desktop comes right under address */}
        <div className="order-3 lg:order-2 w-full py-4 px-2 sm:px-4 bg-white my-3 rounded-xl shadow-sm border border-slate-100">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-3 px-2 sm:px-4">
            Order Items ({cartData.cartItems.length})
          </h2>
          <div className="relative">
            {cartData.cartItems.map((product) => (
              <CheckoutProductCard
                key={`${product.variantId}-${product.sizeId}`}
                product={product}
                isDiscounted={cartData.coupon?.storeId === product.storeId}
                deliveryLabel={
                  loadingRates
                    ? "Calculating BobGo rates..."
                    : selectedRate
                    ? `BobGo · ${selectedRate.courier_name}`
                    : "Calculated via BobGo"
                }
              />
            ))}
          </div>
        </div>
      </div>

      {/* Desktop PlaceOrderCard - visible only on lg+ screens */}
      <div className="hidden lg:block w-[380px] shrink-0">
        <PlaceOrderCard
          cartData={cartData}
          setCartData={setCartData}
          shippingAddress={selectedAddress}
          shippingRates={shippingRates}
          selectedRate={selectedRate}
          onSelectRate={handleRateSelect}
          loadingRates={loadingRates}
          isGuest={isGuest}
          hasAddressReady={isGuest ? guestAddressReady : Boolean(selectedAddress)}
          guestValues={guestValues}
          guestItems={guestItemsPayload}
          onValidateGuest={validateGuestForm}
        />
      </div>
    </div>
  );
};

export default CheckoutContainer;
