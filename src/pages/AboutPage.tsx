import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const AboutPage: React.FC = () => {
  const { navigate } = useStore();

  return (
    <div className="pt-[104px] pb-24">
      <section className="relative h-[56vh] min-h-[420px] bg-[#141311] overflow-hidden flex items-end">
        <img
          src="/src/assets/images/editorial_banner_silk_1797700132822.jpg"
          alt="Maison Al-Noor Atelier Heritage"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-6 lg:px-12 pb-14 text-white">
          <p className="text-xs tracking-[0.2em] uppercase text-[#E5D5B7] mb-3">
            Dubai Design District · Est. 2019
          </p>
          <h1 className="font-editorial text-5xl lg:text-6xl font-medium max-w-2xl">
            Architectural Modesty Crafted for Global Boutiques
          </h1>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248]">Our Philosophy</p>
          <h2 className="font-editorial text-4xl text-[#171614]">
            Where Gulf Heritage Meets Contemporary Couture Tailoring
          </h2>
          <p className="text-sm text-[#4D4942] leading-relaxed">
            Maison Al-Noor was established in Dubai to serve both discerning private clients and international luxury fashion retailers seeking uncompromising fabric provenance, refined proportion, and dependable B2B fulfillment.
          </p>
          <p className="text-sm text-[#4D4942] leading-relaxed">
            Every collection is cut from milled Japanese matte crepe, Korean nida, pure mulberry silk, and silk-organza blends—customizable across silhouettes, trims, and size runs with transparent per-piece and wholesale MOQ pricing.
          </p>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className="bg-[#171614] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Explore Current Collection</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <img
            src="/src/assets/images/product_abaya_obsidian_1797700133956.jpg"
            alt="Obsidian Bisht Craftsmanship"
            referrerPolicy="no-referrer"
            className="w-full aspect-[3/4] object-cover object-top"
          />
          <img
            src="/src/assets/images/product_dress_emerald_1797700132737.jpg"
            alt="Emerald Satin Pleating"
            referrerPolicy="no-referrer"
            className="w-full aspect-[3/4] object-cover object-top mt-8"
          />
        </div>
      </section>
    </div>
  );
};
