import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertOctagon, CheckCircle2, ShieldCheck } from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { EmptyState } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import { formatTimeWib } from '../utils/formatters';
import { getChecklistProgress } from '../utils/safetyComparison';

export function HasilVerifikasiPage() {
  const navigate = useNavigate();
  const { activeSession, completeVerificationSession, showToast } = useApp();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = 'Hasil Verifikasi | QR-SURGERY';
  }, []);

  const progress = activeSession ? getChecklistProgress(activeSession.checklist) : null;
  const isVerifiedComplete = Boolean(
    activeSession &&
      activeSession.dataComparison.isMatch &&
      activeSession.siteMatched &&
      progress?.isAllComplete
  );

  // SAFETY RULE: "Verifikasi Berhasil" ONLY appears if checklist 3/3 is complete & all checks passed!
  if (!activeSession || !isVerifiedComplete) {
    return (
      <MobileFrameLayout
        title="Hasil Verifikasi"
        showBack
        onBack={() => navigate('/beranda')}
        showBottomNav
      >
        <EmptyState
          icon={<AlertOctagon className="w-7 h-7 text-[var(--status-danger)]" aria-hidden="true" />}
          title="Verifikasi Belum Lengkap (Checklist < 3/3)"
          description="Status Verifikasi Berhasil hanya dapat ditampilkan apabila identitas cocok, lokasi operasi sesuai, dan seluruh checklist Sign In, Time Out, serta Sign Out telah selesai (3/3)."
          action={
            <button
              type="button"
              onClick={() =>
                navigate(activeSession ? '/verifikasi/checklist' : '/scan')
              }
              className="min-h-12 px-6 rounded-2xl med-gradient-btn text-white font-bold text-sm"
            >
              {activeSession ? 'Kembali ke Checklist' : 'Scan QR Pasien'}
            </button>
          }
        />
      </MobileFrameLayout>
    );
  }

  const { patientSnapshot: patient, checklist } = activeSession;

  const summaryItems = [
    {
      label: 'Identitas Pasien',
      detail: `${patient.nama} (${patient.noRM})`,
    },
    {
      label: 'Jenis Tindakan',
      detail: patient.rencanaOperasi,
    },
    {
      label: 'Lokasi Operasi',
      detail: `${patient.lokasiOperasi} ${activeSession.selectedSide}`,
    },
    {
      label: 'Persiapan Operasi (3/3)',
      detail: `Sign In (${formatTimeWib(checklist.sign_in.verifiedAt ?? '')}), Time Out (${formatTimeWib(checklist.time_out.verifiedAt ?? '')}), Sign Out (${formatTimeWib(checklist.sign_out.verifiedAt ?? '')})`,
    },
  ];

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await completeVerificationSession();
      showToast('Hasil verifikasi disimpan ke Riwayat.', 'success');
      navigate('/riwayat', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan hasil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileFrameLayout
      title="Hasil Verifikasi"
      showBack
      onBack={() => navigate('/verifikasi/checklist')}
      showBottomNav
    >
      <div className="flex flex-col items-center text-center space-y-5 pt-2">
        {/* Animated Checkmark */}
        <motion.div
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="relative flex items-center justify-center"
        >
          <div className="w-28 h-28 rounded-full bg-[var(--status-success-bg)] flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.12, type: 'spring', stiffness: 300 }}
              className="w-22 h-22 rounded-full bg-[var(--status-success)] text-white flex items-center justify-center shadow-[0_14px_30px_rgba(22,163,74,0.35)]"
            >
              <svg
                width="48"
                height="48"
                viewBox="0 0 48 48"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M11 25L20 34L37 16"
                  stroke="white"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, delay: 0.2 }}
                />
              </svg>
            </motion.div>
          </div>
        </motion.div>

        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[var(--status-success)]">
            Verifikasi Berhasil
          </h2>
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            Semua data sesuai dengan rencana operasi.
          </p>
        </div>

        {/* Summary Card */}
        <section className="w-full med-card-muted rounded-[22px] p-4 space-y-3 text-left">
          {summaryItems.map((item) => (
            <div key={item.label} className="flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 text-[var(--status-success)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  {item.label}
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}

          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-2 text-[11px] font-semibold text-[var(--brand-accent-text)]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Petugas Penanggung Jawab: {activeSession.startedByName} (NIP.{' '}
              {activeSession.startedByNip})
            </span>
          </div>
        </section>

        <button
          type="button"
          disabled={saving}
          onClick={handleFinish}
          className="med-btn w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-base hover:brightness-110 transition disabled:opacity-60"
        >
          {saving ? 'Menyimpan Riwayat...' : 'Selesai'}
        </button>
      </div>
    </MobileFrameLayout>
  );
}
