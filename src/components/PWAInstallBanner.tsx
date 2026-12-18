import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  storeName: string;
}

export function PWAInstallBanner({ storeName }: PWAInstallBannerProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const result = await install();
        if (result === 'accepted') {
          setDismissed(true);
        }
      } finally {
        setInstalling(false);
      }
      return;
    }

    setShowInstructions((prev) => !prev);
  };

  return (
    <aside
      role="region"
      aria-label="Notificação de instalação do aplicativo"
      className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50 w-[calc(100vw-1.5rem)] max-w-[356px] bg-white border border-[#E6E2DA] rounded-2xl shadow-xl p-4 space-y-3"
    >
      <div className="flex items-start gap-3">
        <img
          src="/pwa-192x192.png"
          alt={storeName}
          className="w-11 h-11 rounded-xl border border-[#E6E2DA] shrink-0 object-cover"
        />

        <div className="flex-1 min-w-0 pr-1">
          <h2 className="text-sm font-semibold text-[#141413] leading-snug">
            Instalar aplicativo
          </h2>
          <p className="text-xs text-[#5C5953] leading-relaxed mt-0.5">
            Deseja instalar o app da <strong className="text-[#141413]">{storeName}</strong> no seu dispositivo?
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Recusar instalação do aplicativo"
          title="Recusar"
          className="w-7 h-7 rounded-lg text-[#5C5953] hover:text-[#141413] hover:bg-[#F2F0EC] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {showInstructions && (
        <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E6E2DA] text-xs text-[#5C5953] leading-relaxed">
          {isIOS ? (
            <p className="flex items-start gap-1.5">
              <Share className="w-3.5 h-3.5 text-[#156145] shrink-0 mt-0.5" />
              <span>
                No Safari, toque em <strong className="text-[#141413]">Compartilhar</strong> e depois em{' '}
                <strong className="text-[#141413]">Adicionar à Tela de Início</strong>.
              </span>
            </p>
          ) : (
            <p>
              Use o ícone <strong className="text-[#141413]">Instalar aplicativo</strong> na barra do navegador ou no menu (<strong className="text-[#141413]">⋮</strong>) para adicionar à tela inicial.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="px-3 py-2 rounded-lg text-xs font-medium text-[#5C5953] hover:text-[#141413] hover:bg-[#F2F0EC] transition-colors cursor-pointer"
        >
          Agora não
        </button>
        <button
          type="button"
          disabled={installing}
          onClick={handleInstallClick}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#156145] hover:bg-[#1B7A56] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{installing ? 'Instalando...' : 'Instalar'}</span>
        </button>
      </div>
    </aside>
  );
}

export function OfflineIndicator() {
  const { isOnline } = usePWAInstall();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-[#141413] text-[#FAF9F6] border border-[#2A2A28] px-3.5 py-2 text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#A86434] shrink-0" />
      <span>Modo offline — exibindo catálogo em cache</span>
    </div>
  );
}
