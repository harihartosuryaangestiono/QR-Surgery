import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertOctagon, CheckCircle2, HelpCircle } from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { AnatomyBodyIllustration } from '../components/illustrations/MedicalIllustrations';
import { EmptyState } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import type { SisiOperasi } from '../types/domain';
import { compareSurgicalSide } from '../utils/safetyComparison';

export function VerifikasiLokasiPage() {
  const navigate = useNavigate();
  const { activeSession, selectSurgicalSide } = useApp();

  useEffect(() => {
    document.title = 'Verifikasi Lokasi Operasi | QR-SURGERY';
  }, []);

  if (!activeSession || !activeSession.dataComparison.isMatch) {
    return (
      <MobileFrameLayout
        title="Verifikasi Lokasi Operasi"
        showBack
        onBack={() => navigate('/beranda')}
      >
        <EmptyState
          icon={<AlertOctagon className="w-7 h-7" aria-hidden="true" />}
          title="Verifikasi Lokasi Belum Dapat Dilakukan"
          description="Pastikan pasien telah dipindai dan data pasien cocok dengan rencana operasi terlebih dahulu."
          action={
            <button
              type="button"
              onClick={() => navigate('/scan')}
              className="min-h-12 px-6 rounded-2xl med-gradient-btn text-white font-bold text-sm"
            >
              Scan QR Pasien
            </button>
          }
        />
      </MobileFrameLayout>
    );
  }

  const patient = activeSession.patientSnapshot;
  const expectedSide = activeSession.planSnapshot?.sisi ?? patient.sisi;
  const selectedSide = activeSession.selectedSide;
  const sideEval = compareSurgicalSide(selectedSide, expectedSide);

  const sideOptions: SisiOperasi[] =
    expectedSide === 'Tengah' ? ['Kiri', 'Tengah', 'Kanan'] : ['Kiri', 'Kanan'];

  const handleSelectSide = async (side: SisiOperasi) => {
    await selectSurgicalSide(side);
  };

  return (
    <MobileFrameLayout
      title="Verifikasi Lokasi Operasi"
      showBack
      onBack={() => navigate('/verifikasi/pasien')}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {/* Patient Target Badge */}
        <div className="med-card-muted rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
          <div>
            <p className="font-extrabold text-[var(--text-primary)]">{patient.nama}</p>
            <p className="text-[var(--text-secondary)]">
              Persetujuan: {patient.rencanaOperasi} •{' '}
              <strong>
                {patient.lokasiOperasi} {expectedSide}
              </strong>
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl med-card font-bold text-[var(--brand-accent-text)] shrink-0">
            {patient.noRM}
          </span>
        </div>

        {/* Interactive Body Illustration */}
        <div className="med-card rounded-[24px] p-4 flex flex-col items-center">
          <AnatomyBodyIllustration
            lokasi={patient.lokasiOperasi}
            selectedSide={selectedSide}
            expectedSide={expectedSide}
          />
        </div>

        {/* Side Selector (Starts Empty!) */}
        <fieldset className="space-y-2.5">
          <legend className="text-center w-full text-base font-extrabold text-[var(--brand-accent-text)]">
            Lokasi Operasi (Tampak Belakang — Pilih Sisi)
          </legend>

          <div
            className={`grid gap-3 ${
              sideOptions.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {sideOptions.map((side) => {
              const isSelected = selectedSide === side;
              const isSelectedMismatch = isSelected && sideEval.status === 'mismatch';
              return (
                <button
                  key={side}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectSide(side)}
                  className={`min-h-12 rounded-2xl font-bold text-sm border transition active:scale-[0.98] ${
                    isSelectedMismatch
                      ? 'bg-[var(--status-danger)] text-white border-transparent shadow-lg'
                      : isSelected
                        ? 'med-gradient-btn text-white border-transparent'
                        : 'med-card text-[var(--text-primary)] hover:border-[var(--brand-primary)]'
                  }`}
                >
                  {side}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Computed Comparison Status */}
        {sideEval.status === 'unselected' ? (
          <div
            role="status"
            className="p-4 rounded-2xl med-card-muted flex items-center gap-3 text-xs font-semibold text-[var(--text-secondary)]"
          >
            <HelpCircle className="w-6 h-6 text-[var(--brand-primary)] shrink-0" aria-hidden="true" />
            <span>{sideEval.message}</span>
          </div>
        ) : sideEval.status === 'match' ? (
          <div
            role="status"
            className="p-4 rounded-2xl bg-[var(--status-success-bg)] border border-green-400/50 flex items-center gap-3 text-[var(--status-success-text)]"
          >
            <CheckCircle2
              className="w-7 h-7 text-[var(--status-success)] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-extrabold">{sideEval.message}</p>
              <p className="text-xs opacity-90">
                Terverifikasi oleh {activeSession.siteVerifiedByName}
              </p>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-[var(--status-danger-bg)] border border-red-400/60 flex items-start gap-3 text-[var(--status-danger-text)]"
          >
            <AlertOctagon
              className="w-7 h-7 text-[var(--status-danger)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-extrabold">Sisi Operasi Tidak Sesuai!</p>
              <p className="text-xs leading-relaxed">{sideEval.message}</p>
            </div>
          </div>
        )}

        {/* Continue Button */}
        <button
          type="button"
          disabled={sideEval.status !== 'match'}
          onClick={() => navigate('/verifikasi/checklist')}
          className="med-btn w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
        >
          {sideEval.status === 'match'
            ? 'Lanjut'
            : sideEval.status === 'mismatch'
              ? 'Lanjut Diblokir (Sisi Tidak Cocok)'
              : 'Pilih Sisi Operasi Terlebih Dahulu'}
        </button>
      </motion.div>
    </MobileFrameLayout>
  );
}
