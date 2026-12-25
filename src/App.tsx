import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { ProductDetailDrawer } from './components/ProductDetailDrawer';
import { ResilientImage } from './components/ResilientImage';
import { SearchOverlay } from './components/SearchOverlay';
import { ShoppingBagDrawer } from './components/ShoppingBagDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { BRAND_IMAGES, PRODUCTS } from './data/catalog';
import { CartItem, FilterCategory, PlacedOrder, Product } from './types';

const CART_STORAGE_KEY = 'mdv_scents_footwears_cart_v1';
const WISHLIST_STORAGE_KEY = 'mdv_scents_footwears_wishlist_v1';

const FILTER_TABS: FilterCategory[] = ['All', 'Fragrances', 'Footwear', 'Sets'];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>(WISHLIST_STORAGE_KEY, [])
  );
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [recentOrder, setRecentOrder] = useState<PlacedOrder | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'All') return PRODUCTS;
    return PRODUCTS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToBag = (product: Product, variantId: string, quantity = 1) => {
    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    const key = `${product.id}__${variant.id}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(10, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: variant.id,
          variantLabel: variant.label,
          unitPrice: variant.price,
          quantity,
        },
      ];
    });

    showToast(`Added ${product.name} (${variant.label}) to your bag`);
  };

  const handleQuickAdd = (product: Product) => {
    handleAddToBag(product, product.variants[0].id, 1);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleWishlist = (productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        if (product) showToast(`Removed ${product.name} from saved items`);
        return prev.filter((id) => id !== productId);
      }
      if (product) showToast(`Saved ${product.name}`);
      return [...prev, productId];
    });
  };

  const scrollToCollection = (cat: FilterCategory) => {
    setActiveCategory(cat);
    const el = document.getElementById('collection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const irisNoir = PRODUCTS.find((p) => p.id === 'iris-noir')!;
  const ritualSet = PRODUCTS.find((p) => p.id === 'discovery-ritual-set')!;

  return (
    <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814] flex flex-col">
      <Header
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        onSelectCategory={setActiveCategory}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        {/* 1. Full-bleed campaign hero */}
        <HeroSection onShopHero={() => setSelectedProduct(irisNoir)} />

        {/* Subtle confirmation banner if an order was just completed in this session */}
        {recentOrder && (
          <div className="bg-[#ece6dc] border-b border-[#d7cfc2] px-6 py-3 text-center text-[13px] text-[#3a312a]">
            Order {recentOrder.orderNumber} confirmed for {recentOrder.customerName} — preparing shipment at our atelier.
          </div>
        )}

        {/* 2. Brand Manifesto */}
        <section id="house" className="bg-[#f4f0e9] border-b border-[#e2dad0]">
          <div className="max-w-7xl mx-auto px-6 md:px-10 py-20 md:py-28">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
              <div className="md:col-span-3">
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#7b7267] md:pt-2.5">
                  Brand Manifesto
                </p>
              </div>
              <div className="md:col-span-9 max-w-4xl">
                <h2 className="font-serif font-normal text-[clamp(1.75rem,3.1vw,2.65rem)] leading-[1.28] text-[#1e1814] [text-wrap:balance]">
                  MDV Scents and Footwears explores craft through{' '}
                  <em className="italic">quiet contrast</em>, where fine flowers, warm shadow,
                  and supple leather come together in pieces that feel{' '}
                  <em className="italic">intimate, modern, and softly memorable</em>. Each scent
                  and silhouette is created as a study in poise — tactile, balanced, and built
                  to linger.
                </h2>
                <p className="mt-7 text-[15px] leading-[1.7] text-[#5c544b] max-w-2xl">
                  Rooted in a slower, more intentional ritual of dressing, the house composes
                  fragrances with restraint and lasts every pair of loafers and boots from
                  full-grain Italian calfskin and velvet suede.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Dual Split Contrast Showcase (Fragrances vs Footwear) */}
        <section
          aria-label="Signature houses"
          className="grid grid-cols-1 md:grid-cols-2 w-full"
        >
          {/* Left: Dark Espresso Fragrance Panel */}
          <div className="group relative aspect-[4/3] w-full overflow-hidden bg-[#1e140e]">
            <ResilientImage
              src={BRAND_IMAGES.splitOrchid}
              alt="MDV Orchidée d'Ambre perfume bottle with fresh white orchids in warm dark lighting"
              className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              fallbackTitle="Fragrances"
              fallbackBg="#1e140e"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#120c09]/85 via-[#120c09]/25 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-7 md:p-11 flex items-end justify-between gap-6">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#d8cfc4] mb-2">
                  Olfactory Wardrobe
                </p>
                <h3 className="font-serif text-[32px] md:text-[38px] font-normal leading-none text-[#f8f5f0]">
                  Fine Fragrances
                </h3>
              </div>
              <button
                type="button"
                onClick={() => scrollToCollection('Fragrances')}
                className="group/btn inline-flex items-center gap-2 pb-1 border-b border-[#f8f5f0]/70 text-[12px] tracking-[0.14em] uppercase text-[#f8f5f0] hover:border-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </button>
            </div>
          </div>

          {/* Right: Soft Daylight Footwear Panel */}
          <div className="group relative aspect-[4/3] w-full overflow-hidden bg-[#ebe6dc]">
            <ResilientImage
              src={BRAND_IMAGES.splitLoafer}
              alt="Handcrafted dark espresso Italian suede penny loafers on pale honed travertine stone"
              className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              fallbackTitle="Footwear"
              fallbackBg="#ebe6dc"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#ebe6dc]/92 via-[#ebe6dc]/25 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-7 md:p-11 flex items-end justify-between gap-6">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#5c544b] mb-2">
                  Hand-Lasted Leather
                </p>
                <h3 className="font-serif text-[32px] md:text-[38px] font-normal leading-none text-[#1e1814]">
                  Artisan Footwear
                </h3>
              </div>
              <button
                type="button"
                onClick={() => scrollToCollection('Footwear')}
                className="group/btn inline-flex items-center gap-2 pb-1 border-b border-[#1e1814]/70 text-[12px] tracking-[0.14em] uppercase text-[#1e1814] hover:border-[#1e1814] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </button>
            </div>
          </div>
        </section>

        {/* 4. Curated Collection Grid */}
        <section id="collection" className="bg-[#f4f0e9] scroll-mt-20">
          <div className="max-w-7xl mx-auto px-6 md:px-10 py-20 md:py-28">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#dad2c6]">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#7b7267]">
                  Curated Pieces
                </p>
                <h2 className="mt-2 font-serif text-[36px] md:text-[42px] font-normal leading-none text-[#1e1814]">
                  The Collection
                </h2>
              </div>

              {/* Clean underline category filter tabs */}
              <div
                role="tablist"
                aria-label="Filter collection"
                className="flex items-center gap-6 overflow-x-auto pb-1"
              >
                {FILTER_TABS.map((tab) => {
                  const active = tab === activeCategory;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveCategory(tab)}
                      className={`pb-1.5 text-[12px] tracking-[0.12em] uppercase border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[#1e1814] border-[#1e1814] font-medium'
                          : 'text-[#7b7267] border-transparent hover:text-[#1e1814]'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={wishlist.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickAdd={handleQuickAdd}
                  onOpenDetail={setSelectedProduct}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 5. Dark Atmospheric Ritual Band */}
        <section className="relative w-full min-h-[460px] md:min-h-[540px] bg-[#160f0b] overflow-hidden flex items-center">
          <ResilientImage
            src={BRAND_IMAGES.editorialMist}
            alt="Fine golden fragrance mist sprayed from a minimalist clear glass atomizer in espresso shadow"
            className="absolute inset-0 w-full h-full object-cover object-[78%_center] md:object-center"
            fallbackTitle="The Discovery Ritual"
            fallbackBg="#160f0b"
            loading="lazy"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#120c09]/92 via-[#160f0b]/60 to-transparent"
          />
          <div className="relative z-10 max-w-7xl mx-auto w-full px-6 md:px-10 py-20">
            <div className="max-w-lg">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#c9beb0] mb-4">
                Signature Ritual
              </p>
              <h2 className="font-serif font-normal text-[clamp(2.2rem,4vw,3.4rem)] leading-[1.1] text-[#f8f5f0] [text-wrap:balance]">
                A scented ritual
                <br />
                for <em className="italic font-light">skin and step</em>.
              </h2>
              <p className="mt-5 text-[15px] leading-[1.68] text-[#ddd5ca]">
                Meet the Discovery Ritual coffret: three travel atomizers paired with an aromatic cedarwood sachet designed to preserve the shape and freshness of your leather footwear.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(ritualSet)}
                  className="group inline-flex items-center gap-2.5 pb-1 border-b border-[#f8f5f0]/75 text-[12px] tracking-[0.14em] uppercase text-[#f8f5f0] hover:border-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Shop Discovery Set</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToCollection('Footwear')}
                  className="inline-flex items-center gap-2.5 pb-1 border-b border-[#f8f5f0]/30 text-[12px] tracking-[0.14em] uppercase text-[#d8cfc4] hover:text-[#f8f5f0] hover:border-[#f8f5f0]/75 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>View Footwear</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer onSelectCategory={setActiveCategory} />

      {/* Overlays & Drawers */}
      <ProductDetailDrawer
        product={selectedProduct}
        isSaved={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToBag={handleAddToBag}
        onSelectProduct={setSelectedProduct}
      />

      <ShoppingBagDrawer
        isOpen={bagOpen}
        items={cart}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setCart([])}
        onOrderPlaced={(order) => {
          setRecentOrder(order);
          showToast(`Order ${order.orderNumber} confirmed`);
        }}
      />

      <WishlistDrawer
        isOpen={wishlistOpen}
        savedIds={wishlist}
        onClose={() => setWishlistOpen(false)}
        onRemove={handleToggleWishlist}
        onMoveToBag={(product) => {
          handleQuickAdd(product);
          setWishlistOpen(false);
          setBagOpen(true);
        }}
        onOpenDetail={setSelectedProduct}
      />

      <SearchOverlay
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={setSelectedProduct}
      />

      {/* Quiet toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 bg-[#1c130e] text-[#f8f5f0] text-[13px] tracking-[0.02em] shadow-lg animate-mdv-fade whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
