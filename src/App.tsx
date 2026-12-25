import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { ArrowUpRight } from 'lucide-react';
import { AccountDrawer } from './components/AccountDrawer';
import { AdminPage } from './components/AdminPage';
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
import { ADMIN_ROUTE } from './lib/adminConfig';
import { auth, googleProvider } from './lib/firebase';
import { fetchProductsFromDb } from './lib/productDb';
import {
  clearUserCart,
  deleteCartItem,
  deleteWishlistItem,
  fetchUserBag,
  fetchUserOrders,
  fetchUserWishlist,
  saveCartItem,
  saveOrderRecord,
  saveWishlistItem,
  StoredOrder,
  updateCartItemQty,
  upsertUserProfile,
} from './lib/storeDb';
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
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbProductsLoading, setDbProductsLoading] = useState<boolean>(true);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authFeedback, setAuthFeedback] = useState<string | null>(null);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>(WISHLIST_STORAGE_KEY, [])
  );
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [recentOrder, setRecentOrder] = useState<PlacedOrder | null>(null);

  const hydratedUidRef = useRef<string | null>(null);
  const cartRef = useRef<CartItem[]>(cart);
  const wishlistRef = useRef<string[]>(wishlist);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    wishlistRef.current = wishlist;
  }, [wishlist]);

  // Persist guest bag/wishlist locally; clear or mirror cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota issues
    }
  }, [wishlist]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  // Lightweight SPA routing for the private admin vault
  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Load live catalog from Firestore (falls back to bundled seed list until seeded)
  const loadCatalog = useCallback(async () => {
    setDbProductsLoading(true);
    try {
      const items = await fetchProductsFromDb();
      setDbProducts(items);
    } catch (err) {
      console.error('Failed to load catalog from Firestore:', err);
    } finally {
      setDbProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const catalogProducts = useMemo(
    () => (dbProducts.length > 0 ? dbProducts : PRODUCTS),
    [dbProducts]
  );

  // Keep open detail drawer synced with latest catalog updates
  useEffect(() => {
    if (!selectedProduct) return;
    const latest = catalogProducts.find((p) => p.id === selectedProduct.id);
    if (latest && latest !== selectedProduct) {
      setSelectedProduct(latest);
    }
  }, [catalogProducts, selectedProduct]);

  // Firebase Auth readiness gate + Firestore hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        hydratedUidRef.current = null;
        setCart([]);
        setOrders([]);
        setOrdersLoading(false);
        try {
          window.localStorage.removeItem(CART_STORAGE_KEY);
        } catch {
          // Ignore storage issues
        }
        return;
      }

      setAccountNotice(null);

      // Firestore rules require verified email before reading/writing private collections
      if (!nextUser.emailVerified) {
        setOrders([]);
        setOrdersLoading(false);
        return;
      }

      if (hydratedUidRef.current === nextUser.uid) return;
      hydratedUidRef.current = nextUser.uid;
      setOrdersLoading(true);

      try {
        // Ensure parent user doc exists before reading/writing subcollections
        await upsertUserProfile(nextUser);

        const [remoteCart, remoteWishlist, remoteOrders] = await Promise.all([
          fetchUserBag(nextUser.uid),
          fetchUserWishlist(nextUser.uid),
          fetchUserOrders(nextUser.uid),
        ]);

        // Merge any guest cart items into Firestore once
        const guestCart = cartRef.current;
        const mergedCartMap = new Map<string, CartItem>();
        for (const item of remoteCart) {
          mergedCartMap.set(item.key, item);
        }
        const pendingCartWrites: CartItem[] = [];
        for (const guestItem of guestCart) {
          const existing = mergedCartMap.get(guestItem.key);
          if (existing) {
            const combinedQty = Math.min(10, Math.max(existing.quantity, guestItem.quantity));
            if (combinedQty !== existing.quantity) {
              const updated = { ...existing, quantity: combinedQty };
              mergedCartMap.set(guestItem.key, updated);
              pendingCartWrites.push(updated);
            }
          } else {
            mergedCartMap.set(guestItem.key, guestItem);
            pendingCartWrites.push(guestItem);
          }
        }
        if (pendingCartWrites.length > 0) {
          await Promise.all(pendingCartWrites.map((item) => saveCartItem(nextUser.uid, item)));
        }
        setCart(Array.from(mergedCartMap.values()));

        // Merge any guest wishlist items into Firestore once
        const guestWishlist = wishlistRef.current;
        const mergedWishlistSet = new Set<string>(remoteWishlist);
        const pendingWishWrites: string[] = [];
        for (const id of guestWishlist) {
          if (!mergedWishlistSet.has(id)) {
            mergedWishlistSet.add(id);
            pendingWishWrites.push(id);
          }
        }
        if (pendingWishWrites.length > 0) {
          await Promise.all(pendingWishWrites.map((id) => saveWishlistItem(nextUser.uid, id)));
        }
        setWishlist(Array.from(mergedWishlistSet));
        setOrders(remoteOrders);
      } catch (err) {
        console.error('Failed to sync account data:', err);
        showToast('Could not sync your saved account data right now.');
      } finally {
        setOrdersLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const mapAuthError = (error: unknown, fallback: string): string => {
    const code = (error as { code?: string })?.code ?? '';
    switch (code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return '';
      case 'auth/popup-blocked':
        return 'Your browser blocked the sign-in window. Please allow popups and try again.';
      case 'auth/operation-not-allowed':
        return 'Email/password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Please check your details and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try signing in instead.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      default:
        return fallback;
    }
  };

  const syncVerifiedUser = async (verifiedUser: User) => {
    if (!verifiedUser.emailVerified || hydratedUidRef.current === verifiedUser.uid) return;
    hydratedUidRef.current = verifiedUser.uid;
    setOrdersLoading(true);
    try {
      await upsertUserProfile(verifiedUser);
      const [remoteCart, remoteWishlist, remoteOrders] = await Promise.all([
        fetchUserBag(verifiedUser.uid),
        fetchUserWishlist(verifiedUser.uid),
        fetchUserOrders(verifiedUser.uid),
      ]);
      setCart(remoteCart);
      setWishlist((prev) => Array.from(new Set([...remoteWishlist, ...prev])));
      setOrders(remoteOrders);
    } catch (err) {
      console.error('Failed to sync account data:', err);
      showToast('Could not sync your saved account data right now.');
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthFeedback(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setAccountNotice(null);
      showToast(`Welcome, ${result.user.displayName?.split(' ')[0] || 'back'}`);
    } catch (error) {
      const message = mapAuthError(error, 'Sign in could not be completed. Please try again.');
      setAuthError(message || null);
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    setSigningIn(true);
    setAuthError(null);
    setAuthFeedback(null);
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      setAccountNotice(null);
      showToast(`Welcome, ${result.user.displayName?.split(' ')[0] || 'back'}`);
    } catch (error) {
      setAuthError(mapAuthError(error, 'Sign in could not be completed. Please try again.'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setAuthError('Please enter your full name.');
      return;
    }
    setSigningIn(true);
    setAuthError(null);
    setAuthFeedback(null);
    try {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(result.user, { displayName: trimmedName.slice(0, 120) });
      setUser(auth.currentUser ?? result.user);
      try {
        await sendEmailVerification(result.user);
        setAuthFeedback('Account created. A verification link has been sent to your email.');
      } catch {
        setAuthFeedback('Account created. Please verify your email to sync your account.');
      }
      setAccountNotice(null);
      showToast(`Welcome, ${trimmedName.split(' ')[0]}`);
    } catch (error) {
      setAuthError(mapAuthError(error, 'Could not create your account. Please try again.'));
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    if (!email.trim()) {
      setAuthError('Enter your email address above first, then click Forgot password.');
      return;
    }
    setAuthError(null);
    setAuthFeedback(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthFeedback('If an account exists for that email, a reset link has been sent.');
    } catch (error) {
      setAuthError(mapAuthError(error, 'Could not send reset email. Please try again.'));
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthFeedback(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthFeedback('Verification link sent. Check your inbox and spam folder.');
    } catch (error) {
      setAuthError(mapAuthError(error, 'Could not resend verification email right now.'));
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthFeedback(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed.emailVerified) {
        setUser(refreshed);
        await syncVerifiedUser(refreshed);
        showToast('Email verified — account synced');
      } else {
        setAuthError('Email is not verified yet. Please click the link in your inbox first.');
      }
    } catch {
      setAuthError('Could not refresh verification status right now.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      hydratedUidRef.current = null;
      setCart([]);
      setWishlist([]);
      setOrders([]);
      setRecentOrder(null);
      setAuthError(null);
      setAuthFeedback(null);
      try {
        window.localStorage.removeItem(CART_STORAGE_KEY);
        window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
      } catch {
        // Ignore storage issues
      }
      setAccountOpen(false);
      showToast('Signed out');
    } catch {
      showToast('Unable to sign out right now.');
    }
  };

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'All') return catalogProducts;
    return catalogProducts.filter((p) => p.category === activeCategory);
  }, [activeCategory, catalogProducts]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToBag = (product: Product, variantId: string, quantity = 1): boolean => {
    if (!user) {
      setSelectedProduct(null);
      setWishlistOpen(false);
      setBagOpen(false);
      setAccountNotice('Please sign in to add items to your shopping bag.');
      setAccountOpen(true);
      showToast('Sign in required to add items to your bag');
      return false;
    }

    if (product.stock <= 0) {
      showToast('This piece is currently sold out.');
      return false;
    }

    const maxQty = Math.min(10, product.stock);
    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    const key = `${product.id}__${variant.id}`;

    let nextItem: CartItem | null = null;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        const updated: CartItem = {
          ...existing,
          quantity: Math.min(maxQty, existing.quantity + quantity),
        };
        nextItem = updated;
        return prev.map((item) => (item.key === key ? updated : item));
      }
      const created: CartItem = {
        key,
        productId: product.id,
        variantId: variant.id,
        variantLabel: variant.label,
        unitPrice: variant.price,
        quantity: Math.min(maxQty, Math.max(1, quantity)),
      };
      nextItem = created;
      return [...prev, created];
    });

    if (nextItem && user.emailVerified) {
      void saveCartItem(user.uid, nextItem).catch(() => {
        showToast('Could not sync bag item.');
      });
    }

    showToast(`Added ${product.name} (${variant.label}) to your bag`);
    return true;
  };

  const handleQuickAdd = (product: Product): boolean => {
    return handleAddToBag(product, product.variants[0].id, 1);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    const current = cart.find((item) => item.key === key);
    if (!current) return;
    const nextQty = current.quantity + delta;

    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      if (user?.emailVerified) {
        void deleteCartItem(user.uid, key).catch(() => {
          showToast('Could not remove item from your account bag.');
        });
      }
      return;
    }

    const boundedQty = Math.min(10, nextQty);
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: boundedQty } : item))
    );
    if (user?.emailVerified) {
      void updateCartItemQty(user.uid, key, boundedQty).catch(() => {
        showToast('Could not update quantity in your account bag.');
      });
    }
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
    if (user?.emailVerified) {
      void deleteCartItem(user.uid, key).catch(() => {
        showToast('Could not remove item from your account bag.');
      });
    }
  };

  const handleClearBag = () => {
    const keys = cart.map((item) => item.key);
    setCart([]);
    if (user?.emailVerified && keys.length > 0) {
      void clearUserCart(user.uid, keys).catch(() => {
        showToast('Could not clear account bag.');
      });
    }
  };

  const handleToggleWishlist = (productId: string) => {
    const product = catalogProducts.find((p) => p.id === productId);
    const exists = wishlist.includes(productId);

    if (exists) {
      setWishlist((prev) => prev.filter((id) => id !== productId));
      if (user?.emailVerified) {
        void deleteWishlistItem(user.uid, productId).catch(() => {
          showToast('Could not remove saved item.');
        });
      }
      if (product) showToast(`Removed ${product.name} from saved items`);
    } else {
      setWishlist((prev) => [...prev, productId]);
      if (user?.emailVerified) {
        void saveWishlistItem(user.uid, productId).catch(() => {
          showToast('Could not save item to your account.');
        });
      }
      if (product) showToast(`Saved ${product.name}`);
    }
  };

  const handleOrderPlaced = (order: PlacedOrder) => {
    setRecentOrder(order);
    if (user?.emailVerified) {
      void saveOrderRecord(user.uid, order)
        .then(() => {
          setOrders((prev) => [
            { ...order, id: order.orderNumber, createdAtMs: Date.now() },
            ...prev,
          ]);
        })
        .catch(() => {
          showToast('Order placed, though saving to order history failed.');
        });
    }
    showToast(`Order ${order.orderNumber} confirmed`);
  };

  const scrollToCollection = (cat: FilterCategory) => {
    setActiveCategory(cat);
    const el = document.getElementById('collection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const irisNoir =
    catalogProducts.find((p) => p.id === 'iris-noir') ?? catalogProducts[0] ?? PRODUCTS[0];
  const ritualSet =
    catalogProducts.find((p) => p.id === 'discovery-ritual-set') ??
    catalogProducts.find((p) => p.category === 'Sets') ??
    catalogProducts[0] ??
    PRODUCTS[0];

  if (pathname === ADMIN_ROUTE) {
    return (
      <AdminPage
        user={user}
        authReady={authReady}
        dbProducts={dbProducts}
        dbProductsLoading={dbProductsLoading}
        onRefreshProducts={loadCatalog}
        onGoogleSignIn={handleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onSignOut={handleSignOut}
        authError={authError}
        signingIn={signingIn}
        onReturnHome={() => navigate('/')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814] flex flex-col">
      <Header
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        user={user}
        onSelectCategory={setActiveCategory}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenBag={() => setBagOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
      />

      <main className="flex-1">
        {/* 1. Full-bleed campaign hero */}
        <HeroSection onShopHero={() => setSelectedProduct(irisNoir)} />

        {/* Subtle confirmation banner if an order was just completed */}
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
        allProducts={catalogProducts}
        isSaved={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToBag={handleAddToBag}
        onSelectProduct={setSelectedProduct}
      />

      <ShoppingBagDrawer
        isOpen={bagOpen}
        items={cart}
        products={catalogProducts}
        defaultName={user?.displayName ?? ''}
        defaultEmail={user?.email ?? ''}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={handleClearBag}
        onOrderPlaced={handleOrderPlaced}
      />

      <WishlistDrawer
        isOpen={wishlistOpen}
        savedIds={wishlist}
        products={catalogProducts}
        onClose={() => setWishlistOpen(false)}
        onRemove={handleToggleWishlist}
        onMoveToBag={(product) => {
          const added = handleQuickAdd(product);
          if (added) {
            setWishlistOpen(false);
            setBagOpen(true);
          }
        }}
        onOpenDetail={setSelectedProduct}
      />

      <AccountDrawer
        isOpen={accountOpen}
        user={user}
        authReady={authReady}
        signingIn={signingIn}
        authError={authError}
        authFeedback={authFeedback}
        notice={accountNotice}
        orders={orders}
        ordersLoading={ordersLoading}
        bagCount={cartCount}
        wishlistCount={wishlist.length}
        onClose={() => {
          setAccountOpen(false);
          setAccountNotice(null);
          setAuthError(null);
          setAuthFeedback(null);
        }}
        onClearAuthMessages={() => {
          setAuthError(null);
          setAuthFeedback(null);
        }}
        onGoogleSignIn={handleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onPasswordReset={handlePasswordReset}
        onResendVerification={handleResendVerification}
        onRefreshVerification={handleRefreshVerification}
        onSignOut={handleSignOut}
        onOpenBag={() => setBagOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
      />

      <SearchOverlay
        isOpen={searchOpen}
        products={catalogProducts}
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
