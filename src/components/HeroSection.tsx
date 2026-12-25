import { ArrowUpRight } from 'lucide-react';
import { BRAND_IMAGES } from '../data/catalog';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onShopHero: () => void;
}

export function HeroSection({ onShopHero }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative w-full min-h-[620px] h-[90vh] max-h-[860px] bg-[#24160f] overflow-hidden flex items-center"
    >
      {/* Full-bleed campaign image */}
      <ResilientImage
        src={BRAND_IMAGES.heroIris}
        alt="MDV Iris Noir Extrait de Parfum bottle beside a dusty-mauve iris bloom on honed white marble"
        className="absolute inset-0 w-full h-full object-cover object-[76%_center] md:object-center"
        fallbackTitle="Iris Noir"
        fallbackBg="#24160f"
      />

      {/* Measured contrast scrim for crisp headline legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#1a100b]/92 via-[#24160f]/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1a100b]/55 to-transparent"
      />

      {/* Editorial hero copy */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-6 md:px-10 pt-24">
        <div className="max-w-xl">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#d8cfc4] mb-5">
            New Fragrance Chapter
          </p>
          <h1 className="font-serif font-normal text-[#f8f5f0] text-[clamp(2.65rem,5.2vw,4.5rem)] leading-[1.06] tracking-[-0.015em] [text-wrap:balance]">
            The <em className="italic font-light">softness</em> of iris,
            <br />
            the <em className="italic font-light">depth</em> of suede
          </h1>
          <p className="mt-6 text-[15px] leading-[1.65] text-[#e2dad0] max-w-md">
            Small-batch fragrances and hand-lasted leather footwear crafted by MDV Scents and Footwears.
          </p>
          <div className="mt-9">
            <button
              type="button"
              onClick={onShopHero}
              className="group inline-flex items-center gap-3 px-7 py-3.5 border border-[#f8f5f0]/45 bg-[#1a100b]/25 backdrop-blur-[2px] text-[12px] tracking-[0.14em] uppercase text-[#f8f5f0] hover:bg-[#f8f5f0] hover:text-[#1c130e] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f8f5f0]"
            >
              <span>Shop Iris Noir</span>
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
