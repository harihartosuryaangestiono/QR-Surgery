import React from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AlertOctagon, Home, RefreshCw } from 'lucide-react';
import { MobileFrameLayout } from './components/layout/MobileFrameLayout';
import { BrandLogoSvg } from './components/illustrations/MedicalIllustrations';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { BerandaPage } from './pages/BerandaPage';
import { ChecklistKeselamatanPage } from './pages/ChecklistKeselamatanPage';
import { DataPasienScanPage } from './pages/DataPasienScanPage';
import { HasilVerifikasiPage } from './pages/HasilVerifikasiPage';
import { LoginPage } from './pages/LoginPage';
import { PasienPage } from './pages/PasienPage';
import { ProfilPage } from './pages/ProfilPage';
import { RiwayatPage } from './pages/RiwayatPage';
import { ScanQrPage } from './pages/ScanQrPage';
import { SplashPage } from './pages/SplashPage';
import { VerifikasiLokasiPage } from './pages/VerifikasiLokasiPage';

const PENDING_REDIRECT_KEY = 'qr-surgery-pending-redirect';

function savePendingRedirect(path: string) {
  try {
    if (path && path.startsWith('/') && !path.startsWith('/login')) {
      sessionStorage.setItem(PENDING_REDIRECT_KEY, path);
    }
  } catch {
    // Ignore storage restriction on Safari private mode
  }
}

function consumePendingRedirect(queryRedirect: string | null): string {
  let target = queryRedirect;
  if (!target) {
    try {
      target = sessionStorage.getItem(PENDING_REDIRECT_KEY);
    } catch {
      target = null;
    }
  }
  try {
    sessionStorage.removeItem(PENDING_REDIRECT_KEY);
  } catch {
    // Ignore
  }
  if (target && target.startsWith('/') && !target.startsWith('/login')) {
    return target;
  }
  return '/beranda';
}

function BootLoadingScreen() {
  return (
    <MobileFrameLayout noPadding>
      <div className="min-h-dvh sm:min-h-[820px] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="p-4 rounded-3xl med-card">
          <BrandLogoSvg size={72} />
        </div>
        <div
          role="progressbar"
          aria-label="Memeriksa sesi petugas"
          className="w-8 h-8 rounded-full border-[3px] border-[#3B5BDB]/25 border-t-[#3B5BDB] animate-spin"
        />
        <p className="text-sm font-bold text-[var(--text-secondary)]">
          Memeriksa sesi & menyiapkan data...
        </p>
      </div>
    </MobileFrameLayout>
  );
}

function BootErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <MobileFrameLayout title="Kendala Konfigurasi / Koneksi">
      <div className="pt-8">
        <div className="med-card rounded-[24px] p-6 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-center justify-center">
            <AlertOctagon className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Aplikasi Tidak Dapat Terhubung
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{message}</p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="w-full min-h-12 px-5 rounded-2xl med-gradient-btn text-white font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.assign('/beranda')}
              className="w-full min-h-12 px-5 rounded-2xl med-card font-bold text-sm text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    </MobileFrameLayout>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isBooting, bootError, retryBoot } = useApp();
  const location = useLocation();

  if (isBooting) {
    return <BootLoadingScreen />;
  }
  if (bootError) {
    return <BootErrorScreen message={bootError} onRetry={retryBoot} />;
  }
  if (!user) {
    const target = `${location.pathname}${location.search}`;
    savePendingRedirect(target);
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />;
  }
  return <>{children}</>;
}

function LoginRouteGuard() {
  const { user, isBooting, bootError, retryBoot } = useApp();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  if (redirect) {
    savePendingRedirect(redirect);
  }

  if (isBooting) {
    return <BootLoadingScreen />;
  }
  if (bootError) {
    return <BootErrorScreen message={bootError} onRetry={retryBoot} />;
  }
  if (user) {
    const dest = consumePendingRedirect(redirect);
    return <Navigate to={dest} replace />;
  }
  return <LoginPage />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<SplashPage />} />
      <Route path="/splash" element={<SplashPage />} />
      <Route path="/login" element={<LoginRouteGuard />} />

      {/* Direct QR deep-link route: https://<domain>/p/<id-acak> */}
      <Route
        path="/p/:qrId"
        element={
          <ProtectedRoute>
            <DataPasienScanPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/beranda"
        element={
          <ProtectedRoute>
            <BerandaPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <PasienPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pasien"
        element={
          <ProtectedRoute>
            <PasienPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scan"
        element={
          <ProtectedRoute>
            <ScanQrPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verifikasi/pasien"
        element={
          <ProtectedRoute>
            <DataPasienScanPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verifikasi/lokasi"
        element={
          <ProtectedRoute>
            <VerifikasiLokasiPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verifikasi/checklist"
        element={
          <ProtectedRoute>
            <ChecklistKeselamatanPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verifikasi/hasil"
        element={
          <ProtectedRoute>
            <HasilVerifikasiPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/riwayat"
        element={
          <ProtectedRoute>
            <RiwayatPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profil"
        element={
          <ProtectedRoute>
            <ProfilPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AppProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
