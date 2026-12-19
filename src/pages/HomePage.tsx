import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { apiRequest } from '../lib/api.ts';

const HERO_IMG = '/src/assets/images/hero_couture_atelier_1797700131643.jpg';
const EDITORIAL_IMG = '/src/assets/images/editorial_banner_silk_1797700132822.jpg';
const STORY_IMG = '/src/assets/images/product_jalabiya_champagne_1797700132832.jpg';

export const HomePage: React.FC = () => {
  const { categories, featuredProducts, navigate, t } = useStore();
  const [cinemaPlaying, setCinemaPlaying] = useState(true);
  const [heroFrame, setHeroFrame] = useState<0 | 1>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<string | null>(null);

  const heroTitleRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: bannerRef,
    offset: ['start end', 'end start'],
  });
  const bannerParallaxY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);

  // GSAP entrance for hero editorial typography
  useEffect(() => {
    if (!heroTitleRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 26,
        opacity: 0,
        duration: 1.0,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, heroTitleRef);
    return () => ctx.revert();
  }, []);

  // Ambient campaign cinema crossfade loop
  useEffect(() => {
    if (!cinemaPlaying) return;
    const timer = window.setInterval(() => {
      setHeroFrame((f) => (f === 0 ? 1 : 0));
    }, 9000);
    return () => window.clearInterval(timer);
  }, [cinemaPlaying]);

  const newArrivals = featuredProducts.filter((p) => p.isNewArrival).slice(0, 4);
  const bestSellers = featuredProducts.filter((p) => p.isBestSeller).slice(0, 4);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: { email: newsletterEmail },
      });
      setNewsletterMsg(res.message);
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg(err instanceof Error ? err.message : 'Subscription failed.');
    }
  };

  return (
    <div className="w-full overflow-x-clip">
      {/* 1. CINEMATIC FULL-SCREEN CAMPAIGN HERO */}
      <section className="relative w-full h-[94svh] min-h-[640px] max-h-[1080px] overflow-hidden bg-[#141311]">
        {/* Looping Ambient Campaign Cinema Stage */}
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt="Maison Al-Noor Dubai Courtyard Couture Campaign"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-[2200ms] ease-in-out animate-cinema-drift ${
              cinemaPlaying ? '' : 'animate-cinema-paused'
            } ${heroFrame === 0 ? 'opacity-100' : 'opacity-0'}`}
          />
          <img
            src={EDITORIAL_IMG}
            alt="Maison Al-Noor Silk Jalabiya Architectural Campaign"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-[2200ms] ease-in-out animate-cinema-drift ${
              cinemaPlaying ? '' : 'animate-cinema-paused'
            } ${heroFrame === 1 ? 'opacity-100' : 'opacity-0'}`}
          />
          {/* Measured Luxury Contrast Scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/35" />
        </div>

        {/* Hero Editorial Typography */}
        <div
          ref={heroTitleRef}
          className="relative z-10 h-full max-w-[1440px] mx-auto px-6 lg:px-14 flex flex-col justify-end pb-16 lg:pb-24"
        >
          <div className="max-w-2xl text-white">
            <p className="hero-reveal text-xs tracking-[0.22em] uppercase text-[#E5D5B7] mb-4">
              {t('hero.eyebrow')}
            </p>
            <h1 className="hero-reveal font-editorial text-5xl sm:text-6xl lg:text-[76px] font-medium leading-[1.02] tracking-[-0.01em] text-white">
              {t('hero.headline1')}
              <br />
              <span className="italic font-normal text-[#F4ECDC]">{t('hero.headline2')}</span>
            </h1>
            <p className="hero-reveal mt-5 text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
              {t('hero.subtitle')}
            </p>
            <div className="hero-reveal mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all' })}
                className="bg-white text-[#141311] hover:bg-[#EAE4DA] px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase transition-all duration-200 flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span>{t('hero.ctaPrimary')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('about')}
                className="border border-white/60 text-white hover:bg-white/10 px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                {t('hero.ctaSecondary')}
              </button>
            </div>
          </div>

          {/* Subtle Film Reel Control */}
          <button
            type="button"
            onClick={() => setCinemaPlaying((p) => !p)}
            aria-label={cinemaPlaying ? 'Pause campaign reel' : 'Play campaign reel'}
            className="absolute bottom-8 right-6 lg:right-14 flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            {cinemaPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{cinemaPlaying ? 'Campaign Reel' : 'Paused'}</span>
          </button>
        </div>
      </section>

      {/* 2. SECOND MAIN EDITORIAL BANNER WITH SCROLL PARALLAX */}
      <section
        ref={bannerRef}
        className="relative w-full h-[76vh] min-h-[520px] max-h-[820px] overflow-hidden bg-[#1D1B18] flex items-center"
      >
        <motion.div
          style={{ y: bannerParallaxY }}
          className="absolute inset-0 -top-12 -bottom-12"
        >
          <img
            src={EDITORIAL_IMG}
            alt="Sculpted in Silk Campaign"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
        </motion.div>

        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-6 lg:px-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl text-white"
          >
            <p className="text-xs tracking-[0.2em] uppercase text-[#E5D5B7] mb-3">
              {t('banner.eyebrow')}
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.08]">
              {t('banner.title')}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed">
              {t('banner.body')}
            </p>
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'luxury-collection' })}
              className="mt-7 border border-white text-white hover:bg-white hover:text-[#141311] px-7 py-3 text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{t('banner.cta')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* 3. FEATURED COLLECTIONS (6 EDITORIAL CATEGORY CARDS) */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-20 lg:py-28">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-2">
              Curated Wardrobes
            </p>
            <h2 className="font-editorial text-4xl lg:text-5xl text-[#171614]">
              {t('section.collections')}
            </h2>
          </div>
          <p className="text-sm text-[#68635B] max-w-md">
            {t('section.collectionsSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {categories.map((cat, idx) => (
            <motion.button
              key={cat.slug}
              type="button"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.55, delay: idx * 0.06 }}
              onClick={() => navigate('shop', { category: cat.slug })}
              className="group relative aspect-[4/5] overflow-hidden bg-[#F2EFEA] text-left cursor-pointer"
            >
              <img
                src={cat.image}
                alt={cat.name}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                <div className="text-[11px] tracking-[0.18em] uppercase text-[#E5D5B7] mb-1">
                  {cat.subtitle}
                </div>
                <div className="flex items-end justify-between gap-3">
                  <h3 className="font-editorial text-3xl font-medium">{cat.name}</h3>
                  <span className="text-xs tracking-[0.12em] uppercase inline-flex items-center gap-1 opacity-85 group-hover:translate-x-1 transition-transform">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* 4. NEW ARRIVALS PRODUCT GRID */}
      <section className="bg-white border-y border-[#E6E1D8] py-20 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
          <div className="flex items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-2">
                Just Released
              </p>
              <h2 className="font-editorial text-4xl lg:text-5xl text-[#171614]">
                {t('section.newArrivals')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'new-arrivals' })}
              className="text-xs font-semibold tracking-[0.16em] uppercase text-[#171614] hover:text-[#8C7248] inline-flex items-center gap-2 border-b border-current pb-1 transition-colors cursor-pointer"
            >
              <span>{t('section.viewAll')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {newArrivals.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: idx * 0.07 }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BEST SELLERS PRODUCT GRID */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-20 lg:py-24">
        <div className="flex items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-2">
              Client & Buyer Favorites
            </p>
            <h2 className="font-editorial text-4xl lg:text-5xl text-[#171614]">
              {t('section.bestSellers')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'best-sellers' })}
            className="text-xs font-semibold tracking-[0.16em] uppercase text-[#171614] hover:text-[#8C7248] inline-flex items-center gap-2 border-b border-current pb-1 transition-colors cursor-pointer"
          >
            <span>{t('section.viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {bestSellers.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: idx * 0.07 }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </div>
      </section>

      {/* 6. BRAND STORY EDITORIAL SPLIT */}
      <section className="bg-[#F2EFEA] border-t border-[#E6E1D8]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="relative min-h-[420px] lg:min-h-[620px]">
            <img
              src={STORY_IMG}
              alt="Maison Al-Noor Hand Embroidery Craftsmanship"
              referrerPolicy="no-referrer"
              loading="lazy"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="px-6 py-16 sm:px-12 lg:px-20 flex flex-col justify-center">
            <p className="text-xs tracking-[0.2em] uppercase text-[#8C7248] mb-3">
              {t('section.storyEyebrow')}
            </p>
            <h2 className="font-editorial text-4xl lg:text-5xl text-[#171614] leading-[1.1]">
              {t('section.storyTitle')}
            </h2>
            <p className="mt-6 text-sm sm:text-base text-[#4D4942] leading-relaxed">
              {t('section.storyBody')}
            </p>

            <div className="mt-10 grid grid-cols-3 gap-6 pt-8 border-t border-[#DCD5C9]">
              <div>
                <div className="font-editorial text-3xl text-[#171614] tabular-nums">24+</div>
                <div className="text-xs text-[#68635B] mt-1">Countries Dispatched</div>
              </div>
              <div>
                <div className="font-editorial text-3xl text-[#171614] tabular-nums">18 hrs</div>
                <div className="text-xs text-[#68635B] mt-1">Hand-Beaded Couture</div>
              </div>
              <div>
                <div className="font-editorial text-3xl text-[#171614] tabular-nums">B2B</div>
                <div className="text-xs text-[#68635B] mt-1">Custom MOQ Runs</div>
              </div>
            </div>

            <div className="mt-9">
              <button
                type="button"
                onClick={() => navigate('about')}
                className="bg-[#171614] text-white hover:bg-[#2E2C28] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
              >
                Read Our Heritage
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. NEWSLETTER SECTION */}
      <section className="bg-[#FAF9F6] py-20 lg:py-24 px-6 border-t border-[#E6E1D8]">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-xs tracking-[0.2em] uppercase text-[#8C7248] mb-2">
            Maison Dispatches
          </p>
          <h2 className="font-editorial text-4xl lg:text-5xl text-[#171614]">
            {t('newsletter.title')}
          </h2>
          <p className="mt-4 text-sm text-[#68635B] leading-relaxed">
            {t('newsletter.subtitle')}
          </p>
          <form
            onSubmit={handleNewsletter}
            className="mt-8 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder={t('newsletter.placeholder')}
              className="flex-1 bg-white border border-[#DCD5C9] px-4 py-3.5 text-sm text-[#171614] focus:outline-none focus:border-[#8C7248]"
            />
            <button
              type="submit"
              className="bg-[#171614] text-white hover:bg-[#2E2C28] px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('newsletter.cta')}
            </button>
          </form>
          {newsletterMsg && (
            <p className="mt-3 text-xs text-[#8C7248] font-medium">{newsletterMsg}</p>
          )}
        </div>
      </section>
    </div>
  );
};
