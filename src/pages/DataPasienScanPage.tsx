import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  CheckCircle2,
  Home,
  MapPin,
  RefreshCw,
  Stethoscope,
  Wrench,
  XCircle,
} from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { AvatarIllustration } from '../components/illustrations/MedicalIllustrations';
import { EmptyState, SkeletonCard } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import { formatBirthDateIndo, formatDateTimeCompact } from '../utils/formatters';

export function DataPasienScanPage() {
  const navigate = useNavigate();
  const { qrId } = useParams<{ qrId?: string }>();
  const {
    user,
    isBooting,
    activeSession,
    loadPatientVerificationByQrId,
    clearActiveSession,
  } = useApp();

  const [loading, setLoading] = useState(Boolean(qrId));
  const [loadedQrId, setLoadedQrId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    document.title = 'Data Pasien | QR-SURGERY';
  }, []);

  useEffect(() => {
    if (!qrId) return;
    // Wait until login session finishes loading before fetching patient data
    if (isBooting || !user) return;

    let active = true;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        await loadPatientVerificationByQrId(qrId);
        if (active) {
          setLoadedQrId(qrId);
        }
      } catch (err) {
        console.error('[QR-SURGERY DataPasienScanPage] Load patient error:', err);
        if (active) {
          setLoadedQrId(qrId);
          setLoadError(
            err instanceof Error ? err.message : 'Pasien tidak ditemukan'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [qrId, user, isBooting, retryCount, loadPatientVerificationByQrId]);

  const waitingForQrLoad = Boolean(qrId) && (isBooting || !user || loading || loadedQrId !== qrId);

  if (waitingForQrLoad) {
    return (
      <MobileFrameLayout title="Data Pasien" showBack onBack={() => navigate('/scan')}>
        <div className="space-y-4 pt-2" role="status" aria-live="polite">
          <p className="text-xs font-bold text-center text-[var(--text-secondary)]">
            Memuat data pasien dari QR Code...
          </p>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </div>
      </MobileFrameLayout>
    );
  }

  if (qrId && loadError) {
    const isNotFound = loadError === 'Pasien tidak ditemukan';
    return (
      <MobileFrameLayout title="Data Pasien" showBack onBack={() => navigate('/beranda')}>
        <EmptyState
          icon={<AlertOctagon className="w-7 h-7 text-[var(--status-danger)]" aria-hidden="true" />}
          title={isNotFound ? 'Pasien tidak ditemukan' : 'Gagal Memuat Data Pasien'}
          description={
            isNotFound
              ? 'ID QR Code tidak terdaftar pada database pasien QR-SURGERY.'
              : loadError
          }
          action={
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="w-full min-h-12 px-6 rounded-2xl med-gradient-btn text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Coba lagi</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/beranda')}
                className="w-full min-h-12 px-6 rounded-2xl med-card font-bold text-sm text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>Ke Beranda</span>
              </button>
            </div>
          }
        />
      </MobileFrameLayout>
    );
  }

  if (!activeSession || !activeSession.patientSnapshot) {
    return (
      <MobileFrameLayout title="Data Pasien" showBack onBack={() => navigate('/beranda')}>
        <EmptyState
          icon={<AlertOctagon className="w-7 h-7" aria-hidden="true" />}
          title="Belum Ada Pasien Dipindai"
          description="Pindai QR Code pada gelang pasien terlebih dahulu untuk memulai verifikasi keselamatan operasi."
          action={
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/scan')}
                className="w-full min-h-12 px-6 rounded-2xl med-gradient-btn text-white font-bold text-sm"
              >
                Buka Pemindai QR
              </button>
              <button
                type="button"
                onClick={() => navigate('/beranda')}
                className="w-full min-h-12 px-6 rounded-2xl med-card font-bold text-sm text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>Ke Beranda</span>
              </button>
            </div>
          }
        />
      </MobileFrameLayout>
    );
  }

  const { patientSnapshot: patient, planSnapshot: plan, dataComparison } = activeSession;
  const isMatch = Boolean(dataComparison?.isMatch);
  const diffs = dataComparison?.diffs ?? [];

  return (
    <MobileFrameLayout title="Data Pasien" showBack onBack={() => navigate('/scan')}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {/* Patient Header */}
        <div className="flex flex-col items-center text-center gap-2 pt-1">
          <AvatarIllustration avatar={patient.avatar} name={patient.nama} size={84} />
          <div>
            <h2 className="text-lg font-extrabold text-[var(--brand-accent-text)]">
              {patient.nama}
            </h2>
            <p className="text-xs font-bold text-[var(--text-secondary)]">
              No. RM : {patient.noRM} • Tgl Lahir : {formatBirthDateIndo(patient.tanggalLahir)}
            </p>
            <p className="text-[11px] font-semibold text-[var(--text-muted)] mt-0.5">
              Ruang: {patient.ruangRawat} • Dipindai {formatDateTimeCompact(activeSession.startedAt)}
            </p>
          </div>
        </div>

        {/* Clinical Summary Card */}
        <section className="med-card-muted rounded-[22px] p-4 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl med-card flex items-center justify-center text-[var(--brand-primary)] shrink-0">
              <Stethoscope className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--brand-accent-text)]">Diagnosis</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {patient.diagnosis}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl med-card flex items-center justify-center text-[var(--brand-primary)] shrink-0">
              <Wrench className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--brand-accent-text)]">Tindakan</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {patient.rencanaOperasi}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl med-card flex items-center justify-center text-[var(--brand-primary)] shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--brand-accent-text)]">Lokasi Operasi</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {patient.lokasiOperasi}{' '}
                {patient.sisi !== 'Tengah' ? patient.sisi.toLowerCase() : '(Tengah / Bilateral)'}
              </p>
            </div>
          </div>
        </section>

        {/* Live Data Comparison Table against Surgical Plan */}
        {plan && diffs.length > 0 ? (
          <section className="med-card rounded-[20px] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                Perbandingan Rencana Operasi
              </h3>
              <span className="text-[11px] font-bold text-[var(--brand-accent-text)]">
                {plan.ruangOK} • {plan.jadwalOperasi}
              </span>
            </div>
            <ul className="space-y-1.5 list-none p-0 m-0 text-xs">
              {diffs.map((diff) => (
                <li
                  key={diff.field}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl ${
                    diff.matched
                      ? 'bg-[var(--status-success-bg)]/60 text-[var(--text-primary)]'
                      : 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] font-bold'
                  }`}
                >
                  <span className="font-semibold">{diff.label}</span>
                  <span className="inline-flex items-center gap-1 text-right">
                    {diff.matched ? (
                      <>
                        <span>{diff.planValue}</span>
                        <CheckCircle2
                          className="w-4 h-4 text-[var(--status-success)] shrink-0"
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <>
                        <span>
                          Gelang: {diff.patientValue} ≠ Rencana: {diff.planValue}
                        </span>
                        <XCircle
                          className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Status Banner */}
        {isMatch ? (
          <div
            role="status"
            className="p-4 rounded-2xl bg-[var(--status-success-bg)] border border-green-400/50 flex items-center gap-3 text-[var(--status-success-text)]"
          >
            <CheckCircle2
              className="w-7 h-7 shrink-0 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-extrabold">Data Sesuai Dengan Rencana Operasi</p>
              <p className="text-xs opacity-90">
                Seluruh parameter identitas & jadwal operasi terkonfirmasi cocok.
              </p>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-[var(--status-danger-bg)] border border-red-400/60 flex items-start gap-3 text-[var(--status-danger-text)]"
          >
            <AlertOctagon
              className="w-7 h-7 shrink-0 text-[var(--status-danger)] mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-extrabold">
                PERINGATAN: Data Tidak Sesuai Rencana Operasi!
              </p>
              <p className="text-xs leading-relaxed">
                {dataComparison?.reason ??
                  'Terdapat perbedaan antara data pasien dan rencana operasi. Tombol Lanjut diblokir demi keselamatan.'}
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={!isMatch}
            onClick={() => navigate('/verifikasi/lokasi')}
            className="med-btn w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
          >
            {isMatch ? 'Lanjut' : 'Lanjut Diblokir (Data Tidak Cocok)'}
          </button>

          {!isMatch ? (
            <button
              type="button"
              onClick={async () => {
                await clearActiveSession();
                navigate('/scan', { replace: true });
              }}
              className="w-full min-h-12 rounded-2xl med-card text-sm font-bold text-[var(--brand-accent-text)]"
            >
              Pindai Ulang Gelang Pasien
            </button>
          ) : null}
        </div>
      </motion.div>
    </MobileFrameLayout>
  );
}
