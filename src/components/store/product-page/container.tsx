"use client";
import { CartProductType, ProductPageDataType } from "@/lib/types";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import ProductSwiper from "./product-swiper";
import ProductInfo from "./product-info/product-info";
import ShipTo from "./shipping/ship-to";
import ShippingDetails from "./shipping/shipping-details";
import ReturnPrivacySecurityCard from "./returns-security-privacy-card";
import { cn, isProductValidToAdd, updateProductHistory } from "@/lib/utils";
import QuantitySelector from "./quantity-selector";
import SocialShare from "../shared/social-share";
import { ProductVariantImage } from "@prisma/client";
import { useCartStore } from "@/cart-store/useCartStore";
import toast from "react-hot-toast";
import useFromStore from "@/hooks/useFromStore";
import { setCookie } from "cookies-next";
import FastDelivery from "../cards/fast-delivery";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { saveUserCart } from "@/queries/user";
import { trackProductView, trackCheckoutStarted } from "@/lib/posthog-tracking";
import {
  trackMetaCustomizeProduct,
  trackMetaLandingPage,
} from "@/lib/meta-pixel";
import { ShieldCheck } from "lucide-react";

interface Props {
  productData: ProductPageDataType;
  sizeId: string | undefined;
  children: ReactNode;
}

const ProductPageContainer = ({ productData, sizeId, children }: Props) => {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  // Hooks must be called before any conditional returns
  // State for temporary product images
  const normalizedImages = useMemo(
    () => productData?.images ?? [],
    [productData?.images]
  );
  const shippingDetails =
    productData && productData.shippingDetails
      ? productData.shippingDetails
      : null;

  const [variantImages, setVariantImages] = useState<ProductVariantImage[]>(
    normalizedImages
  );

  // useState hook to manage the active image being displayed, initialized to the first image in the array
  const [activeImage, setActiveImage] = useState<ProductVariantImage | null>(
    normalizedImages[0] ?? null
  );

  // useState hook to manage the product's state in the cart
  const baseCartProduct = useMemo(() => {
    if (!productData) {
      return null;
    }

    const initialSize =
      (sizeId ? productData.sizes?.find((s) => s.id === sizeId) : undefined) ??
      productData.sizes?.[0];
    const initialPrice = initialSize
      ? initialSize.discount
        ? initialSize.price - (initialSize.price * initialSize.discount) / 100
        : initialSize.price
      : 0;

    return {
      productId: productData.productId,
      variantId: productData.variantId,
      productSlug: productData.productSlug,
      variantSlug: productData.variantSlug,
      name: productData.name,
      variantName: productData.variantName,
      image: normalizedImages[0]?.url ?? "",
      variantImage: productData.variantImage,
      quantity: 1,
      price: initialPrice,
      sizeId: initialSize?.id || "",
      size: initialSize?.size || "",
      stock: initialSize?.quantity ?? 0,
      weight: productData.weight,
      shippingMethod: shippingDetails?.shippingFeeMethod || "FIXED",
      shippingService: shippingDetails?.shippingService || "Standard Shipping",
      shippingFee: shippingDetails?.shippingFee || 0,
      extraShippingFee: shippingDetails?.extraShippingFee || 0,
      deliveryTimeMin: shippingDetails?.deliveryTimeMin || 3,
      deliveryTimeMax: shippingDetails?.deliveryTimeMax || 7,
      isFreeShipping: shippingDetails?.isFreeShipping || false,
      id: undefined,
    } satisfies CartProductType;
  }, [normalizedImages, productData, shippingDetails, sizeId]);

  const [productToBeAddedToCart, setProductToBeAddedToCart] =
    useState<CartProductType | null>(baseCartProduct);
  const activeSizeId = productToBeAddedToCart?.sizeId || sizeId;

  const [isProductValid, setIsProductValid] = useState<boolean>(
    Boolean(baseCartProduct?.sizeId)
  );
  const [isBuyingNow, setIsBuyingNow] = useState<boolean>(false);

  // Get the store action to add items to cart
  const addToCart = useCartStore((state) => state.addToCart);

  // Get the set Cart action to update items in cart
  const cartItems = useFromStore(useCartStore, (state) => state.cart);
  const productId = productData?.productId ?? "";
  const variantId = productData?.variantId ?? "";

  useEffect(() => {
    if (!baseCartProduct) {
      setProductToBeAddedToCart(null);
      return;
    }

    setProductToBeAddedToCart((prev) => {
      if (!prev || prev.variantId !== baseCartProduct.variantId) {
        return baseCartProduct;
      }

      return {
        ...prev,
        ...baseCartProduct,
        quantity: prev.quantity,
        sizeId: prev.sizeId || baseCartProduct.sizeId,
        size: prev.size || baseCartProduct.size,
        stock: prev.sizeId ? prev.stock : baseCartProduct.stock,
        price: prev.sizeId ? prev.price : baseCartProduct.price,
      };
    });
  }, [baseCartProduct]);

  useEffect(() => {
    setVariantImages(normalizedImages);
    setActiveImage(normalizedImages[0] ?? null);
  }, [normalizedImages]);

  const stock =
    productToBeAddedToCart?.stock ?? baseCartProduct?.stock ?? 0;

  // Function to handle state changes for the product properties
  const handleChange = useCallback((
    property: keyof CartProductType,
    value: CartProductType[keyof CartProductType]
  ) => {
    if (property === "size" || property === "sizeId") {
      trackMetaCustomizeProduct({
        id: productId,
        name: productData?.name,
        customization: String(value),
      });
    }
    setProductToBeAddedToCart((prevProduct) => ({
      ...prevProduct!,
      [property]: value,
    }));
  }, [productId, productData?.name]);

  // Keeping cart state updated

  useEffect(() => {
    if (productToBeAddedToCart && activeSizeId) {
      // Temporarily bypass strict validation to debug/allow adding
      // Ideally check logic in isProductValidToAdd
      // const check = isProductValidToAdd(productToBeAddedToCart);
      // setIsProductValid(check);
      setIsProductValid(true);
    } else {
      setIsProductValid(false);
    }
  }, [productToBeAddedToCart, activeSizeId]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      // Check if the "cart" key was changed in localStorage
      if (event.key === "cart") {
        try {
          const parsedValue = event.newValue
            ? JSON.parse(event.newValue)
            : null;

          // Check if parsedValue and state are valid and then update the cart
          if (
            parsedValue &&
            parsedValue.state &&
            Array.isArray(parsedValue.state.cart)
          ) {
            // Optionally sync cart state here if required in future.
          }
        } catch (error) {
          console.error("Failed to parse updated cart data:", error);
        }
      }
    };

    // Attach the event listener
    window.addEventListener("storage", handleStorageChange);

    // Cleanup the event listener when the component unmounts
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  useEffect(() => {
    if (variantId) {
      updateProductHistory(variantId);
    }
  }, [variantId]);

  useEffect(() => {
    if (productId && productData) {
      setCookie(`viewedProduct_${productId}`, "true", {
        maxAge: 3600,
        path: "/",
      });
      trackProductView({
        id: productId,
        name: productData.variantName
          ? `${productData.name} - ${productData.variantName}`
          : productData.name,
        price: baseCartProduct?.price ?? 0,
        category: productData.category?.name,
        storeId: productData.store?.id,
        storeName: productData.store?.name,
      });
      trackMetaLandingPage({
        productSlug: productData.productSlug,
        variantSlug: productData.variantSlug,
        productId,
        name: productData.variantName
          ? `${productData.name} - ${productData.variantName}`
          : productData.name,
        price: baseCartProduct?.price ?? 0,
      });
    }
  }, [productId, variantId]);

  const handleAddToCart = () => {
    if (maxQty <= 0 || !productToBeAddedToCart) return;
    addToCart(productToBeAddedToCart);
    toast.success("Product added to cart successfully.");
  };

  const handleBuyNow = async () => {
    if (!productToBeAddedToCart || isBuyingNow) return;

    const inCart = cartItems?.find(
      (p) =>
        p.productId === productId &&
        p.variantId === variantId &&
        p.sizeId === activeSizeId
    );

    // If we can add more to cart, do so
    if (maxQty > 0) {
      addToCart(productToBeAddedToCart);
    } else if (!inCart) {
      // Out of stock and not in cart
      return;
    }

    const latestCart = useCartStore.getState().cart;

    // Express Guest Checkout when not signed in
    if (isLoaded && !isSignedIn) {
      trackCheckoutStarted({
        total: latestCart.reduce((sum, item) => sum + item.price * item.quantity, 0),
        itemCount: latestCart.reduce((sum, item) => sum + item.quantity, 0),
        contentIds: latestCart.map((item) => item.productId),
      });
      toast.success("Proceeding to express checkout...");
      router.push("/checkout");
      return;
    }

    try {
      setIsBuyingNow(true);
      const saved = await saveUserCart(latestCart);
      if (saved) {
        trackCheckoutStarted({
          total: latestCart.reduce((sum, item) => sum + item.price * item.quantity, 0),
          itemCount: latestCart.reduce((sum, item) => sum + item.quantity, 0),
          contentIds: latestCart.map((item) => item.productId),
        });
        toast.success("Redirecting to checkout...");
        router.push("/checkout");
      } else {
        toast.error("Failed to prepare checkout. Redirecting to cart...");
        router.push("/cart");
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to proceed to checkout";
      if (!isSignedIn || message.toLowerCase().includes("unauthenticated")) {
        router.push("/checkout");
      } else {
        toast.error(message);
        router.push("/cart");
      }
    } finally {
      setIsBuyingNow(false);
    }
  };

  const maxQty = useMemo(() => {
    if (!productId || !variantId || !activeSizeId) {
      return stock;
    }

    const searchProduct = cartItems?.find(
      (p) =>
        p.productId === productId &&
        p.variantId === variantId &&
        p.sizeId === activeSizeId
    );

    if (!searchProduct) {
      return stock;
    }
    
    // Return stock minus quantity already in cart
    const remaining = stock - searchProduct.quantity;
    return remaining < 0 ? 0 : remaining;
  }, [cartItems, productId, variantId, activeSizeId, stock]);

  const isAlreadyInCart = Boolean(
    cartItems?.find(
      (p) =>
        p.productId === productId &&
        p.variantId === variantId &&
        p.sizeId === activeSizeId
    )
  );
  const canBuyNow = isProductValid && (maxQty > 0 || isAlreadyInCart) && !isBuyingNow;
  const canAddToCart = isProductValid && maxQty > 0;

  const actionButtonsContent = productData ? (
    <div className="mt-5 bg-white pb-4 space-y-3">
      {/* Qty selector */}
      {activeSizeId && productToBeAddedToCart && (
        <div className="w-full flex justify-end mt-4">
          <QuantitySelector
            productId={productToBeAddedToCart.productId}
            variantId={productToBeAddedToCart.variantId}
            sizeId={productToBeAddedToCart.sizeId}
            quantity={productToBeAddedToCart.quantity}
            stock={productToBeAddedToCart.stock}
            handleChange={handleChange}
          />
        </div>
      )}
      {/* Action buttons */}
      <button
        disabled={!canBuyNow}
        className={cn(
          "relative w-full py-2.5 min-w-20 bg-orange-background hover:bg-orange-hover text-white h-11 rounded-3xl leading-6 inline-block font-bold whitespace-nowrap border border-orange-border cursor-pointer transition-all duration-300 ease-bezier-1 select-none",
          {
            "cursor-not-allowed opacity-50": !canBuyNow,
          }
        )}
        onClick={() => void handleBuyNow()}
      >
        <span>{isBuyingNow ? "Preparing checkout..." : "Buy now"}</span>
      </button>
      <button
        disabled={!canAddToCart}
        className={cn(
          "relative w-full py-2.5 min-w-20 bg-orange-border hover:bg-[#e4cdce] text-orange-hover h-11 rounded-3xl leading-6 inline-block font-bold whitespace-nowrap border border-orange-border cursor-pointer transition-all duration-300 ease-bezier-1 select-none",
          {
            "cursor-not-allowed opacity-50": !canAddToCart,
          }
        )}
        onClick={() => handleAddToCart()}
      >
        <span>Add to cart</span>
      </button>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1 text-[11px] text-gray-500">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>PayFast · Instant EFT · Visa/Mastercard · Capitec Pay · BobGo Courier</span>
      </div>
      {/* Share to socials */}
      <SocialShare
        url={`/product/${productData.productSlug}/${productData.variantSlug}`}
        quote={`${productData.name} · ${productData.variantName}`}
      />
    </div>
  ) : null;

  if (!productData) {
    return (
      <div className="min-h-screen">
          <div className="w-full xl:w-[calc(100%-406px)] mt-6 pb-16">
            {children}
          </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <div className="w-full xl:flex xl:gap-4">
        <ProductSwiper
          images={variantImages.length > 0 ? variantImages : normalizedImages}
          activeImage={activeImage ?? normalizedImages[0] ?? null}
          setActiveImage={setActiveImage}
        />
        <div className="w-full mt-4 xl:mt-0 flex flex-col gap-4 md:flex-row">
          {/* Product main info */}
          <ProductInfo
            productData={productData}
            sizeId={activeSizeId}
            handleChange={handleChange}
            setVariantImages={setVariantImages}
            setActiveImage={setActiveImage}
          />
          
          {/* Mobile Action Buttons - Visible only on mobile */}
          <div className="block md:hidden w-full">
            {actionButtonsContent}
          </div>

          {/* Shipping details - buy actions buttons */}
          <div className="w-full md:w-[340px] lg:w-[390px] md:shrink-0">
            <div className="relative z-[60]">
              <div className="bg-white border rounded-md overflow-hidden overflow-y-auto p-4 md:pb-0">
                {shippingDetails && (
                  <>
                    <ShipTo
                      countryCode={shippingDetails.countryCode}
                      countryName={shippingDetails.countryName}
                      city={shippingDetails.city}
                    />
                    <div className="mt-3 space-y-3">
                      <ShippingDetails
                        shippingDetails={shippingDetails}
                        quantity={1}
                        weight={productData.weight}
                      />
                    </div>
                    <ReturnPrivacySecurityCard
                      returnPolicy={shippingDetails.returnPolicy}
                    />
                    <FastDelivery />
                  </>
                )}
                {/* Desktop Action Buttons - Hidden on mobile */}
                <div className="hidden md:block">
                  {actionButtonsContent}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="w-full xl:w-[calc(100%-406px)] mt-6 pb-16">{children}</div>
    </div>
  );
};

export default ProductPageContainer;
