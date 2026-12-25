import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Heart, Minus, Plus, X } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductDetailDrawerProps {
  product: Product | null;
  allProducts: Product[];
  isSaved: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (product: Product, variantId: string, quantity: number) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductDetailDrawer({
  product,
  allProducts,
  isSaved,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onSelectProduct,
}: ProductDetailDrawerProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [slideIndex, setSlideIndex] = useState(0);

  const gallery = product
    ? (product.images && product.images.length > 0 ? product.images : [product.image]).filter(Boolean)
    : [];

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
      setSelectedColor(product.colors?.[0] ?? '');
      setQuantity(1);
      setSlideIndex(0);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (gallery.length > 1 && e.key === 'ArrowRight') {
        setSlideIndex((i) => (i + 1) % gallery.length);
      }
      if (gallery.length > 1 && e.key === 'ArrowLeft') {
        setSlideIndex((i) => (i - 1 + gallery.length) % gallery.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, gallery.length, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const pairedProduct = allProducts.find((p) => p.id === product.pairingProductId);
  const isOutOfStock = product.stock <= 0;
  const maxPurchasable = Math.max(1, Math.min(10, product.stock));
  const currentImage = gallery[slideIndex] ?? product.image;

  const stockText = isOutOfStock
    ? 'Sold out'
    : product.stock <= 5
    ? `Low stock · ${product.stock} left`
    : `In stock · ${product.stock} available`;

  const goPrev = () => setSlideIndex((i) => (i - 1 + gallery.length) % gallery.length);
  const goNext = () => setSlideIndex((i) => (i + 1) % gallery.length);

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
          className="absolute top-4 right-4 z-20 h-10 w-10 flex items-center justify-center bg-[#f8f5f0]/90 text-[#1e1814] hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        {/* Left imagery slideshow panel */}
        <div
          className="relative flex flex-col justify-between min-h-[340px] md:min-h-[580px] w-full overflow-hidden"
          style={{ backgroundColor: product.imageBg }}
        >
          <div className="relative flex-1 min-h-[340px] w-full overflow-hidden">
            <ResilientImage
              key={currentImage}
              src={currentImage}
              alt={`${product.name} — view ${slideIndex + 1} of ${gallery.length}`}
              className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'} animate-mdv-fade`}
              fallbackTitle={product.name}
              fallbackBg={product.imageBg}
            />

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous image"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center bg-[#f8f5f0]/88 text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next image"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center bg-[#f8f5f0]/88 text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 stroke-[1.5]" />
                </button>

                {/* Minimal slide indicators */}
                <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 bg-[#120c09]/45 backdrop-blur-[2px]">
                  {gallery.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === slideIndex
                          ? 'w-5 bg-[#f8f5f0]'
                          : 'w-1.5 bg-[#f8f5f0]/50 hover:bg-[#f8f5f0]/80'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Clickable thumbnail strip when multiple images exist */}
          {gallery.length > 1 && (
            <div className="flex items-center gap-2 p-3 bg-[#1a120d]/90 overflow-x-auto">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Select thumbnail ${idx + 1}`}
                  className={`w-14 h-14 shrink-0 overflow-hidden border transition-all cursor-pointer ${
                    idx === slideIndex
                      ? 'border-[#f8f5f0] opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-90'
                  }`}
                >
                  <ResilientImage
                    src={imgUrl}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                    fallbackTitle={product.name}
                    fallbackBg={product.imageBg}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right contiguous purchase module */}
        <div className="p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-8">
          <div>
            <p className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267]">
              {product.category}
              <span className="mx-2" aria-hidden="true">·</span>
              {product.subtitle}
              {product.gender && (
                <>
                  <span className="mx-2" aria-hidden="true">·</span>
                  {product.gender}
                </>
              )}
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
            {product.storyNote && (
              <p className="mt-2 font-serif italic text-[17px] text-[#422e22]">
                {product.storyNote}
              </p>
            )}

            {/* Available colors selector for footwear */}
            {product.colors && product.colors.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#dad2c6]">
                <span className="block text-[11px] tracking-[0.14em] uppercase text-[#5c544b] mb-2.5">
                  Colorway
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = color === selectedColor;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`px-3.5 py-2 text-[12px] border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#f0ebe2] text-[#1c130e] border-[#1c130e] font-medium'
                            : 'bg-transparent text-[#5c544b] border-[#dad2c6] hover:border-[#1c130e]'
                        }`}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Variant selector */}
            <div className="mt-6 pt-5 border-t border-[#dad2c6]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] tracking-[0.14em] uppercase text-[#5c544b]">
                  {product.variantHeading}
                </span>
                <span
                  className={`text-[12px] tabular-nums ${
                    isOutOfStock ? 'text-[#8c2d23]' : 'text-[#7b7267]'
                  }`}
                >
                  {stockText}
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
                  disabled={isOutOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="h-12 w-10 flex items-center justify-center text-[#1e1814] hover:bg-[#eae4da] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-[13px] font-medium tabular-nums">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setQuantity((q) => Math.min(maxPurchasable, q + 1))}
                  aria-label="Increase quantity"
                  className="h-12 w-10 flex items-center justify-center text-[#1e1814] hover:bg-[#eae4da] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onAddToBag(product, activeVariant.id, quantity);
                  onClose();
                }}
                className="flex-1 h-12 px-6 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] disabled:opacity-45 disabled:cursor-not-allowed text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap"
              >
                {isOutOfStock
                  ? 'Sold Out'
                  : `Add to Bag · ${formatPrice(activeVariant.price * quantity)}`}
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
            {product.details.length > 0 && (
              <dl className="mt-8 border-t border-[#dad2c6] divide-y divide-[#e4ddd2]">
                {product.details.map((row) => (
                  <div key={`${row.label}-${row.value}`} className="py-3 grid grid-cols-3 gap-3 text-[13px]">
                    <dt className="text-[#7b7267]">{row.label}</dt>
                    <dd className="col-span-2 text-[#1e1814] leading-snug">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}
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
