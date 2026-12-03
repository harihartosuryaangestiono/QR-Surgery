import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  ClipboardCheck,
  History,
  QrCode,
  ShieldPlus,
  Users,
  ArrowRight,
  CheckCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import {
  AvatarIllustration,
  HeroShieldIllustration,
} from '../components/illustrations/MedicalIllustrations';
import { NativeDialog } from '../components/ui/NativeDialog';
import { useApp } from '../context/AppContext';
import { formatDateTimeCompact } from '../utils/formatters';
import { getChecklistProgress } from '../utils/safetyComparison';

export function BerandaPage() {
  const navigate = useNavigate();
  const {
    user,
    activeSession,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    clearActiveSession,
    showToast,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    document.title = 'Beranda | QR-SURGERY';
  }, []);

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const firstNameGreeting = isAdmin
    ? `Halo, Admin!`
    : user.nama.startsWith('Suster')
      ? 'Halo, Suster!'
      : `Halo, ${user.nama.split(' ')[0]}!`;

  const handleOpenChecklist = () => {
    if (!activeSession) {
      showToast('Pindai QR gelang pasien terlebih dahulu sebelum mengisi checklist.', 'info');
      navigate('/scan');
      return;
    }
    if (!activeSession.dataComparison.isMatch) {
      navigate('/verifikasi/pasien');
      return;
    }
    if (!activeSession.siteMatched) {
      navigate('/verifikasi/lokasi');
      return;
    }
    navigate('/verifikasi/checklist');
  };

  const menuCards = [
    {
      title: 'Scan QR Pasien',
      subtitle: 'Pindai gelang pasien',
      icon: QrCode,
      onClick: () => navigate('/scan'),
      accent: 'from-[#3B5BDB] to-[#1E3A8A]',
    },
    isAdmin
      ? {
          title: 'Kelola Pasien & QR',
          subtitle: 'Daftar, ubah, cetak gelang',
          icon: ShieldPlus,
          onClick: () => navigate('/admin'),
          accent: 'from-[#2563EB] to-[#1D4ED8]',
        }
      : {
          title: 'Daftar Pasien',
          subtitle: 'Lihat jadwal & pasien',
          icon: Users,
          onClick: () => navigate('/pasien'),
          accent: 'from-[#2563EB] to-[#1D4ED8]',
        },
    {
      title: 'Checklist Operasi',
      subtitle: 'Sign In, Time Out, Sign Out',
      icon: ClipboardCheck,
      onClick: handleOpenChecklist,
      accent: 'from-[#0284C7] to-[#1E3A8A]',
    },
    {
      title: 'Riwayat Verifikasi',
      subtitle: 'Catatan & audit operasi',
      icon: History,
      onClick: () => navigate('/riwayat'),
      accent: 'from-[#4F46E5] to-[#1E3A8A]',
    },
  ];

  const activeProgress = activeSession
    ? getChecklistProgress(activeSession.checklist)
    : null;

  return (
    <MobileFrameLayout showBottomNav>
      <div className="pt-5 space-y-5">
        {/* Top Greeting Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarIllustration avatar={user.avatar} name={user.nama} size={48} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-[var(--brand-accent-text)] leading-tight truncate">
                  {firstNameGreeting}
                </h1>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                    isAdmin
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-[var(--brand-soft-bg)] text-[var(--brand-accent-text)]'
                  }`}
                >
                  {isAdmin ? 'Admin' : 'Perawat'}
                </span>
              </div>
              <p className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                Selamat bertugas! ({user.nama})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
            className="relative w-12 h-12 rounded-2xl med-card flex items-center justify-center text-[var(--brand-accent-text)] hover:bg-[var(--bg-card-muted)] transition shrink-0"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--status-danger)] text-white text-[10px] font-extrabold flex items-center justify-center">
                {unreadCount}
              </span>
            ) : null}
          </button>
        </header>

        {/* Hero Safety Banner */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="med-gradient-hero rounded-[24px] p-5 text-white shadow-xl flex items-center justify-between gap-3 relative overflow-hidden"
        >
          <div className="space-y-2 z-10">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15">
              Keselamatan Pasien WHO
            </span>
            <h2 className="text-lg font-extrabold leading-snug">
              Keamanan Operasi Dimulai dari Verifikasi yang Tepat
            </h2>
            <p className="text-xs text-blue-100/90">{user.unit}</p>
          </div>
          <HeroShieldIllustration />
        </motion.section>

        {/* Active Verification Session Banner */}
        {activeSession ? (
          <motion.section
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="med-card rounded-[20px] p-4 border-l-4 border-l-[#3B5BDB] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                  Verifikasi Sedang Berjalan
                </p>
                <p className="text-sm font-extrabold text-[var(--text-primary)]">
                  {activeSession.patientSnapshot.nama}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {activeSession.patientSnapshot.rencanaOperasi} • Checklist{' '}
                  {activeProgress?.completedPhases ?? 0}/3
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenChecklist}
                className="min-h-11 px-3.5 rounded-xl med-gradient-btn text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Lanjutkan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => clearActiveSession()}
              className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--status-danger)]"
            >
              Batalkan sesi verifikasi ini
            </button>
          </motion.section>
        ) : null}

        {/* Main 2x2 Menu Grid */}
        <section aria-labelledby="menu-utama-heading" className="space-y-3">
          <h2
            id="menu-utama-heading"
            className="text-base font-extrabold text-[var(--brand-accent-text)]"
          >
            Menu Utama
          </h2>

          <div className="grid grid-cols-2 gap-3.5">
            {menuCards.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.title}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={item.onClick}
                  className="med-card-muted rounded-[22px] p-4 min-h-[146px] flex flex-col items-center justify-center text-center gap-2.5 hover:border-[var(--brand-primary)] transition group"
                >
                  <div
                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition`}
                  >
                    <Icon className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-extrabold text-[var(--brand-accent-text)] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--text-muted)] leading-tight">
                      {item.subtitle}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Notifications Dialog */}
      <NativeDialog
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifikasi & Peringatan"
      >
        <div className="space-y-3">
          {unreadCount > 0 ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand-primary)] hover:underline"
              >
                <CheckCheck className="w-4 h-4" aria-hidden="true" />
                <span>Tandai semua dibaca</span>
              </button>
            </div>
          ) : null}

          {notifications.length === 0 ? (
            <p className="text-sm text-center py-6 text-[var(--text-muted)]">
              Belum ada notifikasi baru.
            </p>
          ) : (
            <ul className="space-y-2.5 list-none p-0 m-0">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                    n.read
                      ? 'med-card opacity-80'
                      : 'med-card-muted border-[var(--brand-primary)]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-[var(--text-primary)]">
                      {n.type === 'warning' ? (
                        <AlertTriangle
                          className="w-4 h-4 text-[var(--status-danger)]"
                          aria-hidden="true"
                        />
                      ) : n.type === 'success' ? (
                        <CheckCircle2
                          className="w-4 h-4 text-[var(--status-success)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Info
                          className="w-4 h-4 text-[var(--brand-primary)]"
                          aria-hidden="true"
                        />
                      )}
                      {n.title}
                    </span>
                    {!n.read ? (
                      <span className="w-2 h-2 rounded-full bg-[var(--brand-primary)] shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">{n.message}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {formatDateTimeCompact(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </NativeDialog>
    </MobileFrameLayout>
  );
}
