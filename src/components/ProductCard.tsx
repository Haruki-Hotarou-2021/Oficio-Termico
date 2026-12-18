import { useState } from 'react';
import { Package } from 'lucide-react';
import { CATEGORY_LABELS, formatBRL, type Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const outOfStock = product.stock <= 0;
  const categoryLabel = CATEGORY_LABELS[product.category] ?? product.category;

  return (
    <article
      onClick={() => onSelect(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Personalizar ${product.title}`}
      className="group bg-white border border-[#E6E2DA] rounded-xl overflow-hidden flex flex-col text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:border-[#CFC9BC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#156145] cursor-pointer"
    >
      <div className="aspect-[4/3] w-full bg-[#F2F0EC] overflow-hidden relative">
        {!imgError && product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
              outOfStock ? 'opacity-65 grayscale-[30%]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F2F0EC] to-[#E6E2DA] text-[#5C5953] p-6 text-center">
            <Package className="w-8 h-8 opacity-60" />
            <span className="text-xs font-medium">{product.title}</span>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#5C5953] mb-1.5">
            <span>{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{product.capacity}</span>
            <span aria-hidden="true">·</span>
            <span className={outOfStock ? 'text-[#9B2C2C] font-medium' : 'text-[#156145] font-medium'}>
              {outOfStock ? 'Esgotado na Live' : `${product.stock} disponíveis`}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-semibold text-[#141413] leading-snug mb-1.5">
            {product.title}
          </h3>

          <p className="text-xs text-[#5C5953] line-clamp-2 leading-relaxed">
            Gravações: {product.customizationOptions.join(' · ')}
          </p>
        </div>

        <div className="pt-3 border-t border-[#F2F0EC] flex items-center justify-between gap-3">
          <div>
            <span className="block text-[11px] text-[#5C5953]">A partir de</span>
            <span className="font-mono tabular-nums text-base sm:text-lg font-semibold text-[#141413]">
              {formatBRL(product.priceCents)}
            </span>
          </div>

          <span
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              outOfStock
                ? 'bg-[#F2F0EC] text-[#5C5953]'
                : 'bg-[#156145] text-white group-hover:bg-[#1B7A56]'
            }`}
          >
            {outOfStock ? 'Ver detalhes' : 'Personalizar'}
          </span>
        </div>
      </div>
    </article>
  );
}
