import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  formatPrice,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from '../data/catalog';
import { CartItem, PlacedOrder, Product } from '../types';
import { ResilientImage } from './ResilientImage';

type DrawerStep = 'bag' | 'checkout' | 'confirmation';

interface ShoppingBagDrawerProps {
  isOpen: boolean;
  products: Product[];
  items: CartItem[];
  defaultName?: string;
  defaultEmail?: string;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
  onOrderPlaced: (order: PlacedOrder) => void;
}

export function ShoppingBagDrawer({
  isOpen,
  products,
  items,
  defaultName = '',
  defaultEmail = '',
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onOrderPlaced,
}: ShoppingBagDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    paymentMethod: 'Card' as 'Card' | 'Bank Transfer' | 'Cash on Delivery',
  });
  const [formError, setFormError] = useState('');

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
    if (isOpen && step === 'confirmation' && items.length > 0) {
      setStep('bag');
    }
  }, [isOpen, items.length, step]);

  useEffect(() => {
    if (!isOpen) return;
    setForm((prev) => ({
      ...prev,
      customerName: prev.customerName || defaultName,
      email: prev.email || defaultEmail,
    }));
  }, [isOpen, defaultName, defaultEmail]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal + shipping;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleClose = () => {
    onClose();
    if (step === 'confirmation') {
      setTimeout(() => setStep('bag'), 200);
    }
  };

  const handleSubmitOrder = (e: FormEvent) => {
    e.preventDefault();
    if (
      !form.customerName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      setFormError('Please complete all delivery fields to place your order.');
      return;
    }
    setFormError('');

    const orderNumber = `MDV-${Date.now().toString().slice(-6)}`;
    const placed: PlacedOrder = {
      orderNumber,
      placedAt: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      customerName: form.customerName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      paymentMethod: form.paymentMethod,
      items: items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        return {
          name: product?.name ?? item.productId,
          variantLabel: item.variantLabel,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        };
      }),
      subtotal,
      shipping,
      total,
    };

    setOrder(placed);
    onOrderPlaced(placed);
    onClearBag();
    setStep('confirmation');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#120c09]/55 backdrop-blur-[2px] animate-mdv-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#f8f5f0] text-[#1e1814] flex flex-col animate-mdv-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#dad2c6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to shopping bag"
                className="p-1 text-[#5c544b] hover:text-[#1e1814] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-serif text-[26px] leading-none text-[#1e1814]">
              {step === 'bag' && 'Your Bag'}
              {step === 'checkout' && 'Checkout'}
              {step === 'confirmation' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="h-9 w-9 flex items-center justify-center text-[#5c544b] hover:text-[#1e1814] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* STEP 1: BAG */}
        {step === 'bag' && (
          <>
            {items.length > 0 && (
              <div className="px-6 py-3.5 bg-[#f0ebe2] border-b border-[#e2dad0] text-[12px] text-[#422e22]">
                {remainingForFreeShipping > 0 ? (
                  <p className="tabular-nums">
                    Add {formatPrice(remainingForFreeShipping)} more for complimentary express delivery.
                  </p>
                ) : (
                  <p>Your order qualifies for complimentary express delivery and a 2ml sample vial.</p>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <p className="font-serif text-[26px] text-[#1e1814]">Your bag is empty</p>
                  <p className="mt-2 text-[14px] text-[#7b7267] max-w-xs leading-relaxed">
                    Explore our small-batch fragrances and handcrafted Italian leather footwear.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 px-6 py-3 border border-[#1c130e] text-[12px] tracking-[0.12em] uppercase text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] transition-colors cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#e2dad0]">
                  {items.map((item) => {
                    const product = products.find((p) => p.id === item.productId);
                    if (!product) return null;
                    return (
                      <li key={item.key} className="py-5 first:pt-0 flex gap-4">
                        <div
                          className="w-20 h-24 shrink-0 overflow-hidden"
                          style={{ backgroundColor: product.imageBg }}
                        >
                          <ResilientImage
                            src={product.image}
                            alt={product.name}
                            className={`w-full h-full object-cover ${product.imagePosition ?? 'object-center'}`}
                            fallbackTitle={product.name}
                            fallbackBg={product.imageBg}
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-serif text-[20px] leading-tight text-[#1e1814] truncate">
                                {product.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.key)}
                                aria-label={`Remove ${product.name}`}
                                className="p-1 text-[#8f8579] hover:text-[#1e1814] transition-colors cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                              </button>
                            </div>
                            <p className="mt-0.5 text-[12px] text-[#7b7267]">
                              {product.subtitle} · {item.variantLabel}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-3">
                            <div className="inline-flex items-center border border-[#dad2c6]">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.key, -1)}
                                aria-label="Decrease quantity"
                                className="h-8 w-8 flex items-center justify-center hover:bg-[#eae4da] transition-colors cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-7 text-center text-[12px] font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.key, 1)}
                                aria-label="Increase quantity"
                                className="h-8 w-8 flex items-center justify-center hover:bg-[#eae4da] transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-[14px] font-medium tabular-nums text-[#1e1814]">
                              {formatPrice(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-[#dad2c6] bg-[#f4f0e9] space-y-3">
                <div className="flex justify-between text-[13px] text-[#5c544b]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#1e1814]">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[13px] text-[#5c544b]">
                  <span>Express Delivery</span>
                  <span className="tabular-nums text-[#1e1814]">
                    {shipping === 0 ? 'Complimentary' : formatPrice(shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-[15px] font-medium pt-2 border-t border-[#dad2c6] text-[#1e1814]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatPrice(total)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full mt-2 h-12 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </>
        )}

        {/* STEP 2: CHECKOUT */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
              <div>
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267] mb-3">
                  Delivery Details
                </p>
                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="chk-name" className="block text-[12px] text-[#5c544b] mb-1">
                      Full Name
                    </label>
                    <input
                      id="chk-name"
                      type="text"
                      required
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      placeholder="Adaeze Okafor"
                      className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-email" className="block text-[12px] text-[#5c544b] mb-1">
                      Email Address
                    </label>
                    <input
                      id="chk-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-[12px] text-[#5c544b] mb-1">
                      Phone Number
                    </label>
                    <input
                      id="chk-phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+1 (555) 234-5678"
                      className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-address" className="block text-[12px] text-[#5c544b] mb-1">
                      Street Address
                    </label>
                    <input
                      id="chk-address"
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="14 Mercer Street, Apt 4B"
                      className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-city" className="block text-[12px] text-[#5c544b] mb-1">
                      City &amp; Postal Code
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="London SW1A 1AA"
                      className="w-full h-11 px-3.5 bg-transparent border border-[#cfc6b8] focus:border-[#1c130e] focus:outline-none text-[14px]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#dad2c6]">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267] mb-3">
                  Payment Method
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {(['Card', 'Bank Transfer', 'Cash on Delivery'] as const).map((method) => {
                    const active = form.paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setForm({ ...form, paymentMethod: method })}
                        className={`px-4 py-3 text-left text-[13px] border transition-colors flex items-center justify-between cursor-pointer ${
                          active
                            ? 'border-[#1c130e] bg-[#f0ebe2] text-[#1c130e] font-medium'
                            : 'border-[#dad2c6] text-[#5c544b] hover:border-[#8f8579]'
                        }`}
                      >
                        <span>{method}</span>
                        {active && <Check className="w-4 h-4 stroke-[1.75]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p className="text-[13px] text-[#8c2d23]" role="alert">
                  {formError}
                </p>
              )}
            </div>

            <div className="p-6 border-t border-[#dad2c6] bg-[#f4f0e9] space-y-3">
              <div className="flex justify-between text-[14px] text-[#1e1814]">
                <span>Order Total ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span className="font-medium tabular-nums">{formatPrice(total)}</span>
              </div>
              <p className="text-[11px] text-[#7b7267]">
                Includes complimentary 2ml discovery sample vial.
              </p>
              <button
                type="submit"
                className="w-full h-12 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
              >
                Place Order · {formatPrice(total)}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: CONFIRMATION */}
        {step === 'confirmation' && order && (
          <div className="flex-1 overflow-y-auto px-6 py-10 flex flex-col justify-between">
            <div>
              <div className="h-11 w-11 rounded-full bg-[#1c130e] text-[#f8f5f0] flex items-center justify-center mb-6">
                <Check className="w-5 h-5 stroke-[1.75]" />
              </div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267]">
                {order.orderNumber} · {order.placedAt}
              </p>
              <h3 className="mt-2 font-serif text-[32px] leading-tight text-[#1e1814]">
                Thank you, {order.customerName.split(' ')[0]}.
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed text-[#5c544b]">
                Your order is confirmed and being prepared at our atelier. A receipt summary has been prepared for {order.email}.
              </p>

              <div className="mt-7 pt-5 border-t border-[#dad2c6] space-y-2.5 text-[13px]">
                {order.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex justify-between gap-4">
                    <span className="text-[#1e1814]">
                      {item.quantity} × {item.name}{' '}
                      <span className="text-[#7b7267]">({item.variantLabel})</span>
                    </span>
                    <span className="tabular-nums text-[#1e1814]">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-3 border-t border-[#e2dad0] font-medium text-[#1e1814]">
                  <span>Total ({order.paymentMethod})</span>
                  <span className="tabular-nums">{formatPrice(order.total)}</span>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#dad2c6] text-[13px] text-[#5c544b] space-y-1">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#7b7267] mb-1.5">
                  Shipping To
                </p>
                <p className="text-[#1e1814]">{order.customerName}</p>
                <p>{order.address}</p>
                <p>{order.city}</p>
                <p>{order.phone}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-8 w-full h-12 border border-[#1c130e] text-[#1c130e] hover:bg-[#1c130e] hover:text-[#f8f5f0] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
