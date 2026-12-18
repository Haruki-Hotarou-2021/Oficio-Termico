import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface QuoteItemRecord {
  productId: number;
  title: string;
  variant: string;
  customization: string;
  customText: string;
  quantity: number;
  unitPriceCents: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('viewer'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  capacity: text('capacity').notNull(),
  priceCents: integer('price_cents').notNull(),
  imageUrl: text('image_url').notNull(),
  variants: jsonb('variants').$type<string[]>().notNull(),
  customizationOptions: jsonb('customization_options').$type<string[]>().notNull(),
  stock: integer('stock').notNull().default(20),
  isVisible: boolean('is_visible').notNull().default(true),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  storeName: text('store_name').notNull().default('Ofício Térmico'),
  whatsappNumber: text('whatsapp_number').notNull().default('5511999999999'),
  whatsappGreeting: text('whatsapp_greeting')
    .notNull()
    .default('Gostaria de finalizar o orçamento do catálogo:'),
  liveBannerText: text('live_banner_text')
    .notNull()
    .default('Catálogo ao vivo com gravação a laser personalizada · Envio para todo o Brasil'),
  liveActive: boolean('live_active').notNull().default(true),
  heroKicker: text('hero_kicker')
    .notNull()
    .default('Vitrine ao Vivo · Aço Inox 304 & Laser de Fibra'),
  heroTitle: text('hero_title')
    .notNull()
    .default('Térmicos gravados a laser sob medida na nossa bancada'),
  heroSubtitle: text('hero_subtitle')
    .notNull()
    .default(
      'Escolha seu copo, garrafa ou kit durante a live, selecione a personalização com nome, escudo ou arte 360° e envie seu orçamento pronto diretamente para o nosso WhatsApp.'
    ),
  heroImageUrl: text('hero_image_url')
    .notNull()
    .default('/src/assets/images/hero_thermal_collection_1794542955367.jpg'),
  footerText: text('footer_text')
    .notNull()
    .default('Catálogo online para atendimento rápido via WhatsApp · Gravação a laser em aço inox 304'),
  adminEmails: jsonb('admin_emails')
    .$type<string[]>()
    .notNull()
    .default(['luizfurtado2020@gmail.com']),
  adminUsername: text('admin_username').notNull().default('admin'),
  adminPasswordHash: text('admin_password_hash').notNull().default(''),
  adminWhatsappNumber: text('admin_whatsapp_number').notNull().default(''),
  adminSessionSecret: text('admin_session_secret').notNull().default(''),
  adminTokenVersion: integer('admin_token_version').notNull().default(1),
  adminOtpHash: text('admin_otp_hash'),
  adminOtpExpiresAt: timestamp('admin_otp_expires_at'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const quoteLogs = pgTable('quote_logs', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  deliveryMethod: text('delivery_method').notNull().default('Entrega / Correios'),
  customerNotes: text('customer_notes'),
  items: jsonb('items').$type<QuoteItemRecord[]>().notNull(),
  totalCents: integer('total_cents').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
