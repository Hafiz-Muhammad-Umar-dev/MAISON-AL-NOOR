import React, { useMemo, useRef, useState, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { CountryInfo } from '../types.ts';

interface CountrySelectorProps {
  countries: CountryInfo[];
  value: string;
  onChange: (country: CountryInfo) => void;
  showDialCode?: boolean;
  compact?: boolean;
  dark?: boolean;
  label?: string;
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({
  countries,
  value,
  onChange,
  showDialCode = false,
  compact = false,
  dark = false,
  label,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => countries.find((c) => c.code === value) || countries[0],
    [countries, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q),
    );
  }, [countries, query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (!selected) return null;

  return (
    <div ref={ref} className="relative">
      {label && (
        <label className="block text-xs font-medium text-[#68635B] mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? dark
              ? 'text-xs text-white/90 hover:text-white py-1 px-1.5'
              : 'text-xs text-[#171614] hover:text-[#8C7248] py-1 px-1.5'
            : 'w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6E1D8] text-[#171614] hover:border-[#8C7248]'
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          <span className="text-base leading-none">{selected.flag}</span>
          <span className="truncate">
            {compact ? selected.code : selected.name}
          </span>
          {showDialCode && (
            <span className="text-[#68635B] font-sku text-xs">{selected.dialCode}</span>
          )}
        </span>
        <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-1.5 w-72 bg-white border border-[#E6E1D8] shadow-xl text-[#171614] ${
            compact ? 'right-0' : 'left-0 w-full min-w-[260px]'
          }`}
        >
          <div className="p-2 border-b border-[#E6E1D8] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#68635B] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country or code..."
              className="w-full text-xs bg-transparent focus:outline-none text-[#171614] placeholder:text-[#68635B]"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-xs text-[#68635B] text-center">No matching countries</div>
            ) : (
              filtered.map((country) => (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => {
                    onChange(country);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer ${
                    country.code === selected.code ? 'bg-[#F2EFEA] font-medium' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span className="text-base leading-none">{country.flag}</span>
                    <span className="truncate">{country.name}</span>
                  </span>
                  <span className="font-sku text-[#68635B] shrink-0 ml-2">
                    {country.dialCode}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
