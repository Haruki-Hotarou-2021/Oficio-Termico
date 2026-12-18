import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Minus, Plus, X } from 'lucide-react';
import {
  buildWhatsAppUrl,
  CATEGORY_LABELS,
  formatBRL,
  formatWhatsAppMessage,
  getCustomizationSurchargeCents,
  type CartItem,
  type Product,
} from '../types/store';

interface ProductModalProps {
  product: Product | null;
  storeName: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export function ProductModal({
  product,
  storeName,
  whatsappNumber,
  whatsappGreeting,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedCustomization, setSelectedCustomization] = useState('');
  const [customText, setCustomText] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] ?? 'Padrão');
      setSelectedCustomization(product.customizationOptions[0] ?? 'Sem Gravação');
      setCustomText('');
      setQuantity(1);
    }
  }, [product]);

  const surchargeCents = getCustomizationSurchargeCents(selectedCustomization);
  const unitPriceCents = (product?.priceCents ?? 0) + surchargeCents;
  const totalPriceCents = unitPriceCents * quantity;

  const directWhatsAppHref = useMemo(() => {
    if (!product) return '#';
    const item: CartItem = {
      key: `${product.id}`,
      productId: product.id,
      title: product.title,
      imageUrl: product.imageUrl,
      variant: selectedVariant,
      customization: selectedCustomization,
      customText: customText.trim(),
      quantity,
      basePriceCents: product.priceCents,
      surchargeCents,
      unitPriceCents,
    };
    const msg = formatWhatsAppMessage({
      storeName,
      whatsappGreeting,
      customerName: '',
      customerNotes: '',
      items: [item],
      totalCents: totalPriceCents,
    });
    return buildWhatsAppUrl(whatsappNumber, msg);
  }, [
    product,
    selectedVariant,
    selectedCustomization,
    customText,
    quantity,
    surchargeCents,
    unitPriceCents,
    totalPriceCents,
    storeName,
    whatsappGreeting,
    whatsappNumber,
  ]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const requiresCustomDetail = !selectedCustomization.toLowerCase().includes('sem gravação');

  const buildCartItem = (): CartItem => ({
    key: `${product.id}__${selectedVariant}__${selectedCustomization}__${customText.trim()}`,
    productId: product.id,
    title: product.title,
    imageUrl: product.imageUrl,
    variant: selectedVariant,
    customization: selectedCustomization,
    customText: customText.trim(),
    quantity,
    basePriceCents: product.priceCents,
    surchargeCents,
    unitPriceCents,
  });

  const handleConfirmAdd = () => {
    if (outOfStock) return;
    onAddToCart(buildCartItem());
    onClose();
  };

  const handleDirectWhatsAppClick = () => {
    if (outOfStock) return;
    const item = buildCartItem();
    fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        customerName: 'Pedido Rápido na Vitrine',
        deliveryMethod: 'A combinar via WhatsApp',
        totalCents: totalPriceCents,
        items: [
          {
            productId: item.productId,
            title: item.title,
            variant: item.variant,
            customization: item.customization,
            customText: item.customText,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
          },
        ],
      }),
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141413]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF9F6] w-full max-w-4xl max-h-[94dvh] sm:rounded-2xl rounded-t-2xl border border-[#E6E2DA] overflow-hidden flex flex-col md:grid md:grid-cols-12 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:col-span-5 bg-[#F2F0EC] relative flex items-center justify-center h-48 sm:h-60 md:h-auto md:min-h-[440px] shrink-0">
          <img
            src={product.imageUrl}
            alt={product.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do produto"
            className="md:hidden absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 text-[#141413] flex items-center justify-center border border-[#E6E2DA] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="md:col-span-7 flex flex-col flex-1 min-h-0 overflow-hidden md:max-h-[88dvh]">
          <div className="p-4 sm:p-7 overflow-y-auto flex-1 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#5C5953] mb-1">
                  <span>{CATEGORY_LABELS[product.category] ?? product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.capacity}</span>
                  <span aria-hidden="true">·</span>
                  <span className={outOfStock ? 'text-[#9B2C2C] font-medium' : 'text-[#156145] font-medium'}>
                    {outOfStock ? 'Esgotado na Live' : `${product.stock} em estoque`}
                  </span>
                </div>
                <h2 id="pdp-title" className="font-display text-2xl font-semibold text-[#141413]">
                  {product.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela"
                className="hidden md:flex w-10 h-10 rounded-lg border border-[#E6E2DA] bg-white hover:bg-[#F2F0EC] text-[#141413] items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#5C5953] leading-relaxed">{product.description}</p>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-2">
                Cor / Acabamento
              </label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = variant === selectedVariant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-white text-[#141413] border-[#E6E2DA] hover:border-[#141413]'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="block text-xs font-semibold text-[#141413]">
                  Tipo de gravação a laser
                </label>
                {surchargeCents > 0 && (
                  <span className="font-mono tabular-nums text-xs text-[#A86434] font-medium">
                    + {formatBRL(surchargeCents)} por peça
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.customizationOptions.map((option) => {
                  const active = option === selectedCustomization;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedCustomization(option)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#156145] text-white border-[#156145]'
                          : 'bg-white text-[#141413] border-[#E6E2DA] hover:border-[#156145]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {requiresCustomDetail && (
              <div className="space-y-2">
                <label
                  htmlFor="pdp-custom-text"
                  className="block text-xs font-semibold text-[#141413]"
                >
                  O que devemos gravar? (Nome, escudo, referência ou observação)
                </label>
                <input
                  id="pdp-custom-text"
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Ex.: Lucas Ferreira + Escudo minimalista na frente"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6E2DA] text-sm text-[#141413] placeholder:text-[#8E897F] focus:outline-none focus:border-[#156145]"
                />
              </div>
            )}
          </div>

          <div className="p-4 sm:px-7 sm:py-5 bg-white border-t border-[#E6E2DA] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center border border-[#E6E2DA] rounded-lg bg-[#FAF9F6]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                  className="w-10 h-10 flex items-center justify-center text-[#141413] hover:bg-[#E6E2DA]/50 rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono tabular-nums text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                  }
                  aria-label="Aumentar quantidade"
                  className="w-10 h-10 flex items-center justify-center text-[#141413] hover:bg-[#E6E2DA]/50 rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="text-right">
                <span className="block text-[11px] text-[#5C5953]">Subtotal</span>
                <span className="font-mono tabular-nums text-lg font-bold text-[#141413]">
                  {formatBRL(totalPriceCents)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleConfirmAdd}
                className="px-5 py-3 rounded-lg border border-[#156145] text-[#156145] hover:bg-[#156145]/5 disabled:border-[#CFC9BC] disabled:text-[#8E897F] disabled:cursor-not-allowed text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {outOfStock ? 'Indisponível' : 'Adicionar ao Orçamento'}
              </button>

              {outOfStock ? (
                <button
                  type="button"
                  disabled
                  className="px-5 py-3 rounded-lg bg-[#CFC9BC] text-white text-sm font-semibold cursor-not-allowed whitespace-nowrap"
                >
                  Esgotado na Live
                </button>
              ) : (
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleDirectWhatsAppClick}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Pedir no WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
