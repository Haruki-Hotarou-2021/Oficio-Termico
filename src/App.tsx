import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle, MessageSquare, Search } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AiConsultantDrawer } from './components/AiConsultantDrawer';
import { CartDrawer } from './components/CartDrawer';
import { EngravingGuide } from './components/EngravingGuide';
import { Navbar } from './components/Navbar';
import { OfflineIndicator, PWAInstallBanner } from './components/PWAInstallBanner';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { AuthProvider } from './context/AuthContext';
import { buildWhatsAppUrl, type CartItem, type Product, type StoreSettings } from './types/store';

const FILTER_TABS = [
  { id: 'todos', label: 'Todos' },
  { id: 'copos', label: 'Copos Térmicos' },
  { id: 'garrafas', label: 'Garrafas' },
  { id: 'canecas', label: 'Canecas & Kits' },
];

const DEFAULT_SETTINGS: StoreSettings = {
  id: 1,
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
};

function getInitialViewFromPath(): 'store' | 'admin' {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    return 'admin';
  }
  return 'store';
}

function StorefrontApp() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [activeView, setActiveView] = useState<'store' | 'admin'>(getInitialViewFromPath);
  const [activeCategory, setActiveCategory] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getInitialViewFromPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const response = await fetch('/api/catalog');
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Falha ao carregar produtos.');
      }
      setProducts(data.products ?? []);
      if (data.settings) {
        setSettings((prev) => ({ ...prev, ...data.settings }));
      }
    } catch (err: unknown) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o catálogo agora.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory =
        activeCategory === 'todos' ||
        (activeCategory === 'canecas'
          ? p.category === 'canecas' || p.category === 'kits'
          : p.category === activeCategory);
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.capacity.toLowerCase().includes(q)
      );
    });
  }, [products, activeCategory, searchQuery]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const directContactWhatsAppUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        settings.whatsappNumber,
        `Olá, equipe *${settings.storeName}*! Gostaria de tirar uma dúvida sobre personalização e pedidos.`
      ),
    [settings.whatsappNumber, settings.storeName]
  );

  const handleNavigateView = (view: 'store' | 'admin', sectionId?: string) => {
    const targetPath = view === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setActiveView(view);

    if (view === 'store' && sectionId) {
      setTimeout(() => {
        if (sectionId === 'topo') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (newItem: CartItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === newItem.key);
      if (existing) {
        return prev.map((item) =>
          item.key === newItem.key
            ? { ...item, quantity: item.quantity + newItem.quantity }
            : item
        );
      }
      return [...prev, newItem];
    });
    setCartOpen(true);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAF9F6] text-[#141413] overflow-x-clip">
      <PWAInstallBanner storeName={settings.storeName} />

      <Navbar
        storeName={settings.storeName}
        liveBannerText={settings.liveBannerText}
        showBanner={settings.liveActive && !bannerDismissed}
        onDismissBanner={() => setBannerDismissed(true)}
        activeView={activeView}
        onNavigateView={handleNavigateView}
        onOpenConsultant={() => setAiOpen(true)}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'admin' ? (
          <AdminPanel
            onCatalogUpdated={loadCatalog}
            onBackToStore={() => handleNavigateView('store', 'topo')}
          />
        ) : (
          <>
            <section className="py-6 sm:py-12 lg:py-16 border-b border-[#E6E2DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center gap-5 sm:gap-6 py-1 sm:py-2">
                  <div className="space-y-3 sm:space-y-4">
                    <p className="text-xs font-semibold tracking-wide text-[#A86434]">
                      {settings.heroKicker}
                    </p>
                    <h1
                      className="font-display font-semibold text-[#141413] leading-[1.08]"
                      style={{ fontSize: 'clamp(1.85rem, 4vw, 3.35rem)' }}
                    >
                      {settings.heroTitle}
                    </h1>
                    <p className="text-sm sm:text-base text-[#5C5953] leading-relaxed max-w-xl">
                      {settings.heroSubtitle}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleNavigateView('store', 'catalogo')}
                      className="px-6 py-3.5 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-sm font-semibold transition-colors whitespace-nowrap text-center cursor-pointer"
                    >
                      Explorar Catálogo
                    </button>
                    <a
                      href={directContactWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg border border-[#E6E2DA] bg-white hover:bg-[#F2F0EC] text-[#141413] text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 text-[#156145] shrink-0" />
                      <span>Falar no WhatsApp</span>
                    </a>
                  </div>

                  <div className="pt-4 border-t border-[#E6E2DA] grid grid-cols-1 min-[380px]:grid-cols-3 gap-3 sm:gap-4 text-left">
                    <div>
                      <span className="block font-mono tabular-nums text-sm sm:text-lg font-semibold text-[#141413]">
                        12h – 24h
                      </span>
                      <span className="text-xs text-[#5C5953]">Retenção térmica</span>
                    </div>
                    <div>
                      <span className="block font-mono tabular-nums text-sm sm:text-lg font-semibold text-[#141413]">
                        4 Técnicas
                      </span>
                      <span className="text-xs text-[#5C5953]">Gravação definitiva</span>
                    </div>
                    <div>
                      <span className="block font-mono tabular-nums text-sm sm:text-lg font-semibold text-[#141413]">
                        1 Clique
                      </span>
                      <span className="text-xs text-[#5C5953]">Pedido no WhatsApp</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="h-full min-h-[220px] sm:min-h-[340px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-[#E6E2DA] bg-[#F2F0EC]">
                    <img
                      src={settings.heroImageUrl}
                      alt={settings.heroTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section id="catalogo" className="py-10 sm:py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413]">
                      Catálogo da Live
                    </h2>
                    <p className="text-sm text-[#5C5953]">
                      Toque em qualquer modelo para escolher a cor, gravação e quantidade
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                    <div className="relative w-full sm:w-56 lg:w-64">
                      <Search className="w-4 h-4 text-[#8E897F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar copo, garrafa, ml..."
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-[#E6E2DA] text-sm text-[#141413] placeholder:text-[#8E897F] focus:outline-none focus:border-[#156145]"
                      />
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-[#F2F0EC] rounded-lg overflow-x-auto max-w-full">
                      {FILTER_TABS.map((tab) => {
                        const active = tab.id === activeCategory;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveCategory(tab.id)}
                            className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                  </div>
                </div>

                {loadingCatalog ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6">
                    {[1, 2, 3].map((skeleton) => (
                      <div
                        key={skeleton}
                        className="bg-white border border-[#E6E2DA] rounded-xl h-96 animate-pulse"
                      />
                    ))}
                  </div>
                ) : catalogError ? (
                  <div className="bg-white border border-[#E6E2DA] rounded-xl p-8 text-center space-y-3">
                    <p className="text-sm text-[#9B2C2C] font-medium">{catalogError}</p>
                    <button
                      type="button"
                      onClick={loadCatalog}
                      className="px-4 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold cursor-pointer"
                    >
                      Tentar novamente
                    </button>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="bg-white border border-[#E6E2DA] rounded-xl p-10 text-center space-y-2">
                    <p className="text-base font-semibold text-[#141413]">
                      Nenhum produto encontrado
                    </p>
                    <p className="text-sm text-[#5C5953]">
                      Tente limpar a busca ou selecionar outra categoria.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6">
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onSelect={setSelectedProduct}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>

            <EngravingGuide onOpenConsultant={() => setAiOpen(true)} />
          </>
        )}
      </main>

      <footer className="border-t border-[#E6E2DA] bg-white py-8 sm:py-10 pb-20 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display text-lg font-semibold text-[#141413]">
              {settings.storeName}
            </p>
            <p className="text-xs text-[#5C5953]">{settings.footerText}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs font-medium text-[#5C5953]">
            <button
              type="button"
              onClick={() => handleNavigateView('store', 'catalogo')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('store', 'gravacao')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Tipos de Gravação
            </button>
            <a
              href={directContactWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#156145] font-semibold"
            >
              WhatsApp da Loja
            </a>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="hover:text-[#141413] cursor-pointer"
            >
              Consultor IA
            </button>
          </div>
        </div>
      </footer>

      {activeView === 'store' && !cartOpen && !aiOpen && !selectedProduct && (
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          aria-label="Abrir Consultor IA"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#141413] hover:bg-[#2A2A28] text-white text-xs sm:text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#4ADE80]" />
          <span>Consultor IA</span>
        </button>
      )}

      <OfflineIndicator />

      <ProductModal
        product={selectedProduct}
        storeName={settings.storeName}
        whatsappNumber={settings.whatsappNumber}
        whatsappGreeting={settings.whatsappGreeting}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        storeName={settings.storeName}
        whatsappNumber={settings.whatsappNumber}
        whatsappGreeting={settings.whatsappGreeting}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
      />

      <AiConsultantDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        products={products}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StorefrontApp />
    </AuthProvider>
  );
}
