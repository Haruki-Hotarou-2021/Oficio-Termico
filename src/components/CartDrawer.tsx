import { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatBRL,
  formatWhatsAppMessage,
  type CartItem,
} from '../types/store';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  storeName: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  storeName,
  whatsappNumber,
  whatsappGreeting,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'Entrega / Correios' | 'Retirar na Loja'>(
    'Entrega / Correios'
  );
  const [customerNotes, setCustomerNotes] = useState('');
  const [quoteStatus, setQuoteStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const totalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    [items]
  );

  const formattedMessage = useMemo(
    () =>
      formatWhatsAppMessage({
        storeName,
        whatsappGreeting,
        customerName,
        customerPhone,
        deliveryMethod,
        customerNotes,
        items,
        totalCents,
      }),
    [
      storeName,
      whatsappGreeting,
      customerName,
      customerPhone,
      deliveryMethod,
      customerNotes,
      items,
      totalCents,
    ]
  );

  const whatsappHref = useMemo(
    () => buildWhatsAppUrl(whatsappNumber, formattedMessage),
    [whatsappNumber, formattedMessage]
  );

  if (!open) return null;

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleTrackQuote = () => {
    setQuoteStatus('Pedido formatado e aberto no WhatsApp da loja.');
    if (items.length === 0) return;
    fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        customerName: customerName.trim() || 'Cliente da Live',
        customerPhone: customerPhone.trim() || undefined,
        deliveryMethod,
        customerNotes: customerNotes.trim() || undefined,
        totalCents,
        items: items.map((item) => ({
          productId: item.productId,
          title: item.title,
          variant: item.variant,
          customization: item.customization,
          customText: item.customText,
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
        })),
      }),
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FAF9F6] h-[100dvh] flex flex-col border-l border-[#E6E2DA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-white border-b border-[#E6E2DA] flex items-center justify-between gap-4">
          <div>
            <h2 id="cart-drawer-title" className="font-display text-xl font-semibold text-[#141413]">
              Seu Orçamento
            </h2>
            <p className="text-xs text-[#5C5953]">
              A finalização da compra é feita diretamente pelo nosso WhatsApp
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar carrinho"
            className="w-10 h-10 rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] hover:bg-[#F2F0EC] flex items-center justify-center text-[#141413] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-semibold text-[#141413]">
                Seu orçamento está vazio
              </p>
              <p className="text-sm text-[#5C5953] max-w-xs mx-auto">
                Escolha um copo, garrafa ou kit no catálogo, selecione a gravação e adicione aqui para enviar no WhatsApp.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="bg-white border border-[#E6E2DA] rounded-xl p-3.5 flex gap-3.5"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover bg-[#F2F0EC] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#141413] truncate">
                          {item.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`Remover ${item.title}`}
                          className="text-[#8E897F] hover:text-[#9B2C2C] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-[#5C5953] mt-0.5">
                        {item.variant} · {item.customization}
                      </p>
                      {item.customText && (
                        <p className="text-xs text-[#141413] mt-1 bg-[#FAF9F6] px-2.5 py-1.5 rounded border border-[#E6E2DA]">
                          Gravação: &ldquo;{item.customText}&rdquo;
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 mt-3">
                        <div className="inline-flex items-center border border-[#E6E2DA] rounded-lg bg-[#FAF9F6]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, -1)}
                            aria-label="Diminuir"
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#E6E2DA]/60 rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono tabular-nums text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            aria-label="Aumentar"
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#E6E2DA]/60 rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-mono tabular-nums text-sm font-semibold text-[#141413]">
                          {formatBRL(item.unitPriceCents * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-2 border-t border-[#E6E2DA]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cart-customer-name"
                      className="block text-xs font-semibold text-[#141413] mb-1.5"
                    >
                      Seu nome
                    </label>
                    <input
                      id="cart-customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nome para o atendimento"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6E2DA] text-sm text-[#141413] placeholder:text-[#8E897F] focus:outline-none focus:border-[#156145]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cart-customer-phone"
                      className="block text-xs font-semibold text-[#141413] mb-1.5"
                    >
                      Seu WhatsApp (opcional)
                    </label>
                    <input
                      id="cart-customer-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6E2DA] text-sm text-[#141413] placeholder:text-[#8E897F] focus:outline-none focus:border-[#156145]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Forma de recebimento
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F0EC] rounded-lg">
                    {(['Entrega / Correios', 'Retirar na Loja'] as const).map((method) => {
                      const active = deliveryMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setDeliveryMethod(method)}
                          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            active
                              ? 'bg-white text-[#141413] shadow-xs'
                              : 'text-[#5C5953] hover:text-[#141413]'
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cart-customer-notes"
                    className="block text-xs font-semibold text-[#141413] mb-1.5"
                  >
                    CEP para frete ou observações (opcional)
                  </label>
                  <input
                    id="cart-customer-notes"
                    type="text"
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Ex.: CEP 01310-100 · Vou enviar a imagem do escudo"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6E2DA] text-sm text-[#141413] placeholder:text-[#8E897F] focus:outline-none focus:border-[#156145]"
                  />
                </div>
              </div>

              <div className="bg-white border border-[#E6E2DA] rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#5C5953]">
                    Prévia da mensagem para o WhatsApp
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#156145] hover:text-[#1B7A56] cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-xs text-[#141413] whitespace-pre-wrap font-sans leading-relaxed max-h-40 overflow-y-auto">
                  {formattedMessage}
                </pre>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 sm:p-5 bg-white border-t border-[#E6E2DA] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#5C5953]">Total estimado</span>
              <span className="font-mono tabular-nums text-xl font-bold text-[#141413]">
                {formatBRL(totalCents)}
              </span>
            </div>

            {quoteStatus && (
              <p className="text-xs font-medium text-[#156145]">{quoteStatus}</p>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={onClearCart}
                className="px-4 py-3 rounded-lg border border-[#E6E2DA] text-xs font-semibold text-[#5C5953] hover:text-[#141413] hover:bg-[#FAF9F6] cursor-pointer text-center"
              >
                Limpar
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleTrackQuote}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Finalizar Pedido no WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
