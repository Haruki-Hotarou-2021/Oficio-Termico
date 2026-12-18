import crypto from 'node:crypto';

export interface AdminTokenPayload {
  username: string;
  version: number;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateSecret(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(code: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(code.trim()).digest('hex');
}

export function verifyOtpCode(code: string, expectedHash: string, secret: string): boolean {
  if (!code || !expectedHash || !secret) return false;
  try {
    const actual = Buffer.from(hashOtpCode(code, secret), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function signAdminToken(payload: AdminTokenPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAdminToken(
  token: string,
  secret: string,
  expectedVersion: number
): AdminTokenPayload | null {
  if (!token || !secret || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  try {
    const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as AdminTokenPayload;

    if (
      !decoded ||
      typeof decoded.username !== 'string' ||
      typeof decoded.version !== 'number' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }

    if (decoded.version !== expectedVersion || decoded.exp <= Date.now()) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return digits;
  const prefix = digits.slice(0, 4);
  const suffix = digits.slice(-4);
  return `+${prefix} •••••-${suffix}`;
}

export function hasWhatsAppCloudApiConfig(): boolean {
  return Boolean(
    process.env.WHATSAPP_CLOUD_API_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
}

export async function sendWhatsAppCodeViaCloudApi(params: {
  toPhone: string;
  code: string;
  storeName: string;
}): Promise<boolean> {
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return false;

  const cleanTo = params.toPhone.replace(/\D/g, '');
  if (cleanTo.length < 10) return false;

  const textBody = [
    `*${params.storeName} — Código de Segurança*`,
    '',
    `Seu código de verificação para alterar login e senha do Painel Admin é: *${params.code}*`,
    '',
    'Válido por 10 minutos. Não compartilhe este código.',
  ].join('\n');

  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: cleanTo,
          type: 'text',
          text: { body: textBody },
        }),
      }
    );
    return response.ok;
  } catch (error) {
    console.warn('WhatsApp Cloud API dispatch failed:', error);
    return false;
  }
}
