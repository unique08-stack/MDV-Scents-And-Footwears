import { FormEvent, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { FilterCategory } from '../types';

interface FooterProps {
  onSelectCategory: (cat: FilterCategory) => void;
}

export function Footer({ onSelectCategory }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);
  const [inquiry, setInquiry] = useState({ name: '', email: '', message: '' });
  const [inquirySent, setInquirySent] = useState(false);

  const jumpToShop = (cat: FilterCategory) => {
    onSelectCategory(cat);
    const el = document.getElementById('collection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  const handleInquiry = (e: FormEvent) => {
    e.preventDefault();
    if (!inquiry.name.trim() || !inquiry.email.trim() || !inquiry.message.trim()) return;
    setInquirySent(true);
    setInquiry({ name: '', email: '', message: '' });
  };

  return (
    <footer id="contact" className="bg-[#efebe4] text-[#1e1814] border-t border-[#dad2c6]">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Brand column */}
          <div className="md:col-span-4">
            <p className="font-serif text-[28px] tracking-[0.04em] text-[#1e1814]">
              MDV Scents &amp; Footwears
            </p>
            <p className="mt-4 text-[14px] leading-[1.7] text-[#5c544b] max-w-xs">
              Fine fragrances composed in quiet contrast and hand-lasted footwear shaped from supple Italian leathers.
            </p>
            <div className="mt-6 text-[13px] text-[#5c544b] space-y-1">
              <p>
                <a
                  href="mailto:agbogununique2008@gmail.com"
                  className="hover:text-[#1e1814] hover:underline underline-offset-4 transition-colors"
                >
                  agbogununique2008@gmail.com
                </a>
              </p>
              <p>
                <a
                  href="tel:+2347064747816"
                  className="hover:text-[#1e1814] hover:underline underline-offset-4 transition-colors tabular-nums"
                >
                  +2347064747816
                </a>
              </p>
              <p>Mon – Sat · 09:00 – 18:00</p>
            </div>
          </div>

          {/* Shop links */}
          <div className="md:col-span-2">
            <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267] mb-4">
              Collection
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#3a312a]">
              <li>
                <button
                  type="button"
                  onClick={() => jumpToShop('All')}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Shop All
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToShop('Fragrances')}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Fragrances
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToShop('Footwear')}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Footwear
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToShop('Sets')}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Discovery Sets
                </button>
              </li>
            </ul>
          </div>

          {/* House links */}
          <div className="md:col-span-2">
            <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267] mb-4">
              Client Care
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#3a312a]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setContactOpen((v) => !v);
                    setInquirySent(false);
                  }}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Write to the Atelier
                </button>
              </li>
              <li className="text-[#5c544b]">14-Day Unworn Returns</li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="md:col-span-4">
            <h3 className="text-[11px] tracking-[0.16em] uppercase text-[#7b7267] mb-4">
              Correspondence
            </h3>
            <p className="text-[14px] leading-relaxed text-[#5c544b]">
              Quiet notes on new fragrance chapters and limited footwear releases.
            </p>
            {subscribed ? (
              <div className="mt-5 py-3 px-4 border border-[#c8bfb2] bg-[#f8f5f0] flex items-center gap-2.5 text-[13px] text-[#1e1814]">
                <Check className="w-4 h-4 shrink-0" />
                <span>You are on the MDV private dispatch list.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-5 flex border-b border-[#1c130e]">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 py-2.5 bg-transparent text-[14px] placeholder:text-[#8f8579] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 pl-4 text-[11px] tracking-[0.14em] uppercase text-[#1c130e] hover:opacity-70 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Join</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Expandable Atelier Inquiry form */}
        {contactOpen && (
          <div className="mt-12 pt-10 border-t border-[#dad2c6] max-w-2xl animate-mdv-down">
            <h3 className="font-serif text-[26px] text-[#1e1814]">Send an Inquiry</h3>
            <p className="mt-1 text-[14px] text-[#5c544b]">
              Ask about scent layering, footwear sizing, gifting, or bespoke orders.
            </p>
            {inquirySent ? (
              <div className="mt-5 p-4 border border-[#c8bfb2] bg-[#f8f5f0] text-[14px] text-[#1e1814] flex items-center gap-2.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>Message received. Our client care desk will reply within one business day.</span>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="mt-5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input
                    type="text"
                    required
                    value={inquiry.name}
                    onChange={(e) => setInquiry({ ...inquiry, name: e.target.value })}
                    placeholder="Your name"
                    className="h-11 px-3.5 bg-[#f8f5f0] border border-[#dad2c6] focus:border-[#1c130e] focus:outline-none text-[14px]"
                  />
                  <input
                    type="email"
                    required
                    value={inquiry.email}
                    onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                    placeholder="Your email"
                    className="h-11 px-3.5 bg-[#f8f5f0] border border-[#dad2c6] focus:border-[#1c130e] focus:outline-none text-[14px]"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={inquiry.message}
                  onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                  placeholder="How can we assist you?"
                  className="w-full p-3.5 bg-[#f8f5f0] border border-[#dad2c6] focus:border-[#1c130e] focus:outline-none text-[14px] resize-none"
                />
                <div className="flex items-center gap-4">
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#1c130e] text-[#f8f5f0] hover:bg-[#35241a] text-[12px] tracking-[0.14em] uppercase transition-colors cursor-pointer"
                  >
                    Send Message
                  </button>
                  <button
                    type="button"
                    onClick={() => setContactOpen(false)}
                    className="text-[12px] tracking-[0.1em] uppercase text-[#7b7267] hover:text-[#1e1814] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Quiet copyright row */}
        <div className="mt-16 pt-6 border-t border-[#dad2c6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-[#7b7267]">
          <p>© {new Date().getFullYear()} MDV Scents and Footwears. All rights reserved.</p>
          <p>Fragrances · Handcrafted Footwear · Discovery Sets</p>
        </div>
      </div>
    </footer>
  );
}
