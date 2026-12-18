import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { products, quoteLogs, storeSettings, type QuoteItemRecord } from './schema.ts';
import { generateSecret, hashPassword, verifyPassword } from '../lib/adminAuth.ts';

export interface ProductInput {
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
}

export async function getPublicProducts() {
  try {
    return await db
      .select()
      .from(products)
      .where(eq(products.isVisible, true))
      .orderBy(desc(products.featured), asc(products.id));
  } catch (error) {
    console.error('Database query failed in getPublicProducts:', error);
    throw new Error('Não foi possível carregar o catálogo de produtos.', { cause: error });
  }
}

export async function getAllProductsAdmin() {
  try {
    return await db.select().from(products).orderBy(desc(products.id));
  } catch (error) {
    console.error('Database query failed in getAllProductsAdmin:', error);
    throw new Error('Não foi possível carregar os produtos do painel.', { cause: error });
  }
}

export async function createProduct(input: ProductInput) {
  try {
    const inserted = await db
      .insert(products)
      .values({
        ...input,
        updatedAt: new Date(),
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createProduct:', error);
    throw new Error('Não foi possível cadastrar o produto.', { cause: error });
  }
}

export async function updateProduct(id: number, updates: Partial<ProductInput>) {
  try {
    const updated = await db
      .update(products)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database query failed in updateProduct:', error);
    throw new Error('Não foi possível atualizar o produto.', { cause: error });
  }
}

export async function deleteProduct(id: number) {
  try {
    const deleted = await db.delete(products).where(eq(products.id, id)).returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Database query failed in deleteProduct:', error);
    throw new Error('Não foi possível remover o produto.', { cause: error });
  }
}

export async function getStoreSettings() {
  try {
    const rows = await db.select().from(storeSettings).limit(1);
    if (rows[0]) {
      const current = rows[0];
      const patch: Partial<typeof storeSettings.$inferInsert> = {};
      if (!current.adminUsername) {
        patch.adminUsername = 'admin';
      }
      if (!current.adminPasswordHash) {
        patch.adminPasswordHash = hashPassword('admin123');
      }
      if (!current.adminSessionSecret) {
        patch.adminSessionSecret = generateSecret();
      }
      if (Object.keys(patch).length > 0) {
        const updated = await db
          .update(storeSettings)
          .set({ ...patch, updatedAt: new Date() })
          .where(eq(storeSettings.id, current.id))
          .returning();
        return updated[0];
      }
      return current;
    }

    const created = await db
      .insert(storeSettings)
      .values({
        storeName: 'Ofício Térmico',
        whatsappNumber: '5511999999999',
        whatsappGreeting: 'Gostaria de finalizar o orçamento do catálogo:',
        liveBannerText:
          'Live Drop ativo: gravação a laser no mesmo dia · Envio para todo o Brasil',
        liveActive: true,
        heroKicker: 'Vitrine ao Vivo · Aço Inox 304 & Laser de Fibra',
        heroTitle: 'Térmicos gravados a laser sob medida na nossa bancada',
        heroSubtitle:
          'Escolha seu copo, garrafa ou kit durante a live, selecione a personalização com nome, escudo ou arte 360° e envie seu orçamento pronto diretamente para o nosso WhatsApp.',
        heroImageUrl: '/src/assets/images/hero_thermal_collection_1794542955367.jpg',
        footerText:
          'Catálogo online para atendimento rápido via WhatsApp · Gravação a laser em aço inox 304',
        adminEmails: ['luizfurtado2020@gmail.com'],
        adminUsername: 'admin',
        adminPasswordHash: hashPassword('admin123'),
        adminWhatsappNumber: '',
        adminSessionSecret: generateSecret(),
        adminTokenVersion: 1,
      })
      .returning();
    return created[0];
  } catch (error) {
    console.error('Database query failed in getStoreSettings:', error);
    throw new Error('Não foi possível carregar as configurações da loja.', { cause: error });
  }
}

export async function getPublicStoreSettings() {
  const full = await getStoreSettings();
  const {
    adminEmails: _emails,
    adminUsername: _username,
    adminPasswordHash: _pwHash,
    adminWhatsappNumber: _adminWa,
    adminSessionSecret: _secret,
    adminTokenVersion: _tokenVer,
    adminOtpHash: _otpHash,
    adminOtpExpiresAt: _otpExp,
    ...publicSettings
  } = full;
  return publicSettings;
}

export async function getSafeAdminSettings() {
  const full = await getStoreSettings();
  const isDefaultPassword = verifyPassword('admin123', full.adminPasswordHash);
  const {
    adminPasswordHash: _pwHash,
    adminSessionSecret: _secret,
    adminOtpHash: _otpHash,
    adminOtpExpiresAt: _otpExp,
    ...safeSettings
  } = full;
  return {
    ...safeSettings,
    isDefaultPassword,
  };
}

export async function updateStoreSettings(updates: {
  storeName?: string;
  whatsappNumber?: string;
  whatsappGreeting?: string;
  liveBannerText?: string;
  liveActive?: boolean;
  heroKicker?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImageUrl?: string;
  footerText?: string;
  adminEmails?: string[];
  adminWhatsappNumber?: string;
}) {
  try {
    const current = await getStoreSettings();
    const updated = await db
      .update(storeSettings)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(storeSettings.id, current.id))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Database query failed in updateStoreSettings:', error);
    throw new Error('Não foi possível atualizar as configurações da loja.', { cause: error });
  }
}

export async function saveAdminOtp(params: {
  otpHash: string;
  expiresAt: Date;
  adminWhatsappNumber?: string;
}) {
  try {
    const current = await getStoreSettings();
    const setValues: Partial<typeof storeSettings.$inferInsert> = {
      adminOtpHash: params.otpHash,
      adminOtpExpiresAt: params.expiresAt,
      updatedAt: new Date(),
    };
    if (params.adminWhatsappNumber !== undefined) {
      setValues.adminWhatsappNumber = params.adminWhatsappNumber;
    }
    const updated = await db
      .update(storeSettings)
      .set(setValues)
      .where(eq(storeSettings.id, current.id))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Database query failed in saveAdminOtp:', error);
    throw new Error('Não foi possível gerar o código de verificação.', { cause: error });
  }
}

export async function updateAdminCredentials(params: {
  username: string;
  passwordHash: string;
  adminWhatsappNumber?: string;
}) {
  try {
    const current = await getStoreSettings();
    const nextVersion = (current.adminTokenVersion || 1) + 1;
    const setValues: Partial<typeof storeSettings.$inferInsert> = {
      adminUsername: params.username,
      adminPasswordHash: params.passwordHash,
      adminTokenVersion: nextVersion,
      adminOtpHash: null,
      adminOtpExpiresAt: null,
      updatedAt: new Date(),
    };
    if (params.adminWhatsappNumber !== undefined) {
      setValues.adminWhatsappNumber = params.adminWhatsappNumber;
    }
    const updated = await db
      .update(storeSettings)
      .set(setValues)
      .where(eq(storeSettings.id, current.id))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Database query failed in updateAdminCredentials:', error);
    throw new Error('Não foi possível atualizar o login e a senha.', { cause: error });
  }
}

export async function createQuoteLog(input: {
  customerName: string;
  customerPhone?: string;
  deliveryMethod?: string;
  customerNotes?: string;
  items: QuoteItemRecord[];
  totalCents: number;
}) {
  try {
    const inserted = await db
      .insert(quoteLogs)
      .values({
        customerName: input.customerName,
        customerPhone: input.customerPhone ?? null,
        deliveryMethod: input.deliveryMethod ?? 'Entrega / Correios',
        customerNotes: input.customerNotes ?? null,
        items: input.items,
        totalCents: input.totalCents,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createQuoteLog:', error);
    throw new Error('Não foi possível registrar o pedido de orçamento.', { cause: error });
  }
}

export async function getRecentQuoteLogs() {
  try {
    return await db.select().from(quoteLogs).orderBy(desc(quoteLogs.createdAt)).limit(25);
  } catch (error) {
    console.error('Database query failed in getRecentQuoteLogs:', error);
    throw new Error('Não foi possível carregar os orçamentos recentes.', { cause: error });
  }
}
