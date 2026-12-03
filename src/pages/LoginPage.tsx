import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Eye, EyeOff, Lock, Mail, QrCode, ShieldAlert } from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import {
  BrandLogoSvg,
  HospitalSkylineIllustration,
} from '../components/illustrations/MedicalIllustrations';
import { NativeDialog } from '../components/ui/NativeDialog';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect');
  const { login, requestPasswordReset, supabaseReady, showToast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    document.title = 'Masuk ke Akun | QR-SURGERY';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      const profile = await login(email, password);
      showToast(`Selamat bertugas, ${profile.nama}!`, 'success');
      let pending: string | null = redirectTarget;
      if (!pending) {
        try {
          pending = sessionStorage.getItem('qr-surgery-pending-redirect');
        } catch {
          pending = null;
        }
      }
      try {
        sessionStorage.removeItem('qr-surgery-pending-redirect');
      } catch {
        // ignore
      }
      if (pending && pending.startsWith('/') && !pending.startsWith('/login')) {
        navigate(pending, { replace: true });
      } else {
        navigate('/beranda', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setSendingReset(true);
    try {
      await requestPasswordReset(resetEmail);
      showToast('Tautan reset password telah dikirim ke email Anda.', 'success');
      setForgotOpen(false);
      setResetEmail('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim email reset.', 'error');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <MobileFrameLayout noPadding>
      <div className="min-h-dvh sm:min-h-[820px] flex flex-col justify-between relative overflow-hidden px-5 pt-8 pb-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative z-10 flex flex-col items-center w-full"
        >
          {/* Logo Header */}
          <div className="p-3 rounded-2xl med-card mb-2">
            <BrandLogoSvg size={64} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--brand-accent-text)]">
            QR-SURGERY
          </h1>
          <p className="text-sm font-semibold text-[var(--text-secondary)] mt-1 mb-5">
            Masuk ke Akun Petugas
          </p>

          {!supabaseReady ? (
            <div
              role="alert"
              className="w-full mb-4 p-3.5 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] text-xs font-semibold flex items-start gap-2.5 border border-red-300/50"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Konfigurasi Supabase belum diisi. Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> pada file <code>.env.local</code>.
              </span>
            </div>
          ) : null}

          {redirectTarget ? (
            <div
              role="status"
              className="w-full mb-4 p-3.5 rounded-2xl med-card-muted border-[var(--brand-primary)]/40 text-xs font-semibold text-[var(--brand-accent-text)] flex items-start gap-2.5"
            >
              <QrCode className="w-4 h-4 shrink-0 mt-0.5 text-[var(--brand-primary)]" aria-hidden="true" />
              <span>
                Silakan masuk terlebih dahulu untuk membuka profil pasien dari QR Code yang dipindai.
              </span>
            </div>
          ) : null}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="w-full space-y-3.5" noValidate>
            {errorMsg ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] text-xs font-semibold border border-red-300/50"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-[var(--text-secondary)] px-1"
              >
                Email Petugas
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="w-5 h-5 text-[var(--brand-primary)] absolute left-4 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="nama@rumahsakit.id"
                  className="med-input w-full rounded-2xl pl-12 pr-4 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-[var(--text-secondary)] px-1"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="w-5 h-5 text-[var(--brand-primary)] absolute left-4 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Masukkan password"
                  className="med-input w-full rounded-2xl pl-12 pr-14 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-1.5 w-11 h-11 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--brand-primary)] transition"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !supabaseReady}
              className="med-btn w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-base hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50"
            >
              {submitting ? 'Memeriksa Autentikasi...' : 'Login'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setResetEmail(email);
              setForgotOpen(true);
            }}
            className="mt-4 min-h-10 px-3 text-xs font-bold text-[var(--brand-accent-text)] hover:underline underline-offset-4"
          >
            Lupa Password?
          </button>

          <p className="mt-3 text-[11px] text-center text-[var(--text-muted)] max-w-[280px] leading-relaxed">
            Akses akun dikelola oleh Admin Instalasi Bedah Sentral melalui Supabase Authentication.
          </p>
        </motion.div>

        {/* Bottom Skyline Illustration */}
        <div className="relative z-0 -mx-5 -mb-4 mt-2">
          <HospitalSkylineIllustration />
        </div>
      </div>

      {/* Dialog: Forgot Password */}
      <NativeDialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password Petugas"
      >
        <form onSubmit={handleSendReset} className="space-y-3.5 text-sm">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Masukkan email petugas terdaftar. Sistem akan mengirimkan tautan pemulihan password ke kotak masuk Anda.
          </p>
          <div>
            <label htmlFor="reset-email" className="block text-xs font-bold mb-1">
              Email Petugas
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="nama@rumahsakit.id"
              className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
            />
          </div>
          <button
            type="submit"
            disabled={sendingReset || !supabaseReady}
            className="w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-sm disabled:opacity-50"
          >
            {sendingReset ? 'Mengirim...' : 'Kirim Tautan Reset'}
          </button>
        </form>
      </NativeDialog>
    </MobileFrameLayout>
  );
}
