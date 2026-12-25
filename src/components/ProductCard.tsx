import { useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Plus } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
}

export function ProductCard({
  product,
  isSaved,
  onToggleWishlist,
  onQuickAdd,
  onOpenDetail,
}: ProductCardProps) {
  const gallery = (product.images && product.images.length > 0 ? product.images : [product.image]).filter(Boolean);
  const [slideIdx, setSlideIdx] = useState(0);
  const isOutOfStock = product.stock <= 0;

  const activeImage = gallery[slideIdx] ?? product.image;

  const stepSlide = (delta: number) => {
    setSlideIdx((i) => (i + delta + gallery.length) % gallery.length);
  };

  return (
    <article className="group flex flex-col">
      {/* Uniform 3:4 image stage */}
      <div
        className="relative aspect-[3/4] w-full overflow-hidden transition-transform duration-200 ease-out group-hover:-translate-y-0.5"
        style={{ backgroundColor: product.imageBg }}
      >
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          aria-label={`View details for ${product.name}`}
          className="block w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2c1e16]"
        >
          <ResilientImage
            src={activeImage}
            alt={`${product.name} — ${product.subtitle}`}
            className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'} transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
            fallbackTitle={product.name}
            fallbackBg={product.imageBg}
            loading="lazy"
          />
        </button>

        {/* Quiet inline slideshow arrows when multiple photos exist */}
        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepSlide(-1);
              }}
              aria-label={`Previous photo for ${product.name}`}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center bg-[#f8f5f0]/88 text-[#1c130e] opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepSlide(1);
              }}
              aria-label={`Next photo for ${product.name}`}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center bg-[#f8f5f0]/88 text-[#1c130e] opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </>
        )}

        {/* Quiet wishlist affordance */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from saved items` : `Save ${product.name}`}
          className={`absolute top-3.5 right-3.5 h-9 w-9 flex items-center justify-center rounded-full transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#1c130e] text-[#f8f5f0]'
              : 'bg-[#f8f5f0]/88 text-[#1e1814] hover:bg-[#1c130e] hover:text-[#f8f5f0]'
          }`}
        >
          <Heart className={`w-4 h-4 stroke-[1.5] ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Subtle quick-add hover control */}
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={() => onQuickAdd(product)}
          className="absolute inset-x-3.5 bottom-3.5 py-2.5 px-4 bg-[#f8f5f0]/95 text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] disabled:opacity-65 disabled:hover:bg-[#f8f5f0]/95 disabled:hover:text-[#1c130e] disabled:cursor-not-allowed text-[11px] tracking-[0.12em] uppercase flex items-center justify-center gap-2 opacity-100 md:opacity-0 md:translate-y-1.5 md:group-hover:opacity-100 md:group-hover:translate-y-0 transition-all duration-200 cursor-pointer whitespace-nowrap"
        >
          {isOutOfStock ? (
            <span>Sold Out</span>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Add {product.variants[0].label}</span>
            </>
          )}
        </button>
      </div>

      {/* Unboxed editorial metadata below */}
      <div className="pt-4 flex flex-col gap-1 flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] tracking-[0.1em] uppercase text-[#7b7267] truncate">
            {product.category}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {product.subtitle}
          </p>
          {isOutOfStock ? (
            <span className="text-[11px] text-[#8c2d23] whitespace-nowrap shrink-0">
              Sold out
            </span>
          ) : product.availabilityLabel ? (
            <span className="text-[11px] text-[#5c544b] whitespace-nowrap shrink-0">
              {product.availabilityLabel}
            </span>
          ) : null}
        </div>

        <div className="flex items-baseline justify-between gap-4 mt-0.5">
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="text-left font-serif text-[23px] font-medium text-[#1e1814] hover:text-[#5c3d2a] transition-colors cursor-pointer leading-snug"
          >
            {product.name}
          </button>
          <span className="text-[15px] font-medium tabular-nums text-[#1e1814] whitespace-nowrap shrink-0">
            {formatPrice(product.basePrice)}
          </span>
        </div>

        <p className="text-[12px] text-[#7b7267] leading-relaxed">
          {product.shortSpec}
          {!isOutOfStock && product.stock <= 5 && (
            <>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>Only {product.stock} left</span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
