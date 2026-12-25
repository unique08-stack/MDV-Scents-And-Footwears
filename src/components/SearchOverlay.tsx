import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface SearchOverlayProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export function SearchOverlay({ isOpen, products, onClose, onSelectProduct }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? products.filter((p) => {
        const haystack = [
          p.name,
          p.subtitle,
          p.category,
          p.shortSpec,
          p.description,
          p.topNotes ?? '',
          p.gender ?? '',
          ...(p.colors ?? []),
          ...p.keywords,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(trimmed);
      })
    : products.slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#120c09]/65 backdrop-blur-[2px] flex flex-col animate-mdv-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Search collection"
      onClick={onClose}
    >
      <div
        className="w-full bg-[#f8f5f0] text-[#1e1814] border-b border-[#dad2c6] animate-mdv-down"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="max-w-5xl mx-auto px-6 py-7">
          <div className="flex items-center gap-4 border-b border-[#1c130e] pb-3.5">
            <Search className="w-5 h-5 text-[#5c544b] stroke-[1.5] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scents, notes, loafers, boots..."
              className="w-full bg-transparent font-serif text-[26px] md:text-[30px] text-[#1e1814] placeholder:text-[#9c9286] focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="h-10 w-10 flex items-center justify-center text-[#5c544b] hover:text-[#1e1814] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          <div className="mt-6">
            <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267] mb-4">
              {trimmed
                ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`
                : 'Popular Pieces'}
            </p>

            {matches.length === 0 ? (
              <p className="py-8 text-[15px] text-[#5c544b]">
                No pieces matched “{query}”. Try searching for iris, suede, orchid, or boot.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pb-2">
                {matches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProduct(product);
                    }}
                    className="group text-left flex flex-col cursor-pointer"
                  >
                    <div
                      className="aspect-[4/3] w-full overflow-hidden"
                      style={{ backgroundColor: product.imageBg }}
                    >
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'} group-hover:scale-[1.03] transition-transform duration-300`}
                        fallbackTitle={product.name}
                        fallbackBg={product.imageBg}
                      />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className="font-serif text-[19px] text-[#1e1814] group-hover:text-[#5c3d2a] transition-colors truncate">
                        {product.name}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#7b7267] shrink-0" />
                    </div>
                    <p className="text-[12px] text-[#7b7267] tabular-nums">
                      {product.category} · {formatPrice(product.basePrice)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
