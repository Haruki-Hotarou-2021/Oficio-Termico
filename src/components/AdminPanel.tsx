import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  buildWhatsAppUrl,
  CATEGORY_LABELS,
  formatBRL,
  type Product,
  type QuoteLog,
  type StoreSettings,
} from '../types/store';

interface AdminPanelProps {
  onCatalogUpdated: () => void;
  onBackToStore: () => void;
}

type AdminTab = 'produtos' | 'pagina' | 'seguranca' | 'pedidos';

const DEFAULT_CUSTOMIZATION_OPTIONS = [
  'Sem Gravação',
  'Nome / Frase',
  'Escudo / Brasão',
  'Desenho / Logo',
  'Foto / Retrato',
  'Gravação 360°',
];

export function AdminPanel({ onCatalogUpdated, onBackToStore }: AdminPanelProps) {
  const {
    user,
    loading: authLoading,
    authError,
    loginWithPassword,
    applySessionToken,
    logout,
    getToken,
  } = useAuth();

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [submittingLogin, setSubmittingLogin] = useState(false);
  const [authStatus, setAuthStatus] = useState<{
    isDefaultPassword: boolean;
    whatsappMasked: string;
    hasCloudApi: boolean;
  } | null>(null);

  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoverySentInfo, setRecoverySentInfo] = useState<string | null>(null);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryNewUsername, setRecoveryNewUsername] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('produtos');
  const [products, setProducts] = useState<Product[]>([]);
  const [quotes, setQuotes] = useState<QuoteLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('copos');
  const [formCapacity, setFormCapacity] = useState('473ml');
  const [formPriceReais, setFormPriceReais] = useState('119.90');
  const [formStock, setFormStock] = useState('20');
  const [formDescription, setFormDescription] = useState('');
  const [formImageUrl, setFormImageUrl] = useState(
    '/src/assets/images/product_copo_termico_473_1794542956125.jpg'
  );
  const [formVariantsText, setFormVariantsText] = useState(
    'Preto Fosco, Verde Floresta, Aço Escovado'
  );
  const [formCustomOptions, setFormCustomOptions] = useState<string[]>([
    'Sem Gravação',
    'Nome / Frase',
    'Escudo / Brasão',
    'Desenho / Logo',
  ]);
  const [formVisible, setFormVisible] = useState(true);
  const [formFeatured, setFormFeatured] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  const [storeNameInput, setStoreNameInput] = useState('');
  const [whatsappInput, setWhatsappInput] = useState('');
  const [whatsappGreetingInput, setWhatsappGreetingInput] = useState('');
  const [bannerInput, setBannerInput] = useState('');
  const [liveActiveInput, setLiveActiveInput] = useState(true);
  const [heroKickerInput, setHeroKickerInput] = useState('');
  const [heroTitleInput, setHeroTitleInput] = useState('');
  const [heroSubtitleInput, setHeroSubtitleInput] = useState('');
  const [heroImageUrlInput, setHeroImageUrlInput] = useState('');
  const [footerTextInput, setFooterTextInput] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [securityWhatsappInput, setSecurityWhatsappInput] = useState('');
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [otpDispatch, setOtpDispatch] = useState<{
    sentViaApi: boolean;
    whatsappUrl: string | null;
    maskedPhone: string;
    expiresInMinutes: number;
  } | null>(null);
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [newUsernameInput, setNewUsernameInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);

  const loadAuthStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/auth-status');
      if (response.ok) {
        const data = await response.json();
        setAuthStatus(data);
      }
    } catch {
      // ignore non-fatal hint fetch
    }
  }, []);

  useEffect(() => {
    if (!user) {
      loadAuthStatus();
    }
  }, [user, loadAuthStatus]);

  const populateSettingsForm = (s: StoreSettings) => {
    setStoreNameInput(s.storeName);
    setWhatsappInput(s.whatsappNumber);
    setWhatsappGreetingInput(s.whatsappGreeting);
    setBannerInput(s.liveBannerText);
    setLiveActiveInput(Boolean(s.liveActive));
    setHeroKickerInput(s.heroKicker);
    setHeroTitleInput(s.heroTitle);
    setHeroSubtitleInput(s.heroSubtitle);
    setHeroImageUrlInput(s.heroImageUrl);
    setFooterTextInput(s.footerText);
    setSecurityWhatsappInput(s.adminWhatsappNumber || s.whatsappNumber || '');
    setNewUsernameInput(s.adminUsername || 'admin');
  };

  const fetchOverview = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    setLoadingData(true);
    setPanelError(null);
    try {
      const response = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        logout();
        return;
      }
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Falha ao carregar o painel.');
      }
      setProducts(data.products ?? []);
      setQuotes(data.quotes ?? []);
      if (data.settings) {
        populateSettingsForm(data.settings);
      }
    } catch (err: unknown) {
      setPanelError(
        err instanceof Error ? err.message : 'Erro ao conectar com o painel.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [getToken, logout]);

  useEffect(() => {
    if (user) {
      fetchOverview();
    }
  }, [user, fetchOverview]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingLogin(true);
    await loginWithPassword(loginUsername, loginPassword);
    setSubmittingLogin(false);
  };

  const handleRequestRecoveryCode = async () => {
    setRecoveryLoading(true);
    setRecoveryError(null);
    setRecoverySentInfo(null);
    try {
      const response = await fetch('/api/admin/recovery/request-code', {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Não foi possível enviar o código.');
      }
      setRecoverySentInfo(
        `Código de 6 dígitos enviado via WhatsApp para ${data.maskedPhone}. Válido por ${data.expiresInMinutes} minutos.`
      );
    } catch (err: unknown) {
      setRecoveryError(err instanceof Error ? err.message : 'Erro ao solicitar código.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleConfirmRecovery = async (e: FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true);
    setRecoveryError(null);
    try {
      const response = await fetch('/api/admin/recovery/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: recoveryCode,
          newUsername: recoveryNewUsername,
          newPassword: recoveryNewPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.token) {
        throw new Error(data.error || 'Falha ao validar código.');
      }
      applySessionToken(data.token, data.user);
      setRecoveryMode(false);
      setStatusMessage('Login e senha redefinidos com sucesso!');
    } catch (err: unknown) {
      setRecoveryError(err instanceof Error ? err.message : 'Erro ao redefinir acesso.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingProduct(null);
    setFormTitle('');
    setFormCategory('copos');
    setFormCapacity('473ml');
    setFormPriceReais('119.90');
    setFormStock('15');
    setFormDescription(
      'Aço inox 304 com parede dupla isolada a vácuo, pronto para gravação a laser.'
    );
    setFormImageUrl('/src/assets/images/product_copo_termico_473_1794542956125.jpg');
    setFormVariantsText('Preto Fosco, Verde Floresta, Aço Escovado');
    setFormCustomOptions(['Sem Gravação', 'Nome / Frase', 'Escudo / Brasão', 'Desenho / Logo']);
    setFormVisible(true);
    setFormFeatured(false);
    setShowNewForm(true);
    setActiveTab('produtos');
  };

  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setFormTitle(product.title);
    setFormCategory(product.category);
    setFormCapacity(product.capacity);
    setFormPriceReais((product.priceCents / 100).toFixed(2));
    setFormStock(String(product.stock));
    setFormDescription(product.description);
    setFormImageUrl(product.imageUrl);
    setFormVariantsText(product.variants.join(', '));
    setFormCustomOptions(product.customizationOptions);
    setFormVisible(product.isVisible);
    setFormFeatured(product.featured);
    setShowNewForm(true);
  };

  const handleFileToDataUrl = (
    e: ChangeEvent<HTMLInputElement>,
    onResult: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onResult(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;

    setSavingProduct(true);
    setPanelError(null);
    setStatusMessage(null);

    try {
      const priceCents = Math.round(
        Number(formPriceReais.replace(',', '.')) * 100
      );
      const payload = {
        title: formTitle.trim(),
        category: formCategory,
        capacity: formCapacity.trim(),
        priceCents: Number.isFinite(priceCents) ? priceCents : 0,
        stock: Math.max(0, parseInt(formStock, 10) || 0),
        description: formDescription.trim(),
        imageUrl: formImageUrl.trim(),
        variants: formVariantsText
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean),
        customizationOptions:
          formCustomOptions.length > 0 ? formCustomOptions : ['Sem Gravação'],
        isVisible: formVisible,
        featured: formFeatured,
      };

      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Falha ao salvar produto.');
      }

      setShowNewForm(false);
      setEditingProduct(null);
      setStatusMessage(
        editingProduct
          ? 'Produto atualizado no banco de dados.'
          : 'Novo produto publicado no catálogo.'
      );
      await fetchOverview();
      onCatalogUpdated();
    } catch (err: unknown) {
      setPanelError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickPatch = async (
    product: Product,
    updates: Partial<Product>,
    successMsg: string
  ) => {
    const token = getToken();
    if (!token) return;

    setPanelError(null);
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao atualizar item.');
      }
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? data.product : item))
      );
      setStatusMessage(successMsg);
      onCatalogUpdated();
    } catch (err: unknown) {
      setPanelError(err instanceof Error ? err.message : 'Falha na atualização.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    const token = getToken();
    if (!token) return;

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Falha ao excluir produto.');
      }
      setConfirmDeleteId(null);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setStatusMessage('Produto removido permanentemente.');
      onCatalogUpdated();
    } catch (err: unknown) {
      setPanelError(err instanceof Error ? err.message : 'Erro ao excluir.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;

    const cleanDigits = whatsappInput.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setPanelError(
        'Informe um número de WhatsApp válido com DDI + DDD + número (ex.: 5511999999999).'
      );
      return;
    }

    setSavingSettings(true);
    setPanelError(null);
    setStatusMessage(null);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          storeName: storeNameInput,
          whatsappNumber: cleanDigits,
          whatsappGreeting: whatsappGreetingInput,
          liveBannerText: bannerInput,
          liveActive: liveActiveInput,
          heroKicker: heroKickerInput,
          heroTitle: heroTitleInput,
          heroSubtitle: heroSubtitleInput,
          heroImageUrl: heroImageUrlInput,
          footerText: footerTextInput,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao salvar configurações.');
      }
      if (data.settings) {
        populateSettingsForm(data.settings);
      }
      setStatusMessage('Configurações da página e WhatsApp salvas com sucesso.');
      onCatalogUpdated();
    } catch (err: unknown) {
      setPanelError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRequestSecurityOtp = async () => {
    const token = getToken();
    if (!token) return;

    const cleanDigits = securityWhatsappInput.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setPanelError(
        'Informe um número de WhatsApp válido (DDI + DDD + número) para receber o código.'
      );
      return;
    }

    setRequestingOtp(true);
    setPanelError(null);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/admin/credentials/request-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetWhatsapp: cleanDigits }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Falha ao gerar código de verificação.');
      }
      setOtpDispatch({
        sentViaApi: Boolean(data.sentViaApi),
        whatsappUrl: data.whatsappUrl ?? null,
        maskedPhone: data.maskedPhone,
        expiresInMinutes: data.expiresInMinutes ?? 10,
      });
      setStatusMessage(
        data.sentViaApi
          ? `Código de 6 dígitos enviado automaticamente para o WhatsApp ${data.maskedPhone}.`
          : `Código de 6 dígitos gerado! Clique em "Receber Código no WhatsApp" para abrir a mensagem no WhatsApp ${data.maskedPhone}.`
      );
    } catch (err: unknown) {
      setPanelError(err instanceof Error ? err.message : 'Erro ao solicitar código.');
    } finally {
      setRequestingOtp(false);
    }
  };

  const handleConfirmCredentialsChange = async (e: FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;

    if (newPasswordInput !== confirmPasswordInput) {
      setPanelError('A confirmação da nova senha não confere.');
      return;
    }

    setSavingCredentials(true);
    setPanelError(null);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/admin/credentials/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: otpCodeInput,
          newUsername: newUsernameInput,
          newPassword: newPasswordInput,
          adminWhatsappNumber: securityWhatsappInput.replace(/\D/g, ''),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.token) {
        throw new Error(data.error || 'Não foi possível validar o código e atualizar o acesso.');
      }

      applySessionToken(data.token, data.user);
      setOtpCodeInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setOtpDispatch(null);
      setStatusMessage('Login e senha atualizados com sucesso via verificação no WhatsApp!');
      await fetchOverview();
    } catch (err: unknown) {
      setPanelError(err instanceof Error ? err.message : 'Erro ao atualizar credenciais.');
    } finally {
      setSavingCredentials(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center text-sm text-[#5C5953]">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-[#156145]" />
        Verificando sessão administrativa...
      </div>
    );
  }

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-[#E6E2DA] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[#156145]/10 text-[#156145] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-xs font-mono text-[#5C5953]">Rota /admin</p>
            <h1 className="font-display text-2xl font-semibold text-[#141413]">
              Acesso Administrativo
            </h1>
            <p className="text-sm text-[#5C5953] leading-relaxed">
              Entre com seu login e senha de administrador para configurar o WhatsApp, a página e os produtos da loja.
            </p>
          </div>

          {!recoveryMode ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {authError && (
                <div className="p-3 rounded-lg bg-[#9B2C2C]/10 border border-[#9B2C2C]/25 text-xs text-[#9B2C2C]">
                  {authError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Login
                </label>
                <input
                  required
                  type="text"
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm text-[#141413] focus:outline-none focus:border-[#156145]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <input
                    required
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm text-[#141413] focus:outline-none focus:border-[#156145]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C5953] hover:text-[#141413] cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingLogin}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#141413] hover:bg-[#2A2A28] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submittingLogin ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>Entrar no Painel</span>
              </button>

              <div className="flex flex-col gap-2 pt-1">
                {authStatus?.hasCloudApi && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryMode(true);
                      setRecoveryError(null);
                    }}
                    className="text-xs font-semibold text-[#156145] hover:underline cursor-pointer"
                  >
                    Esqueci o login ou senha (receber código via WhatsApp)
                  </button>
                )}

                <button
                  type="button"
                  onClick={onBackToStore}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E6E2DA] text-xs font-semibold text-[#5C5953] hover:text-[#141413] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar para a vitrine</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleConfirmRecovery} className="space-y-4">
              {recoveryError && (
                <div className="p-3 rounded-lg bg-[#9B2C2C]/10 border border-[#9B2C2C]/25 text-xs text-[#9B2C2C]">
                  {recoveryError}
                </div>
              )}

              {recoverySentInfo && (
                <div className="p-3 rounded-lg bg-[#156145]/10 border border-[#156145]/25 text-xs text-[#156145]">
                  {recoverySentInfo}
                </div>
              )}

              <button
                type="button"
                disabled={recoveryLoading}
                onClick={handleRequestRecoveryCode}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-xs font-semibold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar código para {authStatus?.whatsappMasked || 'WhatsApp'}</span>
              </button>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Código de 6 dígitos
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm font-mono tracking-widest"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Novo Login
                </label>
                <input
                  required
                  type="text"
                  value={recoveryNewUsername}
                  onChange={(e) => setRecoveryNewUsername(e.target.value)}
                  placeholder="novo_admin"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Nova Senha
                </label>
                <input
                  required
                  type="password"
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRecoveryMode(false)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-[#E6E2DA] text-xs font-semibold text-[#5C5953] cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#141413] text-white text-xs font-semibold cursor-pointer"
                >
                  Redefinir Acesso
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    );
  }

  const testWhatsAppUrl = buildWhatsAppUrl(
    whatsappInput,
    `Teste de integração WhatsApp · ${storeNameInput || 'Ofício Térmico'}`
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E6E2DA]">
        <div>
          <p className="text-xs font-medium text-[#5C5953]">
            Rota /admin · Usuário conectado:{' '}
            <strong className="font-mono text-[#141413]">{user.username}</strong>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413]">
            Painel de Configuração &amp; Catálogo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Produto</span>
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E6E2DA] bg-white hover:bg-[#F2F0EC] text-[#141413] text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ver Vitrine</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E6E2DA] bg-white hover:bg-[#F2F0EC] text-[#141413] text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {user.isDefaultPassword && activeTab !== 'seguranca' && (
        <div className="p-4 rounded-xl bg-[#A86434]/10 border border-[#A86434]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#141413]">
            Você está usando a senha padrão inicial (<strong className="font-mono">admin / admin123</strong>). Recomendamos alterar seu login e senha usando o código via WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('seguranca')}
            className="px-4 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Alterar Login e Senha
          </button>
        </div>
      )}

      <div className="flex items-center gap-1 p-1 bg-[#F2F0EC] rounded-xl overflow-x-auto w-fit max-w-full">
        {(
          [
            { id: 'produtos', label: `Produtos (${products.length})` },
            { id: 'pagina', label: 'WhatsApp & Página' },
            { id: 'seguranca', label: 'Login & Senha' },
            { id: 'pedidos', label: `Pedidos WhatsApp (${quotes.length})` },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setPanelError(null);
                setStatusMessage(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5953] hover:text-[#141413]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {panelError && (
        <div className="p-3.5 rounded-xl bg-[#9B2C2C]/10 border border-[#9B2C2C]/25 text-xs sm:text-sm text-[#9B2C2C]">
          {panelError}
        </div>
      )}

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-[#156145]/10 border border-[#156145]/25 text-xs sm:text-sm text-[#156145] font-medium">
          {statusMessage}
        </div>
      )}

      {activeTab === 'produtos' && (
        <div className="space-y-6">
          {showNewForm && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-[#E6E2DA] rounded-2xl p-5 sm:p-7 space-y-5"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#F2F0EC] pb-4">
                <h2 className="font-display text-xl font-semibold text-[#141413]">
                  {editingProduct ? `Editar: ${editingProduct.title}` : 'Cadastrar Novo Produto'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="text-xs font-semibold text-[#5C5953] hover:text-[#141413] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Nome do produto
                  </label>
                  <input
                    required
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Ex.: Copo Térmico Obsidian 473ml"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Categoria
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                  >
                    <option value="copos">Copos Térmicos</option>
                    <option value="garrafas">Garrafas</option>
                    <option value="canecas">Canecas</option>
                    <option value="kits">Kits</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Capacidade
                  </label>
                  <input
                    required
                    type="text"
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    placeholder="473ml"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Preço base (R$)
                  </label>
                  <input
                    required
                    type="text"
                    value={formPriceReais}
                    onChange={(e) => setFormPriceReais(e.target.value)}
                    placeholder="119.90"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Estoque disponível
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                    Cores / Acabamentos (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={formVariantsText}
                    onChange={(e) => setFormVariantsText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Descrição do produto
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-8 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-[#141413]">
                      URL da Foto do Produto
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156145] hover:text-[#1B7A56] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Enviar arquivo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileToDataUrl(e, setFormImageUrl)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                  />
                </div>

                <div className="md:col-span-4">
                  <img
                    src={formImageUrl}
                    alt="Prévia do produto"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover rounded-xl bg-[#F2F0EC] border border-[#E6E2DA]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#141413] mb-2">
                  Opções de gravação disponíveis
                </span>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_CUSTOMIZATION_OPTIONS.map((opt) => {
                    const checked = formCustomOptions.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setFormCustomOptions((prev) =>
                            checked ? prev.filter((item) => item !== opt) : [...prev, opt]
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          checked
                            ? 'bg-[#156145] text-white border-[#156145]'
                            : 'bg-[#FAF9F6] text-[#5C5953] border-[#E6E2DA]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#F2F0EC]">
                <div className="flex items-center gap-6 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formVisible}
                      onChange={(e) => setFormVisible(e.target.checked)}
                      className="w-4 h-4 accent-[#156145]"
                    />
                    <span>Visível na vitrine</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFeatured}
                      onChange={(e) => setFormFeatured(e.target.checked)}
                      className="w-4 h-4 accent-[#156145]"
                    />
                    <span>Destaque na live</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-sm font-semibold cursor-pointer"
                >
                  {savingProduct ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{editingProduct ? 'Salvar Alterações' : 'Publicar Produto'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E6E2DA] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E6E2DA] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#141413]">
                  Controle Rápido de Estoque e Vitrine
                </h2>
                <p className="text-xs text-[#5C5953]">
                  Oculte produtos esgotados temporariamente com 1 toque sem apagá-los do banco de dados
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs text-[#5C5953]">
                {products.length} itens
              </span>
            </div>

            {loadingData ? (
              <div className="p-8 text-center text-sm text-[#5C5953]">
                Carregando produtos...
              </div>
            ) : (
              <div className="divide-y divide-[#F2F0EC]">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className={`p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      !product.isVisible ? 'bg-[#FAF9F6]/70 opacity-75' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-lg object-cover bg-[#F2F0EC] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#5C5953]">
                          <span>{CATEGORY_LABELS[product.category] ?? product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{product.capacity}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              product.isVisible
                                ? 'text-[#156145] font-medium'
                                : 'text-[#9B2C2C] font-medium'
                            }
                          >
                            {product.isVisible ? 'Visível' : 'Oculto na vitrine'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-[#141413] truncate">
                          {product.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                      <div className="flex items-center gap-1.5 bg-[#FAF9F6] border border-[#E6E2DA] rounded-lg px-2.5 py-1.5">
                        <span className="text-[11px] text-[#5C5953]">Estoque:</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickPatch(
                              product,
                              { stock: Math.max(0, product.stock - 1) },
                              `Estoque de "${product.title}" atualizado.`
                            )
                          }
                          className="w-6 h-6 rounded hover:bg-[#E6E2DA] text-xs font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono tabular-nums text-xs font-semibold w-7 text-center">
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickPatch(
                              product,
                              { stock: product.stock + 1 },
                              `Estoque de "${product.title}" atualizado.`
                            )
                          }
                          className="w-6 h-6 rounded hover:bg-[#E6E2DA] text-xs font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <span className="font-mono tabular-nums text-sm font-semibold text-[#141413] px-2">
                        {formatBRL(product.priceCents)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPatch(
                            product,
                            { isVisible: !product.isVisible },
                            product.isVisible
                              ? `"${product.title}" ocultado da vitrine.`
                              : `"${product.title}" visível novamente na vitrine.`
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          product.isVisible
                            ? 'border-[#E6E2DA] bg-white hover:bg-[#FAF9F6] text-[#141413]'
                            : 'border-[#156145] bg-[#156145] text-white'
                        }`}
                      >
                        {product.isVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Ocultar</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Exibir</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditForm(product)}
                        aria-label={`Editar ${product.title}`}
                        className="p-2 rounded-lg border border-[#E6E2DA] bg-white hover:bg-[#F2F0EC] text-[#141413] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {confirmDeleteId === product.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="px-3 py-2 rounded-lg bg-[#9B2C2C] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          aria-label={`Excluir ${product.title}`}
                          className="p-2 rounded-lg border border-[#E6E2DA] bg-white hover:border-[#9B2C2C] text-[#5C5953] hover:text-[#9B2C2C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'pagina' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#E6E2DA] rounded-2xl p-5 sm:p-7 space-y-6"
        >
          <div className="border-b border-[#F2F0EC] pb-4">
            <h2 className="font-display text-xl font-semibold text-[#141413]">
              WhatsApp de Finalização &amp; Configuração da Página
            </h2>
            <p className="text-xs text-[#5C5953] mt-1">
              Defina o número do WhatsApp que receberá todos os pedidos e personalize os textos principais da vitrine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  WhatsApp para finalização de pedidos (DDI + DDD + Número)
                </label>
                <input
                  required
                  type="text"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  placeholder="5511999999999"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm font-mono"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#5C5953]">
                  <span>Exemplo Brasil: 55 + DDD + 9 dígitos</span>
                  <a
                    href={testWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#156145] hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Testar link</span>
                  </a>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Saudação automática da mensagem no WhatsApp
                </label>
                <input
                  type="text"
                  value={whatsappGreetingInput}
                  onChange={(e) => setWhatsappGreetingInput(e.target.value)}
                  placeholder="Gostaria de finalizar o orçamento do catálogo:"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Nome da Loja / Vitrine
                </label>
                <input
                  required
                  type="text"
                  value={storeNameInput}
                  onChange={(e) => setStoreNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Faixa informativa no topo (Live Drop)
                </label>
                <input
                  type="text"
                  value={bannerInput}
                  onChange={(e) => setBannerInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#141413] mt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={liveActiveInput}
                    onChange={(e) => setLiveActiveInput(e.target.checked)}
                    className="w-4 h-4 accent-[#156145]"
                  />
                  <span>Exibir faixa informativa no topo da página</span>
                </label>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Subtítulo de destaque acima do título (Kicker)
                </label>
                <input
                  type="text"
                  value={heroKickerInput}
                  onChange={(e) => setHeroKickerInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Título Principal da Vitrine
                </label>
                <input
                  type="text"
                  value={heroTitleInput}
                  onChange={(e) => setHeroTitleInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Descrição Principal (Hero)
                </label>
                <textarea
                  rows={3}
                  value={heroSubtitleInput}
                  onChange={(e) => setHeroSubtitleInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-[#141413]">
                    Imagem Principal (Hero)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156145] hover:text-[#1B7A56] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Enviar imagem</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileToDataUrl(e, setHeroImageUrlInput)}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={heroImageUrlInput}
                  onChange={(e) => setHeroImageUrlInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Texto do Rodapé
                </label>
                <input
                  type="text"
                  value={footerTextInput}
                  onChange={(e) => setFooterTextInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2F0EC] flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-sm font-semibold cursor-pointer"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Salvar Configurações da Página</span>
            </button>
          </div>
        </form>
      )}

      {activeTab === 'seguranca' && (
        <div className="bg-white border border-[#E6E2DA] rounded-2xl p-5 sm:p-7 space-y-6 max-w-2xl">
          <div className="border-b border-[#F2F0EC] pb-4">
            <h2 className="font-display text-xl font-semibold text-[#141413]">
              Alterar Login e Senha via WhatsApp
            </h2>
            <p className="text-xs text-[#5C5953] mt-1 leading-relaxed">
              Para trocar o login e a senha do Painel Admin, solicite um código de verificação de 6 dígitos no seu WhatsApp e confirme a alteração abaixo.
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-[#FAF9F6] border border-[#E6E2DA] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#5C5953]">
                1. Código de Segurança no WhatsApp
              </span>
              <span className="text-xs font-mono text-[#5C5953]">
                Login atual: <strong className="text-[#141413]">{user.username}</strong>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  WhatsApp para receber o código (DDI + DDD + Número)
                </label>
                <input
                  type="text"
                  value={securityWhatsappInput}
                  onChange={(e) => setSecurityWhatsappInput(e.target.value)}
                  placeholder="5511999999999"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E6E2DA] text-sm font-mono"
                />
              </div>

              <button
                type="button"
                disabled={requestingOtp}
                onClick={handleRequestSecurityOtp}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {requestingOtp ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MessageCircle className="w-4 h-4" />
                )}
                <span>Enviar Código no WhatsApp</span>
              </button>
            </div>

            {otpDispatch && (
              <div className="p-3.5 rounded-xl bg-white border border-[#156145]/30 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#156145]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {otpDispatch.sentViaApi
                      ? `Código enviado para ${otpDispatch.maskedPhone} (válido por ${otpDispatch.expiresInMinutes} min).`
                      : `Código gerado para ${otpDispatch.maskedPhone} (válido por ${otpDispatch.expiresInMinutes} min).`}
                  </span>
                </div>

                {otpDispatch.whatsappUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#5C5953]">
                      Clique para abrir o WhatsApp e receber a mensagem com o seu código:
                    </p>
                    <a
                      href={otpDispatch.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Receber Código no WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleConfirmCredentialsChange} className="space-y-4">
            <span className="block text-xs font-semibold uppercase tracking-wide text-[#5C5953]">
              2. Confirmar Código e Definir Novo Acesso
            </span>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                Código de 6 dígitos recebido no WhatsApp
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCodeInput}
                onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full sm:w-52 px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-base font-mono tracking-[0.25em] text-center"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Novo Login
                </label>
                <input
                  required
                  type="text"
                  minLength={3}
                  value={newUsernameInput}
                  onChange={(e) => setNewUsernameInput(e.target.value)}
                  placeholder="Ex.: gerente_loja"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Nova Senha (mín. 6 caracteres)
                </label>
                <div className="relative">
                  <input
                    required
                    type={showNewPassword ? 'text' : 'password'}
                    minLength={6}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C5953] hover:text-[#141413] cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Confirmar Nova Senha
                </label>
                <input
                  required
                  type={showNewPassword ? 'text' : 'password'}
                  minLength={6}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingCredentials}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#141413] hover:bg-[#2A2A28] text-white text-sm font-semibold cursor-pointer"
              >
                {savingCredentials ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>Confirmar Código e Atualizar Acesso</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'pedidos' && (
        <div className="bg-white border border-[#E6E2DA] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6E2DA] flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#141413]">
                Orçamentos Enviados para o WhatsApp
              </h2>
              <p className="text-xs text-[#5C5953]">
                Registro automático sempre que um cliente clica para finalizar pelo WhatsApp
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#5C5953]">
              {quotes.length} registros
            </span>
          </div>

          {quotes.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C5953]">
              Nenhum orçamento enviado ainda.
            </div>
          ) : (
            <div className="divide-y divide-[#F2F0EC]">
              {quotes.map((q) => (
                <div key={q.id} className="p-4 sm:px-5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5953]">
                      <span className="text-sm font-semibold text-[#141413]">
                        {q.customerName}
                      </span>
                      {q.customerPhone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{q.customerPhone}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{q.deliveryMethod}</span>
                    </div>
                    <p className="text-xs text-[#5C5953]">
                      {q.items
                        .map((i) => `${i.quantity}x ${i.title} (${i.customization})`)
                        .join(' · ')}
                    </p>
                    {q.customerNotes && (
                      <p className="text-xs text-[#A86434]">{q.customerNotes}</p>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#156145] shrink-0">
                    {formatBRL(q.totalCents)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
