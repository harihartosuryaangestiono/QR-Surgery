import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Download,
  History,
  Home,
  User,
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface MobileFrameLayoutProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  showBottomNav?: boolean;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  noPadding?: boolean;
  /** 'mobile' keeps a phone-width frame centered on desktop; 'responsive' expands cleanly on laptop/desktop for Admin */
  layoutMode?: 'mobile' | 'responsive';
}

export function MobileFrameLayout({
  title,
  showBack = false,
  onBack,
  showBottomNav = false,
  headerRight,
  children,
  noPadding = false,
  layoutMode = 'mobile',
}: MobileFrameLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { toastMessage, user } = useApp();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissInstall, setDismissInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const result = await installEvent.userChoice;
    if (result.outcome === 'accepted') {
      setInstallEvent(null);
    }
  };

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  const isResponsive = layoutMode === 'responsive';

  return (
    <div className="min-h-dvh w-full flex justify-center sm:py-6 sm:px-4">
      <div
        className={`w-full app-shell-bg flex flex-col overflow-hidden relative ${
          isResponsive
            ? 'max-w-[430px] md:max-w-5xl min-h-dvh md:min-h-[820px] sm:rounded-[30px] sm:border sm:border-[var(--border-subtle)] sm:shadow-[0_25px_70px_-15px_rgba(15,23,42,0.35)]'
            : 'max-w-[430px] min-h-dvh sm:min-h-[820px] sm:max-h-[900px] sm:rounded-[34px] sm:border-[5px] sm:border-[#1E293B]/85 sm:shadow-[0_25px_70px_-15px_rgba(15,23,42,0.45)]'
        }`}
      >
        {/* Top App Bar */}
        {title || showBack || headerRight ? (
          <header className="shrink-0 px-4 md:px-6 pt-4 pb-3 flex items-center justify-between gap-2 bg-[var(--bg-app)]/90 backdrop-blur-md z-20 border-b border-[var(--border-subtle)]/60">
            <div className="flex items-center gap-2 min-w-[44px]">
              {showBack ? (
                <button
                  type="button"
                  onClick={handleBackClick}
                  aria-label="Kembali"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-2xl text-[var(--brand-accent-text)] hover:bg-[var(--bg-card-muted)] transition"
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            {title ? (
              <h1 className="text-base md:text-lg font-bold text-[var(--brand-accent-text)] text-center truncate">
                {title}
              </h1>
            ) : (
              <span />
            )}
            <div className="min-w-[44px] flex items-center justify-end">{headerRight ?? null}</div>
          </header>
        ) : null}

        {/* PWA Install Prompt Strip */}
        {installEvent && !dismissInstall ? (
          <div className="mx-4 mt-2 mb-1 p-3 rounded-2xl med-card flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Download className="w-4 h-4 text-[var(--brand-primary)] shrink-0" aria-hidden="true" />
              <span className="font-semibold truncate">Pasang QR-SURGERY di layar utama</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallPwa}
                className="px-3 py-1.5 rounded-xl bg-[var(--brand-primary)] text-white font-semibold"
              >
                Pasang
              </button>
              <button
                type="button"
                onClick={() => setDismissInstall(true)}
                className="px-2 py-1.5 text-[var(--text-muted)] font-medium"
                aria-label="Tutup banner pasang aplikasi"
              >
                Nanti
              </button>
            </div>
          </div>
        ) : null}

        {/* Main Scrollable Content */}
        <main
          id="main-content"
          className={`flex-1 overflow-y-auto ${noPadding ? '' : 'px-4 md:px-6 pb-6 pt-3'} ${
            showBottomNav ? 'pb-24' : ''
          }`}
        >
          {children}
        </main>

        {/* Live Toast Banner */}
        <div
          aria-live="polite"
          className="pointer-events-none fixed sm:absolute bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[390px] z-40 flex justify-center"
        >
          {toastMessage ? (
            <div
              role="status"
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold border ${
                toastMessage.tone === 'error'
                  ? 'bg-[var(--status-danger)] text-white border-red-400/40'
                  : toastMessage.tone === 'success'
                    ? 'bg-[var(--status-success)] text-white border-green-400/40'
                    : 'bg-[#1E3A8A] text-white border-blue-400/40'
              }`}
            >
              {toastMessage.tone === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : toastMessage.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{toastMessage.text}</span>
            </div>
          ) : null}
        </div>

        {/* Bottom Navigation Bar */}
        {showBottomNav ? (
          <nav
            aria-label="Navigasi utama"
            className="shrink-0 absolute bottom-0 inset-x-0 bg-[var(--brand-navy)] text-white px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] rounded-t-[24px] shadow-[0_-10px_30px_rgba(30,58,138,0.28)] z-30"
          >
            <ul
              className={`grid gap-2 list-none m-0 p-0 ${
                user?.role === 'admin' ? 'grid-cols-4' : 'grid-cols-3'
              }`}
            >
              {[
                { to: '/beranda', label: 'Beranda', icon: Home },
                ...(user?.role === 'admin'
                  ? [{ to: '/admin', label: 'Admin', icon: ShieldPlus }]
                  : []),
                { to: '/riwayat', label: 'Riwayat', icon: History },
                { to: '/profil', label: 'Profil', icon: User },
              ].map((tab) => {
                const active = location.pathname.startsWith(tab.to);
                const Icon = tab.icon;
                return (
                  <li key={tab.to}>
                    <button
                      type="button"
                      onClick={() => navigate(tab.to)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-12 flex flex-col items-center justify-center gap-1 rounded-2xl transition-all ${
                        active
                          ? 'bg-white/18 text-white font-bold'
                          : 'text-blue-100/75 hover:text-white hover:bg-white/10 font-medium'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                      <span className="text-[11px] leading-none">{tab.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
