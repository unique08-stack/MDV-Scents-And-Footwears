import { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface WishlistDrawerProps {
  isOpen: boolean;
  products: Product[];
  savedIds: string[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onMoveToBag: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
}

export function WishlistDrawer({
  isOpen,
  products,
  savedIds,
  onClose,
  onRemove,
  onMoveToBag,
  onOpenDetail,
}: WishlistDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const savedProducts = savedIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#120c09]/55 backdrop-blur-[2px] animate-mdv-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Saved items"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#f8f5f0] text-[#1e1814] flex flex-col animate-mdv-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#dad2c6] flex items-center justify-between gap-4">
          <h2 className="font-serif text-[26px] leading-none text-[#1e1814]">
            Saved Items
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved items"
            className="h-9 w-9 flex items-center justify-center text-[#5c544b] hover:text-[#1e1814] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {savedProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="font-serif text-[26px] text-[#1e1814]">Nothing saved yet</p>
              <p className="mt-2 text-[14px] text-[#7b7267] max-w-xs leading-relaxed">
                Keep track of your favorite fragrances and footwear silhouettes for your next order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-6 py-3 border border-[#1c130e] text-[12px] tracking-[0.12em] uppercase text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#e2dad0]">
              {savedProducts.map((product) => (
                <li key={product.id} className="py-5 first:pt-0 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDetail(product);
                    }}
                    className="w-20 h-24 shrink-0 overflow-hidden cursor-pointer"
                    style={{ backgroundColor: product.imageBg }}
                  >
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'}`}
                      fallbackTitle={product.name}
                      fallbackBg={product.imageBg}
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenDetail(product);
                          }}
                          className="font-serif text-[20px] leading-tight text-[#1e1814] hover:text-[#5c3d2a] truncate cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name} from saved items`}
                          className="p-1 text-[#8f8579] hover:text-[#1e1814] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#7b7267]">
                        {product.subtitle} · {formatPrice(product.basePrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onMoveToBag(product)}
                      className="self-start mt-3 text-[11px] tracking-[0.12em] uppercase text-[#1c130e] border-b border-[#1c130e] pb-0.5 hover:opacity-70 transition-opacity cursor-pointer"
                    >
                      Add {product.variants[0].label} to Bag
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
