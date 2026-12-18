import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { storeSettings, users } from './schema.ts';

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'luizfurtado2020@gmail.com').toLowerCase();

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const normalizedEmail = email.trim().toLowerCase();

    const [settingsRows, existingAdmins] = await Promise.all([
      db.select({ adminEmails: storeSettings.adminEmails }).from(storeSettings).limit(1),
      db.select({ id: users.id }).from(users).where(eq(users.role, 'admin')).limit(1),
    ]);

    const allowedEmails = new Set(
      (settingsRows[0]?.adminEmails ?? [DEFAULT_ADMIN_EMAIL]).map((e) => e.trim().toLowerCase())
    );
    allowedEmails.add(DEFAULT_ADMIN_EMAIL);

    const isAllowedAdmin =
      allowedEmails.has(normalizedEmail) || existingAdmins.length === 0;
    const resolvedRole = isAllowedAdmin ? 'admin' : 'viewer';

    const result = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: displayName ?? null,
        role: resolvedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          displayName: displayName ?? null,
          role: resolvedRole,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Falha ao sincronizar usuário no banco de dados.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const result = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return result[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getUserByUid:', error);
    throw new Error('Falha ao consultar usuário.', { cause: error });
  }
}
