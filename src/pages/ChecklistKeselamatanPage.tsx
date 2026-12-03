import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  ChevronDown,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { EmptyState } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import type { ChecklistPhaseId } from '../types/domain';
import { formatTimeWib } from '../utils/formatters';
import { getChecklistProgress } from '../utils/safetyComparison';

const PHASE_ORDER: ChecklistPhaseId[] = ['sign_in', 'time_out', 'sign_out'];

export function ChecklistKeselamatanPage() {
  const navigate = useNavigate();
  const {
    activeSession,
    toggleChecklistItem,
    confirmChecklistPhase,
    showToast,
  } = useApp();

  const [expandedPhase, setExpandedPhase] = useState<ChecklistPhaseId>(() => {
    if (!activeSession) return 'sign_in';
    if (!activeSession.checklist.sign_in.completed) return 'sign_in';
    if (!activeSession.checklist.time_out.completed) return 'time_out';
    return 'sign_out';
  });

  useEffect(() => {
    document.title = 'Checklist Keselamatan | QR-SURGERY';
  }, []);

  if (!activeSession || !activeSession.dataComparison.isMatch || !activeSession.siteMatched) {
    return (
      <MobileFrameLayout
        title="Checklist Keselamatan"
        showBack
        onBack={() => navigate('/beranda')}
      >
        <EmptyState
          icon={<AlertOctagon className="w-7 h-7" aria-hidden="true" />}
          title="Tahap Sebelumnya Belum Lengkap"
          description="Selesaikan pemindaian QR dan verifikasi lokasi operasi yang sesuai terlebih dahulu sebelum mengisi Checklist Keselamatan."
          action={
            <button
              type="button"
              onClick={() =>
                navigate(activeSession ? '/verifikasi/lokasi' : '/scan')
              }
              className="min-h-12 px-6 rounded-2xl med-gradient-btn text-white font-bold text-sm"
            >
              {activeSession ? 'Ke Verifikasi Lokasi' : 'Scan QR Pasien'}
            </button>
          }
        />
      </MobileFrameLayout>
    );
  }

  const { checklist, patientSnapshot: patient } = activeSession;
  const progress = getChecklistProgress(checklist);
  const progressPercent = Math.round((progress.completedPhases / progress.totalPhases) * 100);

  const isPhaseUnlocked = (phaseId: ChecklistPhaseId) => {
    if (phaseId === 'sign_in') return true;
    if (phaseId === 'time_out') return checklist.sign_in.completed;
    return checklist.sign_in.completed && checklist.time_out.completed;
  };

  const handleConfirmPhase = async (phaseId: ChecklistPhaseId) => {
    try {
      await confirmChecklistPhase(phaseId);
      showToast(`Tahap ${checklist[phaseId].title} terverifikasi.`, 'success');
      if (phaseId === 'sign_in') setExpandedPhase('time_out');
      else if (phaseId === 'time_out') setExpandedPhase('sign_out');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lengkapi semua item.', 'error');
    }
  };

  return (
    <MobileFrameLayout
      title="Checklist Keselamatan"
      showBack
      onBack={() => navigate('/verifikasi/lokasi')}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {/* Patient Compact Info */}
        <div className="med-card rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <p className="font-extrabold text-[var(--text-primary)] truncate">
              {patient.nama} ({patient.noRM})
            </p>
            <p className="text-[var(--text-secondary)] truncate">
              {patient.rencanaOperasi} • {patient.lokasiOperasi} {activeSession.selectedSide}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success-text)] shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Lokasi OK
          </span>
        </div>

        {/* Sequential Phase Cards */}
        <div className="space-y-3">
          {PHASE_ORDER.map((phaseId) => {
            const phase = checklist[phaseId];
            const unlocked = isPhaseUnlocked(phaseId);
            const isOpen = expandedPhase === phaseId;
            const allItemsChecked = phase.items.every((i) => i.checked);

            return (
              <section
                key={phaseId}
                className={`rounded-[22px] border transition ${
                  phase.completed
                    ? 'med-card-muted border-green-500/40'
                    : unlocked
                      ? 'med-card border-[var(--border-strong)]'
                      : 'med-card opacity-65'
                }`}
              >
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-expanded={isOpen}
                  onClick={() => setExpandedPhase(phaseId)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left min-h-[72px]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ${
                        phase.completed
                          ? 'bg-[var(--status-success)] text-white'
                          : unlocked
                            ? 'bg-[var(--brand-primary)] text-white'
                            : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {phase.order}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold text-[var(--brand-accent-text)]">
                        {phase.title}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] leading-snug">
                        {phase.subtitle}
                      </p>
                      {phase.completed && phase.verifiedByName && phase.verifiedAt ? (
                        <p className="text-[11px] font-bold text-[var(--status-success-text)] mt-1">
                          Diverifikasi {phase.verifiedByName} • {formatTimeWib(phase.verifiedAt)}
                        </p>
                      ) : !unlocked ? (
                        <p className="text-[11px] font-semibold text-[var(--text-muted)] mt-1">
                          Selesaikan tahap sebelumnya terlebih dahulu
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {phase.completed ? (
                      <CheckCircle2
                        className="w-6 h-6 text-[var(--status-success)]"
                        aria-label="Tahap selesai"
                      />
                    ) : !unlocked ? (
                      <Lock className="w-5 h-5 text-[var(--text-muted)]" aria-label="Terkunci" />
                    ) : (
                      <ChevronDown
                        className={`w-5 h-5 text-[var(--text-secondary)] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>

                {isOpen && unlocked ? (
                  <div className="px-4 pb-4 pt-1 space-y-2.5 border-t border-[var(--border-subtle)]">
                    {phase.items.map((item) => (
                      <label
                        key={item.id}
                        className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition min-h-12 ${
                          item.checked
                            ? 'bg-[var(--status-success-bg)]/55 border-green-400/50'
                            : 'med-card hover:border-[var(--brand-primary)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => toggleChecklistItem(phaseId, item.id)}
                          className="mt-0.5 w-5 h-5 rounded shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <span className="block text-xs font-semibold text-[var(--text-primary)] leading-relaxed">
                            {item.label}
                          </span>
                          {item.checked && item.checkedByName && item.checkedAt ? (
                            <span className="block text-[10px] font-semibold text-[var(--status-success-text)]">
                              Dicentang {item.checkedByName} ({formatTimeWib(item.checkedAt)})
                            </span>
                          ) : null}
                        </div>
                      </label>
                    ))}

                    {!phase.completed ? (
                      <button
                        type="button"
                        disabled={!allItemsChecked}
                        onClick={() => handleConfirmPhase(phaseId)}
                        className="w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed transition"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Konfirmasi Tahap {phase.title}</span>
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>

        {/* Progress Checklist Bar */}
        <section className="med-card rounded-[20px] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-[var(--brand-accent-text)]">Progress checklist</span>
            <span className="text-[var(--text-primary)]">
              {progress.completedPhases}/{progress.totalPhases}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-[var(--bg-card-muted)] overflow-hidden">
            <div
              role="progressbar"
              aria-valuenow={progress.completedPhases}
              aria-valuemin={0}
              aria-valuemax={3}
              aria-label="Progres checklist keselamatan"
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                background: progress.isAllComplete
                  ? 'linear-gradient(90deg, #16A34A, #22C55E)'
                  : 'linear-gradient(90deg, #1E3A8A, #3B5BDB)',
              }}
            />
          </div>
        </section>

        {/* Continue Button (Strictly blocked unless 3/3) */}
        <button
          type="button"
          disabled={!progress.isAllComplete}
          onClick={() => navigate('/verifikasi/hasil')}
          className="med-btn w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
        >
          {progress.isAllComplete
            ? 'Lanjut ke Hasil Verifikasi'
            : `Lengkapi Checklist (${progress.completedPhases}/3)`}
        </button>
      </motion.div>
    </MobileFrameLayout>
  );
}
