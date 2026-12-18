export interface Product {
  id: number;
  slug: string;
  title: string;
  category: string;
  description: string;
  capacity: string;
  priceCents: number;
  imageUrl: string;
  variants: string[];
  customizationOptions: string[];
  stock: number;
  isVisible: boolean;
  featured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  id: number;
  storeName: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  liveBannerText: string;
  liveActive: boolean;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  footerText: string;
  adminUsername?: string;
  adminWhatsappNumber?: string;
  isDefaultPassword?: boolean;
}

export interface CartItem {
  key: string;
  productId: number;
  title: string;
  imageUrl: string;
  variant: string;
  customization: string;
  customText: string;
  quantity: number;
  basePriceCents: number;
  surchargeCents: number;
  unitPriceCents: number;
}

export interface QuoteLog {
  id: number;
  customerName: string;
  customerPhone: string | null;
  deliveryMethod: string;
  customerNotes: string | null;
  items: Array<{
    productId: number;
    title: string;
    variant: string;
    customization: string;
    customText: string;
    quantity: number;
    unitPriceCents: number;
  }>;
  totalCents: number;
  createdAt: string;
}

export const CATEGORY_LABELS: Record<string, string> = {
  todos: 'Todos',
  copos: 'Copos Térmicos',
  garrafas: 'Garrafas',
  canecas: 'Canecas & Kits',
};

export function getCustomizationSurchargeCents(option: string): number {
  const normalized = option.toLowerCase();
  if (normalized.includes('360')) return 2500;
  if (normalized.includes('foto') || normalized.includes('retrato')) return 1500;
  return 0;
}

export function formatBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function formatWhatsAppMessage(params: {
  storeName: string;
  whatsappGreeting?: string;
  customerName: string;
  customerPhone?: string;
  deliveryMethod?: string;
  customerNotes: string;
  items: CartItem[];
  totalCents: number;
}): string {
  const lines: string[] = [];
  lines.push(`Olá, equipe *${params.storeName}*!`);
  lines.push(
    params.whatsappGreeting?.trim() || 'Gostaria de finalizar o orçamento do catálogo:'
  );
  lines.push('');

  if (params.customerName.trim()) {
    lines.push(`*Cliente:* ${params.customerName.trim()}`);
  }
  if (params.customerPhone?.trim()) {
    lines.push(`*WhatsApp de contato:* ${params.customerPhone.trim()}`);
  }
  if (params.deliveryMethod?.trim()) {
    lines.push(`*Recebimento:* ${params.deliveryMethod.trim()}`);
  }
  if (
    params.customerName.trim() ||
    params.customerPhone?.trim() ||
    params.deliveryMethod?.trim()
  ) {
    lines.push('');
  }

  params.items.forEach((item, index) => {
    const subtotal = item.unitPriceCents * item.quantity;
    lines.push(`*${index + 1}. ${item.quantity}x ${item.title}*`);
    lines.push(`   • Cor/Acabamento: ${item.variant}`);
    lines.push(`   • Gravação: ${item.customization}`);
    if (item.customText.trim()) {
      lines.push(`   • Detalhe/Texto: "${item.customText.trim()}"`);
    }
    lines.push(`   • Subtotal: ${formatBRL(subtotal)}`);
    lines.push('');
  });

  lines.push(`*Valor total estimado:* ${formatBRL(params.totalCents)}`);

  if (params.customerNotes.trim()) {
    lines.push(`*Observações / CEP:* ${params.customerNotes.trim()}`);
  }

  lines.push('');
  lines.push('Aguardo confirmação de prazo e pagamento para fecharmos o pedido.');

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const cleanPhone = whatsappNumber.replace(/\D/g, '') || '5511999999999';
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
