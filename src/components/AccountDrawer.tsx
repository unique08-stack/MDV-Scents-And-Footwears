import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Eye, EyeOff, Loader2, LogOut, X } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { StoredOrder } from '../lib/storeDb';

type AuthMode = 'signin' | 'signup';

interface AccountDrawerProps {
  isOpen: boolean;
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  authFeedback?: string | null;
  notice?: string | null;
  orders: StoredOrder[];
  ordersLoading: boolean;
  bagCount: number;
  wishlistCount: number;
  onClose: () => void;
  onClearAuthMessages: () => void;
  onGoogleSignIn: () => void;
  onEmailSignIn: (email: string, password: string) => void;
  onEmailSignUp: (name: string, email: string, password: string) => void;
  onPasswordReset: (email: string) => void;
  onResendVerification: () => void;
  onRefreshVerification: () => void;
  onSignOut: () => void;
  onOpenBag: () => void;
  onOpenWishlist: () => void;
}

export function AccountDrawer({
  isOpen,
  user,
  authReady,
  signingIn,
  authError,
  authFeedback = null,
  notice = null,
  orders,
  ordersLoading,
  bagCount,
  wishlistCount,
  onClose,
  onClearAuthMessages,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onPasswordReset,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onOpenBag,
  onOpenWishlist,
}: AccountDrawerProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setShowPassword(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const initial = (user?.displayName || user?.email || 'M').charAt(0).toUpperCase();

  const switchMode = (next: AuthMode) => {
    setMode(next);
    onClearAuthMessages();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'signin') {
      onEmailSignIn(email, password);
    } else {
      onEmailSignUp(name, email, password);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#120c09]/55 backdrop-blur-[2px] animate-mdv-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Account"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#f8f5f0] text-[#1e1814] flex flex-col animate-mdv-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#dad2c6] flex items-center justify-between gap-4">
          <h2 className="font-serif text-[26px] leading-none text-[#1e1814]">
            {user ? 'Your Account' : mode === 'signin' ? 'Sign In' : 'Create Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account drawer"
            className="h-9 w-9 flex items-center justify-center text-[#5c544b] hover:text-[#1e1814] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Body */}
        {!authReady ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#7b7267]" />
          </div>
        ) : !user ? (
          <div className="flex-1 overflow-y-auto px-6 py-7 flex flex-col justify-between">
            <div>
              {/* Mode switcher */}
              <div
                role="tablist"
                aria-label="Account access mode"
                className="flex items-center gap-7 border-b border-[#dad2c6] mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => switchMode('signin')}
                  className={`pb-2.5 text-[12px] tracking-[0.14em] uppercase border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'signin'
                      ? 'border-[#1c130e] text-[#1e1814] font-medium'
                      : 'border-transparent text-[#7b7267] hover:text-[#1e1814]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => switchMode('signup')}
                  className={`pb-2.5 text-[12px] tracking-[0.14em] uppercase border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'signup'
                      ? 'border-[#1c130e] text-[#1e1814] font-medium'
                      : 'border-transparent text-[#7b7267] hover:text-[#1e1814]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {notice && (
                <p
                  role="status"
                  className="mb-5 px-4 py-3 border border-[#d6c8b6] bg-[#f0ebe2] text-[13px] text-[#3a2a1d]"
                >
                  {notice}
                </p>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-[12px] text-[#5c544b] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Adaeze Okafor"
                      className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-[12px] text-[#5c544b] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={180}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="text-[12px] text-[#5c544b]">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => onPasswordReset(email)}
                        disabled={signingIn}
                        className="text-[12px] text-[#7b7267] hover:text-[#1e1814] underline underline-offset-4 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                      className="w-full h-11 pl-3.5 pr-11 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-[#7b7267] hover:text-[#1e1814] transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 stroke-[1.5]" />
                      ) : (
                        <Eye className="w-4 h-4 stroke-[1.5]" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-[13px] text-[#8c2d23] leading-snug" role="alert">
                    {authError}
                  </p>
                )}

                {authFeedback && (
                  <p
                    role="status"
                    className="px-3.5 py-2.5 border border-[#cfc6b8] bg-[#f0ebe2] text-[13px] text-[#2e241b] leading-snug"
                  >
                    {authFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full h-12 px-5 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] disabled:opacity-60 text-[12px] tracking-[0.14em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {signingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{mode === 'signin' ? 'Signing in...' : 'Creating account...'}</span>
                    </>
                  ) : (
                    <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="my-6 flex items-center gap-4">
                <div className="h-px flex-1 bg-[#dad2c6]" />
                <span className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267]">or</span>
                <div className="h-px flex-1 bg-[#dad2c6]" />
              </div>

              {/* Google Sign-In option */}
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={signingIn}
                className="w-full h-11 px-5 border border-[#1c130e] text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] disabled:opacity-60 text-[12px] tracking-[0.12em] uppercase transition-colors flex items-center justify-center gap-3 cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.38-1.64 4.04-5.27 4.04-3.17 0-5.76-2.62-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 3.81 14.68 2.9 12.17 2.9 7.03 2.9 2.88 7.05 2.88 12.2s4.15 9.3 9.29 9.3c5.36 0 8.92-3.77 8.92-9.08 0-.61-.07-1.08-.14-1.32z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-7 w-full h-11 border border-[#dad2c6] text-[#5c544b] hover:border-[#1c130e] hover:text-[#1e1814] text-[12px] tracking-[0.12em] uppercase transition-colors cursor-pointer"
            >
              Continue as Guest
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {/* Profile summary */}
              <div className="flex items-center gap-4 pb-6 border-b border-[#dad2c6]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'Profile avatar'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover bg-[#eae4da] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#1c130e] text-[#f8f5f0] flex items-center justify-center font-serif text-[22px] shrink-0">
                    {initial}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-serif text-[23px] leading-tight text-[#1e1814] truncate">
                    {user.displayName || 'MDV Client'}
                  </p>
                  <p className="text-[13px] text-[#7b7267] truncate">{user.email}</p>
                </div>
              </div>

              {/* Email verification prompt for unverified email/password accounts */}
              {!user.emailVerified && (
                <div className="mt-5 p-4 border border-[#d6c8b6] bg-[#f0ebe2] space-y-3">
                  <p className="text-[13px] text-[#2e241b] leading-relaxed">
                    Please verify your email address ({user.email}) using the link we sent to sync your shopping bag, wishlist, and order history.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onRefreshVerification}
                      className="px-3.5 py-2 bg-[#1c130e] text-[#f8f5f0] text-[11px] tracking-[0.12em] uppercase cursor-pointer hover:bg-[#35241a] transition-colors"
                    >
                      I&apos;ve Verified
                    </button>
                    <button
                      type="button"
                      onClick={onResendVerification}
                      className="text-[11px] tracking-[0.12em] uppercase text-[#422e22] underline underline-offset-4 cursor-pointer hover:opacity-75"
                    >
                      Resend Email
                    </button>
                  </div>
                  {authFeedback && (
                    <p className="text-[12px] text-[#422e22]">{authFeedback}</p>
                  )}
                  {authError && (
                    <p className="text-[12px] text-[#8c2d23]">{authError}</p>
                  )}
                </div>
              )}

              {/* Quick navigation links */}
              <div className="grid grid-cols-2 divide-x divide-[#dad2c6] border-b border-[#dad2c6]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBag();
                  }}
                  className="py-4 text-left pr-4 hover:opacity-75 transition-opacity cursor-pointer"
                >
                  <p className="text-[11px] tracking-[0.12em] uppercase text-[#7b7267]">
                    Shopping Bag
                  </p>
                  <p className="mt-1 font-serif text-[24px] leading-none text-[#1e1814] tabular-nums">
                    {bagCount}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWishlist();
                  }}
                  className="py-4 text-left pl-4 hover:opacity-75 transition-opacity cursor-pointer"
                >
                  <p className="text-[11px] tracking-[0.12em] uppercase text-[#7b7267]">
                    Saved Items
                  </p>
                  <p className="mt-1 font-serif text-[24px] leading-none text-[#1e1814] tabular-nums">
                    {wishlistCount}
                  </p>
                </button>
              </div>

              {/* Order History */}
              <div className="pt-6">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267]">
                    Order History
                  </h3>
                  <span className="text-[12px] text-[#7b7267] tabular-nums">
                    {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                  </span>
                </div>

                {ordersLoading ? (
                  <div className="py-10 flex items-center justify-center text-[#7b7267] gap-2 text-[13px]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading orders...</span>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="py-8 border border-[#e2dad0] bg-[#f4f0e9] px-5 text-center">
                    <p className="font-serif text-[20px] text-[#1e1814]">No orders yet</p>
                    <p className="mt-1 text-[13px] text-[#7b7267]">
                      Your confirmed orders will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#e2dad0]">
                    {orders.map((order) => (
                      <li key={order.id} className="py-4 first:pt-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-[13px] font-medium tracking-[0.04em] text-[#1e1814] tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span className="text-[14px] font-medium text-[#1e1814] tabular-nums">
                            {formatPrice(order.total)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#7b7267]">
                          {order.placedAt} · {order.paymentMethod} · Confirmed
                        </p>
                        <p className="mt-1.5 text-[13px] text-[#5c544b] leading-snug">
                          {order.items
                            .map((i) => `${i.quantity}× ${i.name} (${i.variantLabel})`)
                            .join(', ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Sign out footer */}
            <div className="p-6 border-t border-[#dad2c6] bg-[#f4f0e9]">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full h-11 border border-[#1c130e] text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] text-[12px] tracking-[0.14em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 stroke-[1.75]" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
