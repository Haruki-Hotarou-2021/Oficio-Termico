import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface NavbarProps {
  storeName: string;
  liveBannerText: string;
  showBanner: boolean;
  onDismissBanner: () => void;
  activeView: 'store' | 'admin';
  onNavigateView: (view: 'store' | 'admin', sectionId?: string) => void;
  onOpenConsultant: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({
  storeName,
  liveBannerText,
  showBanner,
  onDismissBanner,
  activeView,
  onNavigateView,
  onOpenConsultant,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileNav = (sectionId: string) => {
    setMobileMenuOpen(false);
    onNavigateView('store', sectionId);
  };

  return (
    <div className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E2DA]">
      {showBanner && liveBannerText && (
        <div className="bg-[#141413] text-[#FAF9F6] px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs flex items-center justify-between gap-2 sm:gap-3">
          <p className="truncate mx-auto text-center font-medium tracking-wide">
            {liveBannerText}
          </p>
          <button
            type="button"
            onClick={onDismissBanner}
            aria-label="Fechar aviso"
            className="text-[#FAF9F6]/70 hover:text-white p-1 shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8">
        <div className="flex items-center gap-2 min-w-0">
          {activeView === 'store' && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-9 h-9 rounded-lg border border-[#E6E2DA] bg-white text-[#141413] flex items-center justify-center shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateView('store', 'topo');
            }}
            className="font-display text-base sm:text-xl font-semibold tracking-tight text-[#141413] truncate text-left hover:text-[#156145] transition-colors cursor-pointer"
          >
            {storeName}
          </button>
        </div>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5953]"
        >
          <button
            type="button"
            onClick={() => onNavigateView('store', 'catalogo')}
            className={`whitespace-nowrap shrink-0 hover:text-[#141413] transition-colors cursor-pointer ${
              activeView === 'store' ? 'text-[#141413]' : ''
            }`}
          >
            Catálogo
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('store', 'gravacao')}
            className="whitespace-nowrap shrink-0 hover:text-[#141413] transition-colors cursor-pointer"
          >
            Gravação
          </button>
          <button
            type="button"
            onClick={onOpenConsultant}
            className="whitespace-nowrap shrink-0 hover:text-[#141413] transition-colors cursor-pointer"
          >
            Consultor IA
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {activeView === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigateView('store', 'topo')}
              className="md:hidden px-3 py-2 text-xs font-medium text-[#5C5953] hover:text-[#141413] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vitrine
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#156145] hover:bg-[#1B7A56] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Orçamento</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>
        </div>
      </header>

      {mobileMenuOpen && activeView === 'store' && (
        <nav
          aria-label="Menu móvel"
          className="md:hidden border-t border-[#E6E2DA] bg-white px-4 py-3 flex flex-col gap-1"
        >
          <button
            type="button"
            onClick={() => handleMobileNav('catalogo')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#141413] hover:bg-[#FAF9F6] cursor-pointer"
          >
            Catálogo
          </button>
          <button
            type="button"
            onClick={() => handleMobileNav('gravacao')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#141413] hover:bg-[#FAF9F6] cursor-pointer"
          >
            Tipos de Gravação
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenConsultant();
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#156145] hover:bg-[#FAF9F6] cursor-pointer"
          >
            Consultor IA
          </button>
        </nav>
      )}
    </div>
  );
}
