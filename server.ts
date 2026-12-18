import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { ThinkingLevel, type GenerateContentResponse } from '@google/genai';
import {
  createProduct,
  createQuoteLog,
  deleteProduct,
  getAllProductsAdmin,
  getPublicProducts,
  getPublicStoreSettings,
  getRecentQuoteLogs,
  getSafeAdminSettings,
  getStoreSettings,
  saveAdminOtp,
  updateAdminCredentials,
  updateProduct,
  updateStoreSettings,
  type ProductInput,
} from './src/db/catalog.ts';
import {
  generateOtpCode,
  hashOtpCode,
  hashPassword,
  hasWhatsAppCloudApiConfig,
  maskPhoneNumber,
  sendWhatsAppCodeViaCloudApi,
  signAdminToken,
  verifyOtpCode,
  verifyPassword,
} from './src/lib/adminAuth.ts';
import { ai } from './src/lib/gemini.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';

const PORT = 3000;

function extractGeminiErrorMessage(error: unknown): {
  status: number;
  message: string;
  requiresPaidKey?: boolean;
} {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return {
      status: 400,
      message:
        'Chave da API Gemini inválida. Verifique a configuração da chave em Settings > Secrets.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      requiresPaidKey: true,
      message:
        'Permissão negada para este modelo. Verifique ou selecione uma chave de API habilitada em Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      requiresPaidKey: true,
      message:
        'Este modelo requer uma chave de API Gemini com faturamento ativo (cota gratuita zerada ou excedida). Selecione uma chave paga em Settings > Secrets para habilitar a geração/edição de imagens e raciocínio avançado.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Modelo solicitado não encontrado ou indisponível no momento.',
    };
  }
  return {
    status: 500,
    message: 'Não foi possível processar a solicitação com a IA no momento. Tente novamente.',
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.use('/src/assets/images', express.static(path.join(process.cwd(), 'src/assets/images')));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/catalog', async (_req, res) => {
    try {
      const [productsList, settings] = await Promise.all([
        getPublicProducts(),
        getPublicStoreSettings(),
      ]);
      res.json({ products: productsList, settings });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao carregar catálogo.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/quotes', async (req, res) => {
    try {
      const { customerName, customerPhone, deliveryMethod, customerNotes, items, totalCents } =
        req.body ?? {};
      if (!customerName || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Informe seu nome e ao menos um item no orçamento.' });
      }
      const saved = await createQuoteLog({
        customerName: String(customerName).trim().slice(0, 120),
        customerPhone: customerPhone ? String(customerPhone).trim().slice(0, 40) : undefined,
        deliveryMethod: deliveryMethod
          ? String(deliveryMethod).trim().slice(0, 60)
          : 'Entrega / Correios',
        customerNotes: customerNotes ? String(customerNotes).trim().slice(0, 500) : undefined,
        items,
        totalCents: Number(totalCents) || 0,
      });
      res.status(201).json({ quote: saved });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao registrar orçamento.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, model, catalogSummary } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Envie uma mensagem para iniciar a conversa.' });
      }

      const allowedModels = new Set([
        'gemini-3.1-flash-lite',
        'gemini-4-hydrogen',
        'gemini-4-argon',
        'gemini-4-carbon',
      ]);
      const selectedModel = allowedModels.has(model) ? String(model) : 'gemini-4-hydrogen';

      const systemInstruction = `Você é o Consultor Especialista da loja "Ofício Térmico", especialista em copos, garrafas e canecas térmicas em aço inox 304 com gravação a laser de fibra de alta precisão, atuando durante vendas ao vivo (lives) e atendimento consultivo.
Responda sempre em Português do Brasil claro, direto, amigável e prático para clientes no celular ou desktop.
Regras do seu papel:
1. Ajude o cliente a escolher o modelo ideal (capacidade, retenção térmica, acabamento fosco vs aço escovado).
2. Explique os 4 tipos de gravação oferecidos:
   - Nome / Frase: tipografia nítida e permanente no metal.
   - Escudo / Brasão: emblemas de times, famílias ou clubes com alto contraste.
   - Desenho / Logo: ideal para brindes corporativos, marcas e artes vetoriais.
   - Foto / Retrato e Gravação 360°: micro-retícula fotográfica ou arte contínua ao redor de toda a peça.
3. Oriente sobre como fechar o pedido: o cliente adiciona os itens e personalizações ao carrinho de orçamento e finaliza direto pelo WhatsApp da loja (sem pagamento no site).
4. Para pedidos corporativos, kits com múltiplas peças ou dúvidas técnicas complexas sobre preparação de arte/gravação 360°, faça análises estruturadas com estimativas e prazos claros.
5. Seja conciso em respostas rápidas e completo quando o cliente pedir planejamento detalhado.
${catalogSummary ? `\nCatálogo atual em estoque:\n${String(catalogSummary)}` : ''}`;

      const historyTurns = messages.slice(0, -1).map((m: { role: string; text: string }) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.text ?? '') }],
      }));
      const lastTurn = messages[messages.length - 1];

      const chatConfig: {
        systemInstruction: string;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = {
        systemInstruction,
      };

      if (selectedModel === 'gemini-4-carbon') {
        chatConfig.thinkingConfig = {
          thinkingLevel: ThinkingLevel.HIGH,
        };
      }

      const chat = ai.chats.create({
        model: selectedModel,
        history: historyTurns,
        config: chatConfig,
      });

      const response: GenerateContentResponse = await chat.sendMessage({
        message: String(lastTurn?.text ?? ''),
      });

      res.json({
        reply: response.text ?? 'Não consegui gerar uma resposta no momento.',
        model: selectedModel,
      });
    } catch (error: unknown) {
      const mapped = extractGeminiErrorMessage(error);
      if (mapped.status >= 500) {
        console.error('Gemini chat error:', error);
      } else {
        console.warn(`Gemini chat handled status ${mapped.status}: ${mapped.message}`);
      }
      res.status(mapped.status).json({
        error: mapped.message,
        requiresPaidKey: Boolean(mapped.requiresPaidKey),
      });
    }
  });

  app.get('/api/admin/auth-status', async (_req, res) => {
    try {
      const settings = await getStoreSettings();
      const targetPhone = (settings.adminWhatsappNumber || settings.whatsappNumber || '').replace(
        /\D/g,
        ''
      );
      res.json({
        isDefaultPassword: verifyPassword('admin123', settings.adminPasswordHash),
        whatsappMasked: maskPhoneNumber(targetPhone),
        hasCloudApi: hasWhatsAppCloudApiConfig(),
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao consultar status de acesso.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body ?? {};
      const inputUsername = String(username ?? '').trim();
      const inputPassword = String(password ?? '');

      if (!inputUsername || !inputPassword) {
        return res.status(400).json({ error: 'Informe o login e a senha de administrador.' });
      }

      const settings = await getStoreSettings();
      const validUser = inputUsername === settings.adminUsername;
      const validPassword = verifyPassword(inputPassword, settings.adminPasswordHash);

      if (!validUser || !validPassword) {
        return res.status(401).json({ error: 'Login ou senha incorretos.' });
      }

      const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 dias
      const token = signAdminToken(
        {
          username: settings.adminUsername,
          version: settings.adminTokenVersion,
          exp,
        },
        settings.adminSessionSecret
      );

      res.json({
        token,
        user: {
          username: settings.adminUsername,
          isAdmin: true,
          isDefaultPassword: verifyPassword('admin123', settings.adminPasswordHash),
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao autenticar administrador.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/me', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const settings = await getSafeAdminSettings();
      res.json({
        user: {
          username: req.adminSession?.username ?? settings.adminUsername,
          isAdmin: true,
          isDefaultPassword: settings.isDefaultPassword,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao validar sessão.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/credentials/request-code', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const settings = await getStoreSettings();
      const requestedPhone = String(req.body?.targetWhatsapp ?? '').replace(/\D/g, '');
      const targetPhone =
        requestedPhone ||
        (settings.adminWhatsappNumber || settings.whatsappNumber || '').replace(/\D/g, '');

      if (targetPhone.length < 10) {
        return res.status(400).json({
          error:
            'Cadastre um número de WhatsApp válido (DDI + DDD + número) antes de solicitar o código.',
        });
      }

      const code = generateOtpCode();
      const otpHash = hashOtpCode(code, settings.adminSessionSecret);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await saveAdminOtp({
        otpHash,
        expiresAt,
        adminWhatsappNumber: requestedPhone ? targetPhone : undefined,
      });

      const sentViaApi = await sendWhatsAppCodeViaCloudApi({
        toPhone: targetPhone,
        code,
        storeName: settings.storeName,
      });

      const whatsappMessage = [
        `*${settings.storeName} — Código de Verificação Admin*`,
        '',
        `Seu código de confirmação para alterar login e senha é: *${code}*`,
        '',
        'Válido por 10 minutos.',
      ].join('\n');

      const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(whatsappMessage)}`;

      res.json({
        ok: true,
        sentViaApi,
        whatsappUrl: sentViaApi ? null : whatsappUrl,
        targetWhatsapp: targetPhone,
        maskedPhone: maskPhoneNumber(targetPhone),
        expiresInMinutes: 10,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao gerar código de verificação.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/credentials/confirm', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { code, newUsername, newPassword, adminWhatsappNumber } = req.body ?? {};
      const cleanCode = String(code ?? '').replace(/\D/g, '');
      const cleanUsername = String(newUsername ?? '').trim();
      const cleanPassword = String(newPassword ?? '');

      if (cleanCode.length !== 6) {
        return res.status(400).json({ error: 'Informe o código de 6 dígitos recebido no WhatsApp.' });
      }
      if (cleanUsername.length < 3 || /\s/.test(cleanUsername)) {
        return res.status(400).json({
          error: 'O novo login deve ter pelo menos 3 caracteres e não pode conter espaços.',
        });
      }
      if (cleanPassword.length < 6) {
        return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
      }

      const settings = await getStoreSettings();
      if (!settings.adminOtpHash || !settings.adminOtpExpiresAt) {
        return res.status(400).json({
          error: 'Nenhum código ativo encontrado. Solicite um novo código via WhatsApp.',
        });
      }
      if (new Date(settings.adminOtpExpiresAt).getTime() <= Date.now()) {
        return res.status(400).json({
          error: 'O código de verificação expirou. Solicite um novo código via WhatsApp.',
        });
      }
      if (!verifyOtpCode(cleanCode, settings.adminOtpHash, settings.adminSessionSecret)) {
        return res.status(400).json({ error: 'Código de verificação inválido.' });
      }

      const cleanAdminWa =
        adminWhatsappNumber !== undefined
          ? String(adminWhatsappNumber).replace(/\D/g, '')
          : undefined;

      const updated = await updateAdminCredentials({
        username: cleanUsername,
        passwordHash: hashPassword(cleanPassword),
        adminWhatsappNumber: cleanAdminWa,
      });

      const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
      const freshToken = signAdminToken(
        {
          username: updated.adminUsername,
          version: updated.adminTokenVersion,
          exp,
        },
        updated.adminSessionSecret
      );

      res.json({
        ok: true,
        token: freshToken,
        user: {
          username: updated.adminUsername,
          isAdmin: true,
          isDefaultPassword: verifyPassword('admin123', updated.adminPasswordHash),
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar login e senha.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/recovery/request-code', async (_req, res) => {
    try {
      if (!hasWhatsAppCloudApiConfig()) {
        return res.status(400).json({
          error:
            'O envio automático fora do painel requer WHATSAPP_CLOUD_API_TOKEN configurado no servidor. Caso já esteja conectado no painel, altere na aba Login & Senha.',
        });
      }
      const settings = await getStoreSettings();
      const targetPhone = (settings.adminWhatsappNumber || settings.whatsappNumber || '').replace(
        /\D/g,
        ''
      );
      if (targetPhone.length < 10) {
        return res.status(400).json({ error: 'Nenhum WhatsApp de segurança configurado.' });
      }
      const code = generateOtpCode();
      const otpHash = hashOtpCode(code, settings.adminSessionSecret);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await saveAdminOtp({ otpHash, expiresAt });

      const sent = await sendWhatsAppCodeViaCloudApi({
        toPhone: targetPhone,
        code,
        storeName: settings.storeName,
      });
      if (!sent) {
        return res.status(502).json({ error: 'Falha ao enviar código via API do WhatsApp.' });
      }
      res.json({
        ok: true,
        maskedPhone: maskPhoneNumber(targetPhone),
        expiresInMinutes: 10,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao enviar código.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/recovery/confirm', async (req, res) => {
    try {
      const { code, newUsername, newPassword } = req.body ?? {};
      const cleanCode = String(code ?? '').replace(/\D/g, '');
      const cleanUsername = String(newUsername ?? '').trim();
      const cleanPassword = String(newPassword ?? '');

      if (cleanCode.length !== 6) {
        return res.status(400).json({ error: 'Informe o código de 6 dígitos.' });
      }
      if (cleanUsername.length < 3 || /\s/.test(cleanUsername)) {
        return res.status(400).json({
          error: 'O novo login deve ter pelo menos 3 caracteres e não pode conter espaços.',
        });
      }
      if (cleanPassword.length < 6) {
        return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
      }

      const settings = await getStoreSettings();
      if (
        !settings.adminOtpHash ||
        !settings.adminOtpExpiresAt ||
        new Date(settings.adminOtpExpiresAt).getTime() <= Date.now()
      ) {
        return res.status(400).json({ error: 'Código ausente ou expirado.' });
      }
      if (!verifyOtpCode(cleanCode, settings.adminOtpHash, settings.adminSessionSecret)) {
        return res.status(400).json({ error: 'Código de verificação inválido.' });
      }

      const updated = await updateAdminCredentials({
        username: cleanUsername,
        passwordHash: hashPassword(cleanPassword),
      });

      const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
      const freshToken = signAdminToken(
        {
          username: updated.adminUsername,
          version: updated.adminTokenVersion,
          exp,
        },
        updated.adminSessionSecret
      );

      res.json({
        ok: true,
        token: freshToken,
        user: {
          username: updated.adminUsername,
          isAdmin: true,
          isDefaultPassword: verifyPassword('admin123', updated.adminPasswordHash),
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao redefinir acesso.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res) => {
    try {
      const [allProducts, settings, recentQuotes] = await Promise.all([
        getAllProductsAdmin(),
        getSafeAdminSettings(),
        getRecentQuoteLogs(),
      ]);
      res.json({ products: allProducts, settings, quotes: recentQuotes });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao carregar painel.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const title = String(body.title ?? '').trim();
      if (!title) {
        return res.status(400).json({ error: 'O título do produto é obrigatório.' });
      }

      const payload: ProductInput = {
        slug: `${slugify(title)}-${Date.now().toString(36)}`,
        title,
        category: String(body.category ?? 'copos'),
        description: String(body.description ?? '').trim() || 'Produto térmico em aço inox 304.',
        capacity: String(body.capacity ?? '473ml').trim(),
        priceCents: Math.max(0, Math.round(Number(body.priceCents ?? 0))),
        imageUrl:
          String(body.imageUrl ?? '').trim() ||
          '/src/assets/images/product_copo_termico_473_1794542956125.jpg',
        variants:
          Array.isArray(body.variants) && body.variants.length > 0
            ? body.variants.map(String)
            : ['Preto Fosco', 'Aço Escovado'],
        customizationOptions:
          Array.isArray(body.customizationOptions) && body.customizationOptions.length > 0
            ? body.customizationOptions.map(String)
            : ['Sem Gravação', 'Nome / Frase', 'Escudo / Brasão'],
        stock: Math.max(0, Math.round(Number(body.stock ?? 0))),
        isVisible: body.isVisible !== false,
        featured: Boolean(body.featured),
      };

      const created = await createProduct(payload);
      res.status(201).json({ product: created });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao cadastrar produto.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/admin/products/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID de produto inválido.' });
      }

      const body = req.body ?? {};
      const updates: Partial<ProductInput> = {};
      if (body.title !== undefined) updates.title = String(body.title).trim();
      if (body.category !== undefined) updates.category = String(body.category);
      if (body.description !== undefined) updates.description = String(body.description).trim();
      if (body.capacity !== undefined) updates.capacity = String(body.capacity).trim();
      if (body.priceCents !== undefined)
        updates.priceCents = Math.max(0, Math.round(Number(body.priceCents)));
      if (body.imageUrl !== undefined) updates.imageUrl = String(body.imageUrl).trim();
      if (Array.isArray(body.variants)) updates.variants = body.variants.map(String);
      if (Array.isArray(body.customizationOptions))
        updates.customizationOptions = body.customizationOptions.map(String);
      if (body.stock !== undefined) updates.stock = Math.max(0, Math.round(Number(body.stock)));
      if (body.isVisible !== undefined) updates.isVisible = Boolean(body.isVisible);
      if (body.featured !== undefined) updates.featured = Boolean(body.featured);

      const updated = await updateProduct(id, updates);
      if (!updated) {
        return res.status(404).json({ error: 'Produto não encontrado.' });
      }
      res.json({ product: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar produto.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID de produto inválido.' });
      }

      const deleted = await deleteProduct(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Produto não encontrado.' });
      }
      res.json({ deletedId: id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao excluir produto.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/admin/settings', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const updates: {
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
        adminWhatsappNumber?: string;
      } = {};
      if (body.storeName !== undefined) updates.storeName = String(body.storeName).trim();
      if (body.whatsappNumber !== undefined)
        updates.whatsappNumber = String(body.whatsappNumber).replace(/\D/g, '');
      if (body.whatsappGreeting !== undefined)
        updates.whatsappGreeting = String(body.whatsappGreeting).trim();
      if (body.liveBannerText !== undefined)
        updates.liveBannerText = String(body.liveBannerText).trim();
      if (body.liveActive !== undefined) updates.liveActive = Boolean(body.liveActive);
      if (body.heroKicker !== undefined) updates.heroKicker = String(body.heroKicker).trim();
      if (body.heroTitle !== undefined) updates.heroTitle = String(body.heroTitle).trim();
      if (body.heroSubtitle !== undefined) updates.heroSubtitle = String(body.heroSubtitle).trim();
      if (body.heroImageUrl !== undefined) updates.heroImageUrl = String(body.heroImageUrl).trim();
      if (body.footerText !== undefined) updates.footerText = String(body.footerText).trim();
      if (body.adminWhatsappNumber !== undefined)
        updates.adminWhatsappNumber = String(body.adminWhatsappNumber).replace(/\D/g, '');

      await updateStoreSettings(updates);
      const safeUpdated = await getSafeAdminSettings();
      res.json({ settings: safeUpdated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar configurações.';
      res.status(500).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
