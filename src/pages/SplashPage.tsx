import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { BrandLogoSvg } from '../components/illustrations/MedicalIllustrations';
import { useApp } from '../context/AppContext';

export function SplashPage() {
  const navigate = useNavigate();
  const { user, isBooting } = useApp();

  useEffect(() => {
    if (isBooting) return;
    const timer = window.setTimeout(() => {
      navigate(user ? '/beranda' : '/login', { replace: true });
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [isBooting, user, navigate]);

  return (
    <MobileFrameLayout noPadding>
      <div className="min-h-dvh sm:min-h-[820px] flex flex-col items-center justify-between px-6 py-12 text-center bg-gradient-to-b from-[#FFFFFF] via-[#F5F7FF] to-[#2B4AC7] dark:from-[#0B1120] dark:via-[#111C38] dark:to-[#1E3A8A]">
        <div className="h-6" />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="flex flex-col items-center gap-5"
        >
          <div className="p-5 rounded-[28px] med-card shadow-xl border border-[#3B5BDB]/20">
            <BrandLogoSvg size={96} />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#1E3A8A] dark:text-white">
              QR-SURGERY
            </h1>
            <p className="text-base font-bold tracking-wide text-[#3B5BDB] dark:text-blue-300">
              Scan - Verify - Safe
            </p>
          </div>

          <p className="text-sm font-semibold text-[#1E3A8A]/85 dark:text-blue-100/90 max-w-[260px] leading-relaxed">
            Pastikan pasien, tindakan, dan lokasi operasi dengan QR Code
          </p>
        </motion.div>

        <div className="flex flex-col items-center gap-3 pb-4">
          <div
            role="progressbar"
            aria-label="Memuat aplikasi"
            className="w-10 h-10 rounded-full border-[3.5px] border-white/30 border-t-white animate-spin"
          />
          <p className="text-sm font-semibold text-white">Memuat aplikasi...</p>
          <button
            type="button"
            onClick={() => navigate(user ? '/beranda' : '/login', { replace: true })}
            className="text-xs font-semibold text-white/80 underline underline-offset-4 hover:text-white mt-1"
          >
            Lanjutkan sekarang
          </button>
        </div>
      </div>
    </MobileFrameLayout>
  );
}
