import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ProductCard } from '../components/ProductCard.tsx';

const COLOR_SWATCH_FILTERS = [
  { id: 'obsidian', label: 'Obsidian Black', hex: '#141413' },
  { id: 'champagne', label: 'Champagne Ivory', hex: '#EAE0CE' },
  { id: 'emerald-olive', label: 'Olive Emerald', hex: '#38462E' },
  { id: 'warm-sand', label: 'Warm Sand', hex: '#BFA98E' },
  { id: 'espresso', label: 'Dark Espresso', hex: '#3B2B24' },
  { id: 'sandstone', label: 'Sandstone', hex: '#C7B49B' },
  { id: 'midnight-ink', label: 'Midnight Ink', hex: '#1B2332' },
];

const SIZE_FILTERS = ['S', 'M', 'L', 'XL', 'XXL'];
const FABRIC_FILTERS = [
  { id: 'korean-nida', label: 'Korean Nida' },
  { id: 'japanese-crepe', label: 'Japanese Matte Crepe' },
  { id: 'mulberry-silk', label: 'Pure Mulberry Silk' },
  { id: 'silk-organza', label: 'Silk Organza Blend' },
];
const STYLE_FILTERS = [
  { id: 'classic-open', label: 'Classic Open Front' },
  { id: 'bisht-drape', label: 'Architectural Bisht Drape' },
  { id: 'belted-tailored', label: 'Belted Couture' },
  { id: 'cape-overlay', label: 'Pleated Cape Overlay' },
];
const DESIGN_FILTERS = [
  { id: 'minimal-hem', label: 'Minimalist Finish' },
  { id: 'champagne-trim', label: 'Champagne Thread Trim' },
  { id: 'pearl-cuff', label: 'Freshwater Pearl Cuffs' },
  { id: 'zari-couture', label: 'Zari Embroidery' },
];

export const ShopPage: React.FC = () => {
  const { categories, activeCategory, searchQuery, navigate, setSearchQuery } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedFabric, setSelectedFabric] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');
  const [selectedDesign, setSelectedDesign] = useState('');
  const [availability, setAvailability] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(400);
  const [sort, setSort] = useState('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const currentCat = categories.find((c) => c.slug === activeCategory);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, searchQuery, selectedColor, selectedSize, selectedFabric, selectedStyle, selectedDesign, availability, maxPrice, sort]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (activeCategory && activeCategory !== 'all') params.set('category', activeCategory);
        if (searchQuery.trim()) params.set('search', searchQuery.trim());
        if (selectedColor) params.set('color', selectedColor);
        if (selectedSize) params.set('size', selectedSize);
        if (selectedFabric) params.set('fabric', selectedFabric);
        if (selectedStyle) params.set('style', selectedStyle);
        if (selectedDesign) params.set('design', selectedDesign);
        if (availability) params.set('availability', availability);
        if (maxPrice < 400) params.set('maxPrice', String(maxPrice));
        params.set('sort', sort);
        params.set('page', String(page));
        params.set('limit', '9');

        const res = await apiRequest<{
          items: Product[];
          total: number;
          totalPages: number;
        }>(`/api/products?${params.toString()}`);

        if (!cancelled) {
          setProducts(res.items);
          setTotal(res.total);
          setTotalPages(res.totalPages);
        }
      } catch (err) {
        console.error('Failed to load catalog:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [
    activeCategory,
    searchQuery,
    selectedColor,
    selectedSize,
    selectedFabric,
    selectedStyle,
    selectedDesign,
    availability,
    maxPrice,
    sort,
    page,
  ]);

  const clearFilters = () => {
    setSelectedColor('');
    setSelectedSize('');
    setSelectedFabric('');
    setSelectedStyle('');
    setSelectedDesign('');
    setAvailability('');
    setMaxPrice(400);
    setSearchQuery('');
    navigate('shop', { category: 'all' });
  };

  const bannerTitle =
    activeCategory === 'all'
      ? 'Complete Atelier Collection'
      : activeCategory === 'best-sellers'
        ? 'Best Sellers'
        : currentCat?.name || 'Collection';

  const bannerDescription =
    currentCat?.description ||
    'Explore handcrafted modest couture available in customized fabrics, embroidered trims, and wholesale size allocations.';

  const bannerImg =
    currentCat?.image || '/src/assets/images/editorial_banner_silk_1797700132822.jpg';

  const filterPanel = (
    <div className="space-y-7 text-sm">
      {/* Category */}
      <div>
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Category
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all' })}
            className={`block w-full text-left py-1 text-xs transition-colors cursor-pointer ${
              activeCategory === 'all' ? 'text-[#8C7248] font-semibold' : 'text-[#4D4942] hover:text-[#171614]'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => navigate('shop', { category: cat.slug })}
              className={`block w-full text-left py-1 text-xs transition-colors cursor-pointer ${
                activeCategory === cat.slug ? 'text-[#8C7248] font-semibold' : 'text-[#4D4942] hover:text-[#171614]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Color Swatches */}
      <div className="pt-5 border-t border-[#E6E1D8]">
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Color Palette
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_SWATCH_FILTERS.map((swatch) => {
            const active = selectedColor === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setSelectedColor(active ? '' : swatch.id)}
                className={`flex items-center gap-2 px-2 py-1.5 text-left text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#171614] bg-[#F2EFEA] font-medium'
                    : 'border-transparent hover:border-[#E6E1D8]'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span className="truncate">{swatch.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Size Filter */}
      <div className="pt-5 border-t border-[#E6E1D8]">
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Size
        </h3>
        <div className="flex flex-wrap gap-2">
          {SIZE_FILTERS.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
              className={`w-10 h-9 text-xs border transition-colors cursor-pointer ${
                selectedSize === sz
                  ? 'bg-[#171614] text-white border-[#171614]'
                  : 'bg-white border-[#E6E1D8] text-[#171614] hover:border-[#171614]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Max Base Price */}
      <div className="pt-5 border-t border-[#E6E1D8]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614]">
            Base Price (USD)
          </h3>
          <span className="text-xs font-sku text-[#68635B]">Up to ${maxPrice}</span>
        </div>
        <input
          type="range"
          min={100}
          max={400}
          step={10}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#8C7248]"
        />
      </div>

      {/* Fabric */}
      <div className="pt-5 border-t border-[#E6E1D8]">
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Fabric
        </h3>
        <div className="space-y-1.5">
          {FABRIC_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFabric(selectedFabric === f.id ? '' : f.id)}
              className={`block w-full text-left py-1 text-xs cursor-pointer ${
                selectedFabric === f.id ? 'text-[#8C7248] font-semibold' : 'text-[#4D4942] hover:text-[#171614]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Style & Design */}
      <div className="pt-5 border-t border-[#E6E1D8]">
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Silhouette Style
        </h3>
        <div className="space-y-1.5">
          {STYLE_FILTERS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedStyle(selectedStyle === s.id ? '' : s.id)}
              className={`block w-full text-left py-1 text-xs cursor-pointer ${
                selectedStyle === s.id ? 'text-[#8C7248] font-semibold' : 'text-[#4D4942] hover:text-[#171614]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E6E1D8]">
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Atelier Design
        </h3>
        <div className="space-y-1.5">
          {DESIGN_FILTERS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDesign(selectedDesign === d.id ? '' : d.id)}
              className={`block w-full text-left py-1 text-xs cursor-pointer ${
                selectedDesign === d.id ? 'text-[#8C7248] font-semibold' : 'text-[#4D4942] hover:text-[#171614]'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-5 border-t border-[#E6E1D8]">
        <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] mb-3">
          Availability
        </h3>
        <div className="space-y-1.5">
          {[
            { id: '', label: 'All Pieces' },
            { id: 'in_stock', label: 'Ready Stock Available' },
            { id: 'low_moq', label: 'Low MOQ (≤ 5 Pieces)' },
          ].map((opt) => (
            <button
              key={opt.id || 'all'}
              type="button"
              onClick={() => setAvailability(opt.id)}
              className={`block w-full text-left py-1 text-xs cursor-pointer ${
                availability === opt.id ? 'text-[#8C7248] font-semibold' : 'text-[#4D4942] hover:text-[#171614]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full py-2.5 border border-[#171614] text-xs uppercase tracking-[0.14em] hover:bg-[#171614] hover:text-white transition-colors cursor-pointer"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="pt-[104px] pb-24">
      {/* Category Banner */}
      <section className="relative h-64 sm:h-80 overflow-hidden bg-[#171614]">
        <img
          src={bannerImg}
          alt={bannerTitle}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        <div className="absolute inset-0 max-w-[1440px] mx-auto px-6 lg:px-12 flex flex-col justify-end pb-10 text-white">
          <div className="text-xs tracking-[0.18em] uppercase text-[#E5D5B7] mb-2">
            Maison Al-Noor · {total} Pieces
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium">{bannerTitle}</h1>
          <p className="mt-2 text-sm text-white/80 max-w-2xl">{bannerDescription}</p>
        </div>
      </section>

      {/* Main Catalog Area */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-10">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E6E1D8] mb-8">
          <div className="flex items-center gap-4 text-xs text-[#68635B]">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 border border-[#E6E1D8] bg-white text-[#171614] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
            <span className="tabular-nums">
              Showing {products.length} of {total} designs
            </span>
            {searchQuery && (
              <span className="text-[#171614]">
                · Search: “{searchQuery}”
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="catalog-sort" className="text-xs text-[#68635B]">
              Sort by
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-white border border-[#E6E1D8] px-3 py-2 text-xs text-[#171614] focus:outline-none focus:border-[#8C7248]"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="moq_asc">Lowest Minimum Order</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-3 animate-pulse">
                    <div className="aspect-[3/4] bg-[#EAE5DC]" />
                    <div className="h-3 w-1/2 bg-[#EAE5DC]" />
                    <div className="h-5 w-3/4 bg-[#EAE5DC]" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="py-20 text-center border border-[#E6E1D8] bg-white px-6">
                <h3 className="font-editorial text-3xl text-[#171614]">No Matching Designs</h3>
                <p className="mt-2 text-sm text-[#68635B]">
                  Adjust your color, fabric, or price selections to view our full atelier catalog.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 bg-[#171614] text-white px-6 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-14 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-4 py-2 text-xs border border-[#E6E1D8] disabled:opacity-40 hover:border-[#171614] cursor-pointer"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPage(i + 1)}
                        className={`w-9 h-9 text-xs tabular-nums border cursor-pointer ${
                          page === i + 1
                            ? 'bg-[#171614] text-white border-[#171614]'
                            : 'bg-white border-[#E6E1D8] hover:border-[#171614]'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-4 py-2 text-xs border border-[#E6E1D8] disabled:opacity-40 hover:border-[#171614] cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative w-[84vw] max-w-sm bg-[#FAF9F6] h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E1D8] mb-6">
              <span className="font-editorial text-2xl">Refine Collection</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
