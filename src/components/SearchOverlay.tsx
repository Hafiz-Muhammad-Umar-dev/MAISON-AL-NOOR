import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';

export const SearchOverlay: React.FC = () => {
  const { searchOpen, setSearchOpen, formatPrice, navigate } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);

  useEffect(() => {
    if (!searchOpen) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiRequest<{ items: Product[] }>(
          `/api/products?search=${encodeURIComponent(query)}&limit=6`,
        );
        if (!cancelled) setResults(res.items);
      } catch {
        // ignore
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
      <div className="bg-[#FAF9F6] max-w-3xl w-full border border-[#E6E1D8] shadow-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3 pb-4 border-b border-[#DCD5C9]">
          <Search className="w-5 h-5 text-[#8C7248]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearchOpen(false);
                navigate('shop', { category: 'all', search: query });
              }
            }}
            placeholder="Search by design name, SKU (e.g. MAN-ABY-001), or category..."
            className="flex-1 bg-transparent text-base text-[#171614] placeholder:text-[#68635B] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-[#68635B] hover:text-[#171614] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[55vh] overflow-y-auto">
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSearchOpen(false);
                navigate('product', { productId: p.id });
              }}
              className="flex items-center gap-3.5 p-2.5 bg-white border border-[#E6E1D8] hover:border-[#8C7248] text-left transition-colors cursor-pointer"
            >
              <img
                src={p.images[0]}
                alt={p.name}
                referrerPolicy="no-referrer"
                className="w-14 h-20 object-cover object-top bg-[#F2EFEA] shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-sku text-[#68635B]" translate="no">
                  {p.sku} · MOQ {p.moq}
                </div>
                <div className="font-editorial text-lg text-[#171614] truncate">{p.name}</div>
                <div className="text-xs font-medium text-[#8C7248] tabular-nums mt-0.5">
                  {formatPrice(p.basePriceUsd)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
