import React, { useState } from 'react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { formatPrice, navigate, wishlistIds, toggleWishlist, setQuickViewProduct, t } = useStore();
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [hovered, setHovered] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const activeColor = product.colors[selectedColorIdx] || product.colors[0];
  const primaryImg = activeColor?.image || product.images[0];
  const secondaryImg = product.images[1] || product.images[0];

  return (
    <article
      className="group flex flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Editorial 3:4 Image Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EFEA] mb-4">
        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="block w-full h-full text-left cursor-pointer focus:outline-none"
          aria-label={`View ${product.name}`}
        >
          <img
            src={primaryImg}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className={`w-full h-full object-cover object-top transition-all duration-700 ease-out ${
              hovered && secondaryImg !== primaryImg
                ? 'opacity-0 scale-105'
                : 'opacity-100 group-hover:scale-105'
            }`}
          />
          {secondaryImg !== primaryImg && (
            <img
              src={secondaryImg}
              alt={`${product.name} alternate view`}
              referrerPolicy="no-referrer"
              loading="lazy"
              className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-700 ease-out ${
                hovered ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
              }`}
            />
          )}
        </button>

        {/* Wishlist Action */}
        <button
          type="button"
          onClick={() => void toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-white/90 hover:bg-white transition-all cursor-pointer ${
            isWishlisted ? 'text-[#8C7248]' : 'text-[#171614]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Subtle Hover Action Strip */}
        <div
          className={`absolute inset-x-3 bottom-3 flex items-center gap-2 transition-all duration-300 ${
            hovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 bg-white/95 hover:bg-white text-[#171614] py-2.5 px-3 text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t('product.quickView')}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('product', { productId: product.id })}
            className="flex-1 bg-[#171614] hover:bg-[#2C2A26] text-white py-2.5 px-3 text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t('product.customize')}</span>
          </button>
        </div>
      </div>

      {/* Unboxed Clean Luxury Metadata (Zero-Pill Discipline) */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#68635B] mb-1">
        <span className="truncate">{product.categoryName}</span>
        <span className="font-sku shrink-0" translate="no">
          {product.sku} · {t('product.minOrder')} {product.moq}
        </span>
      </div>

      <button
        type="button"
        onClick={() => navigate('product', { productId: product.id })}
        className="text-left font-editorial text-lg font-medium text-[#171614] hover:text-[#8C7248] transition-colors leading-snug line-clamp-1 cursor-pointer"
      >
        {product.name}
      </button>

      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#171614] tabular-nums">
          {formatPrice(product.basePriceUsd)}
        </span>

        {/* Visual Color Swatches */}
        <div className="flex items-center gap-1.5" aria-label="Available colors">
          {product.colors.map((color, idx) => (
            <button
              key={color.id}
              type="button"
              onClick={() => setSelectedColorIdx(idx)}
              title={color.label}
              aria-label={`Preview ${color.label}`}
              className={`w-3.5 h-3.5 rounded-full border transition-transform cursor-pointer ${
                idx === selectedColorIdx
                  ? 'border-[#171614] scale-110 ring-1 ring-offset-1 ring-[#171614]'
                  : 'border-black/20 hover:scale-110'
              }`}
              style={{ backgroundColor: color.hex || '#171614' }}
            />
          ))}
        </div>
      </div>
    </article>
  );
};
