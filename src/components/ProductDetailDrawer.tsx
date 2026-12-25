import { useEffect, useState } from 'react';
import { ArrowUpRight, Heart, Minus, Plus, X } from 'lucide-react';
import { formatPrice, PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductDetailDrawerProps {
  product: Product | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (product: Product, variantId: string, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductDetailDrawer({
  product,
  isSaved,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onSelectProduct,
}: ProductDetailDrawerProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const pairedProduct = PRODUCTS.find((p) => p.id === product.pairingProductId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-6 bg-[#120c09]/65 backdrop-blur-[2px] animate-mdv-fade"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
    >
      <div
        className="relative w-full h-full md:h-auto md:max-h-[90vh] max-w-5xl bg-[#f8f5f0] text-[#1e1814] overflow-y-auto grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close control */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product view"
          className="absolute top-4 right-4 z-10 h-10 w-10 flex items-center justify-center bg-[#f8f5f0]/90 text-[#1e1814] hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        {/* Left imagery panel */}
        <div
          className="relative min-h-[340px] md:min-h-[580px] w-full overflow-hidden"
          style={{ backgroundColor: product.imageBg }}
        >
          <ResilientImage
            src={product.image}
            alt={`${product.name} — ${product.subtitle}`}
            className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'}`}
            fallbackTitle={product.name}
            fallbackBg={product.imageBg}
          />
        </div>

        {/* Right contiguous purchase module */}
        <div className="p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-8">
          <div>
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267]">
              {product.category}
              <span className="mx-2" aria-hidden="true">·</span>
              {product.subtitle}
            </p>

            <div className="mt-2 flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-[34px] md:text-[38px] font-normal leading-tight text-[#1e1814]">
                {product.name}
              </h2>
              <span className="text-[20px] font-medium tabular-nums text-[#1e1814] whitespace-nowrap shrink-0">
                {formatPrice(activeVariant.price)}
              </span>
            </div>

            <p className="mt-4 text-[15px] leading-[1.65] text-[#5c544b]">
              {product.description}
            </p>
            <p className="mt-2 font-serif italic text-[17px] text-[#422e22]">
              {product.storyNote}
            </p>

            {/* Variant selector */}
            <div className="mt-7 pt-6 border-t border-[#dad2c6]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] tracking-[0.14em] uppercase text-[#5c544b]">
                  {product.variantHeading}
                </span>
                <span className="text-[12px] text-[#7b7267] tabular-nums">
                  In stock · Ready to ship
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-4 py-2.5 text-[12px] tracking-[0.04em] border transition-colors cursor-pointer tabular-nums whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1c130e] text-[#f8f5f0] border-[#1c130e]'
                          : 'bg-transparent text-[#1e1814] border-[#dad2c6] hover:border-[#1c130e]'
                      }`}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Purchase controls */}
            <div className="mt-6 flex items-stretch gap-3">
              <div className="inline-flex items-center border border-[#dad2c6] shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="h-12 w-10 flex items-center justify-center text-[#1e1814] hover:bg-[#eae4da] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-[13px] font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="h-12 w-10 flex items-center justify-center text-[#1e1814] hover:bg-[#eae4da] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToBag(product, activeVariant.id, quantity);
                  onClose();
                }}
                className="flex-1 h-12 px-6 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap"
              >
                Add to Bag · {formatPrice(activeVariant.price * quantity)}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`h-12 w-12 shrink-0 flex items-center justify-center border transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-[#1c130e] text-[#f8f5f0] border-[#1c130e]'
                    : 'border-[#dad2c6] text-[#1e1814] hover:border-[#1c130e]'
                }`}
              >
                <Heart className={`w-4 h-4 stroke-[1.5] ${isSaved ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Technical / olfactory detail rows */}
            <dl className="mt-8 border-t border-[#dad2c6] divide-y divide-[#e4ddd2]">
              {product.details.map((row) => (
                <div key={row.label} className="py-3 grid grid-cols-3 gap-3 text-[13px]">
                  <dt className="text-[#7b7267]">{row.label}</dt>
                  <dd className="col-span-2 text-[#1e1814] leading-snug">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Thoughtful pairing link */}
          {pairedProduct && (
            <div className="pt-5 border-t border-[#dad2c6] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">
                  Consider Pairing
                </p>
                <p className="mt-0.5 text-[13px] text-[#5c544b] leading-snug">
                  {product.pairingCaption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectProduct(pairedProduct)}
                className="inline-flex items-center gap-1.5 text-[12px] tracking-[0.1em] uppercase text-[#1e1814] hover:text-[#5c3d2a] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
