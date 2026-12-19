import { CartProductType } from "@/lib/types";
import { cn, formatCurrencyZAR } from "@/lib/utils";
import { FC, useEffect } from "react";

interface SimplifiedSize {
  id: string;
  size: string;
  quantity: number;
  price: number;
  discount: number;
}
interface Props {
  sizeId?: string | undefined;
  sizes: SimplifiedSize[];
  isCard?: boolean;
  handleChange: (
    property: keyof CartProductType,
    value: CartProductType[keyof CartProductType]
  ) => void;
}

const ProductPrice: FC<Props> = ({ sizeId, sizes, isCard, handleChange }) => {
  const hasSizes = Array.isArray(sizes) && sizes.length > 0;
  const selectedSize = sizeId
    ? sizes.find((size) => size.id === sizeId)
    : undefined;
  const discountedPrice = selectedSize
    ? selectedSize.price * (1 - selectedSize.discount / 100)
    : null;

  useEffect(() => {
    if (!selectedSize || discountedPrice === null) return;
    handleChange("price", discountedPrice);
    handleChange("stock", selectedSize.quantity);
  }, [selectedSize, discountedPrice, handleChange]);

  if (!hasSizes) {
    return null;
  }

  // Scenario 1: No sizeId passed, calculate range of prices and total quantity
  if (!sizeId || !selectedSize) {
    // Calculate discounted prices for all sizes
    const discountedPrices = sizes.map(
      (size) => size.price * (1 - size.discount / 100)
    );

    const totalQuantity = sizes.reduce(
      (total, size) => total + size.quantity,
      0
    );

    const minVal = Math.min(...discountedPrices);
    const maxVal = Math.max(...discountedPrices);

    // If all prices are the same, return a single price; otherwise, return range
    const priceDisplay =
      minVal === maxVal
        ? formatCurrencyZAR(minVal)
        : `${formatCurrencyZAR(minVal)} - ${formatCurrencyZAR(maxVal)}`;

    return (
      <div>
        <div className="text-orange-primary inline-block font-bold leading-none mr-2.5">
          <span
            className={cn("inline-block text-2xl sm:text-4xl break-words", {
              "text-lg sm:text-lg": isCard,
            })}
          >
            {priceDisplay}
          </span>
        </div>
        {!sizeId && !isCard && (
          <div className="text-orange-background text-xs leading-4 mt-1">
            <span>Note : Select a size to see the exact price</span>
          </div>
        )}
        {!sizeId && !isCard && (
          <p className="mt-2 text-xs">{totalQuantity} pieces</p>
        )}
      </div>
    );
  }

  // Scenario 2: SizeId passed, find the specific size and return its details
  if (!selectedSize || discountedPrice === null) {
    return null;
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <div className="text-orange-primary inline-block font-bold leading-none">
          <span className="inline-block text-3xl sm:text-4xl whitespace-nowrap">
            {formatCurrencyZAR(discountedPrice)}
          </span>
        </div>
        {selectedSize.price !== discountedPrice && (
          <span className="text-[#999] inline-block text-base sm:text-xl font-normal leading-6 line-through whitespace-nowrap">
            {formatCurrencyZAR(selectedSize.price)}
          </span>
        )}
        {selectedSize.discount > 0 && (
          <span className="inline-block text-orange-seconadry text-base sm:text-xl leading-6 font-semibold">
            {selectedSize.discount} % off
          </span>
        )}
      </div>
      <p className="mt-2 text-xs">
        {selectedSize.quantity > 0 ? (
          `${selectedSize.quantity} items`
        ) : (
          <span className="text-red-500">Out of stock</span>
        )}
      </p>
    </div>
  );
};

export default ProductPrice;
