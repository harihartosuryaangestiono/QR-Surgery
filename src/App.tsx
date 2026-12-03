import React from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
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

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isBooting } = useApp();
  const location = useLocation();

  if (isBooting) {
    return <SplashPage />;
  }
  if (!user) {
    const target = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />;
  }
  return <>{children}</>;
}

function LoginRouteGuard() {
  const { user, isBooting } = useApp();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  if (isBooting) {
    return <SplashPage />;
  }
  if (user) {
    const dest = redirect && redirect.startsWith('/') ? redirect : '/beranda';
    return <Navigate to={dest} replace />;
  }
  return <LoginPage />;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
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
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
