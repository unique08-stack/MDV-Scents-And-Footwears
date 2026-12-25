import { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { FilterCategory } from '../types';

interface HeaderProps {
  cartCount: number;
  wishlistCount: number;
  user: FirebaseUser | null;
  onSelectCategory: (cat: FilterCategory) => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenBag: () => void;
  onOpenAccount: () => void;
}

export function Header({
  cartCount,
  wishlistCount,
  user,
  onSelectCategory,
  onOpenSearch,
  onOpenWishlist,
  onOpenBag,
  onOpenAccount,
}: HeaderProps) {
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 36);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigateToShop = (category: FilterCategory) => {
    onSelectCategory(category);
    setMobileMenuOpen(false);
    const el = document.getElementById('collection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navigateToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="fixed top-0 inset-x-0 z-40">
      {showAnnouncement && (
        <div className="bg-[#120c09] text-[#ebe5dc] h-8 px-4 flex items-center justify-center relative text-[11px] tracking-[0.06em]">
          <p className="truncate pr-6">
            Receive a complimentary 2ml discovery vial with every order
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-[#b8aea2] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#eae4da]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header
        className={`transition-colors duration-200 border-b ${
          scrolled || mobileMenuOpen
            ? 'bg-[#1a120d]/95 backdrop-blur-md border-[#f4f0e9]/10'
            : 'bg-[#1a120d]/60 backdrop-blur-sm border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setMobileMenuOpen(false);
            }}
            className="font-serif text-xl md:text-[22px] tracking-[0.08em] text-[#f8f5f0] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f8f5f0]"
          >
            <span className="sm:hidden">MDV</span>
            <span className="hidden sm:inline">MDV Scents &amp; Footwears</span>
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8 text-[13px] tracking-[0.04em] text-[#e8e0d6]"
          >
            <button
              type="button"
              onClick={() => navigateToShop('All')}
              className="hover:text-white underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Fragrances')}
              className="hover:text-white underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fragrances
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Footwear')}
              className="hover:text-white underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Footwear
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('house')}
              className="hover:text-white underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              House
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('contact')}
              className="hover:text-white underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contact
            </button>
          </nav>

          {/* Zone 3: Functional utility actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search collection"
              className="h-10 w-10 flex items-center justify-center text-[#ebe5dc] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f8f5f0]"
            >
              <Search className="w-[18px] h-[18px] stroke-[1.5]" />
            </button>
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved items (${wishlistCount})`}
              className="relative h-10 w-10 flex items-center justify-center text-[#ebe5dc] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f8f5f0]"
            >
              <Heart className="w-[18px] h-[18px] stroke-[1.5]" />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1 text-[10px] font-medium tabular-nums text-[#f8f5f0] leading-none">
                  {wishlistCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative h-10 w-10 flex items-center justify-center text-[#ebe5dc] hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f8f5f0]"
            >
              <ShoppingBag className="w-[18px] h-[18px] stroke-[1.5]" />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-[11px] right-[10px] w-[7px] h-[7px] rounded-full bg-[#d4b083] ring-[1.5px] ring-[#1a120d]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={user ? `Account (${user.displayName || user.email})` : 'Sign in'}
              className="h-10 w-10 flex items-center justify-center text-[#ebe5dc] hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#f8f5f0]"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-[#f8f5f0]/40"
                />
              ) : user ? (
                <span className="w-6 h-6 rounded-full bg-[#f8f5f0] text-[#1c130e] text-[11px] font-medium flex items-center justify-center">
                  {(user.displayName || user.email || 'M').charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="w-[18px] h-[18px] stroke-[1.5]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden h-10 w-10 flex items-center justify-center text-[#ebe5dc] hover:text-white transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 stroke-[1.5]" /> : <Menu className="w-5 h-5 stroke-[1.5]" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[#f4f0e9]/10 bg-[#1a120d] px-6 py-5 flex flex-col gap-4 text-[15px] text-[#ebe5dc] animate-mdv-down"
          >
            <button
              type="button"
              onClick={() => navigateToShop('All')}
              className="text-left py-1 hover:text-white transition-colors"
            >
              Shop All
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Fragrances')}
              className="text-left py-1 hover:text-white transition-colors"
            >
              Fragrances
            </button>
            <button
              type="button"
              onClick={() => navigateToShop('Footwear')}
              className="text-left py-1 hover:text-white transition-colors"
            >
              Footwear
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('house')}
              className="text-left py-1 hover:text-white transition-colors"
            >
              House
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('contact')}
              className="text-left py-1 hover:text-white transition-colors"
            >
              Contact
            </button>
          </nav>
        )}
      </header>
    </div>
  );
}
