import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Search,
  UserCheck,
} from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { NativeDialog } from '../components/ui/NativeDialog';
import { EmptyState, SkeletonCard } from '../components/ui/Skeleton';
import { repositories } from '../data/repositories';
import type { VerificationSession } from '../types/domain';
import {
  formatDateIndo,
  formatDateTimeCompact,
  formatTimeWib,
  isThisWeek,
  isToday,
} from '../utils/formatters';

type HistoryFilter = 'semua' | 'hari_ini' | 'minggu_ini';

export function RiwayatPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<VerificationSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<HistoryFilter>('semua');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<VerificationSession | null>(null);

  useEffect(() => {
    document.title = 'Riwayat Verifikasi | QR-SURGERY';
    (async () => {
      setLoading(true);
      try {
        const history = await repositories.verifications.listHistory();
        setItems(history);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const targetTime = item.completedAt ?? item.startedAt;
      if (filter === 'hari_ini' && !isToday(targetTime)) return false;
      if (filter === 'minggu_ini' && !isThisWeek(targetTime)) return false;
      if (q) {
        const hay = `${item.patientSnapshot.nama} ${item.patientSnapshot.noRM} ${item.patientSnapshot.rencanaOperasi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, query]);

  return (
    <MobileFrameLayout
      title="Riwayat Verifikasi"
      showBack
      onBack={() => navigate('/beranda')}
      showBottomNav
    >
      <div className="space-y-4">
        {/* Filter Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'semua', label: 'Semua' },
            { id: 'hari_ini', label: 'Hari ini' },
            { id: 'minggu_ini', label: 'Minggu ini' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id as HistoryFilter)}
                className={`min-h-11 rounded-2xl text-xs font-extrabold transition ${
                  active
                    ? 'med-gradient-btn text-white'
                    : 'med-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <search>
          <label htmlFor="cari-riwayat" className="visually-hidden">
            Cari riwayat verifikasi pasien
          </label>
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="cari-riwayat"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama pasien atau jenis operasi..."
              className="med-input w-full rounded-2xl pl-11 pr-4 text-sm font-medium"
            />
          </div>
        </search>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="w-7 h-7" aria-hidden="true" />}
            title="Belum Ada Riwayat Verifikasi"
            description="Tidak ditemukan catatan verifikasi untuk filter atau pencarian saat ini."
            action={
              <button
                type="button"
                onClick={() => navigate('/scan')}
                className="min-h-12 px-5 rounded-2xl med-gradient-btn text-white font-bold text-sm"
              >
                Mulai Scan QR Pasien
              </button>
            }
          />
        ) : (
          <ul className="space-y-3 list-none p-0 m-0">
            {filtered.map((item, idx) => {
              const targetDate = item.completedAt ?? item.startedAt;
              const isCompleted = item.status === 'completed';
              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="w-full min-h-[84px] text-left med-card-muted rounded-[22px] p-4 flex items-center gap-3.5 hover:border-[var(--brand-primary)] transition"
                  >
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                        isCompleted
                          ? 'bg-[var(--status-success)] text-white'
                          : 'bg-[var(--status-danger)] text-white'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-[var(--brand-accent-text)] truncate">
                          {item.patientSnapshot.nama}
                        </p>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                            isCompleted
                              ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                              : 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
                          }`}
                        >
                          {isCompleted ? 'Selesai 3/3' : 'Diblokir'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {item.patientSnapshot.rencanaOperasi}
                      </p>
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        {formatDateIndo(targetDate)} • {formatTimeWib(targetDate)}
                      </p>
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Detail Audit Modal */}
      <NativeDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Detail Audit Verifikasi"
      >
        {selected ? (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl med-card-muted space-y-1">
              <p className="text-sm font-extrabold text-[var(--text-primary)]">
                {selected.patientSnapshot.nama}
              </p>
              <p className="font-semibold text-[var(--brand-accent-text)]">
                {selected.patientSnapshot.noRM} • {selected.patientSnapshot.rencanaOperasi}
              </p>
              <p className="text-[var(--text-secondary)]">
                Lokasi: {selected.patientSnapshot.lokasiOperasi}{' '}
                {selected.selectedSide ?? selected.patientSnapshot.sisi}
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-extrabold uppercase tracking-wider text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Jejak Audit Petugas & Waktu</span>
              </h2>

              <div className="space-y-2">
                <div className="p-3 rounded-2xl med-card flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">1. Scan Gelang & Data</p>
                    <p className="text-[var(--text-secondary)]">
                      {selected.startedByName} (NIP. {selected.startedByNip})
                    </p>
                  </div>
                  <span className="font-semibold text-[var(--text-muted)] text-right shrink-0">
                    {formatDateTimeCompact(selected.startedAt)}
                  </span>
                </div>

                {selected.siteVerifiedAt ? (
                  <div className="p-3 rounded-2xl med-card flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        2. Verifikasi Lokasi ({selected.selectedSide})
                      </p>
                      <p className="text-[var(--text-secondary)]">
                        {selected.siteVerifiedByName} (NIP. {selected.siteVerifiedByNip})
                      </p>
                    </div>
                    <span className="font-semibold text-[var(--text-muted)] text-right shrink-0">
                      {formatDateTimeCompact(selected.siteVerifiedAt)}
                    </span>
                  </div>
                ) : null}

                {(['sign_in', 'time_out', 'sign_out'] as const).map((phaseKey) => {
                  const phase = selected.checklist[phaseKey];
                  return (
                    <div
                      key={phaseKey}
                      className="p-3 rounded-2xl med-card space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-[var(--text-primary)]">
                          Tahap {phase.order}: {phase.title}
                        </p>
                        <span
                          className={`font-bold ${
                            phase.completed
                              ? 'text-[var(--status-success-text)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {phase.completed && phase.verifiedAt
                            ? formatTimeWib(phase.verifiedAt)
                            : 'Belum'}
                        </span>
                      </div>
                      {phase.verifiedByName ? (
                        <p className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                          <UserCheck className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
                          <span>
                            Diverifikasi oleh {phase.verifiedByName} (NIP. {phase.verifiedByNip})
                          </span>
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </NativeDialog>
    </MobileFrameLayout>
  );
}
