import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Info,
  LogOut,
  Monitor,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  UserPen,
} from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { AvatarIllustration } from '../components/illustrations/MedicalIllustrations';
import { NativeDialog } from '../components/ui/NativeDialog';
import { useApp } from '../context/AppContext';
import type { ColorSchemePreference } from '../types/domain';

export function ProfilPage() {
  const navigate = useNavigate();
  const {
    user,
    settings,
    updateProfile,
    uploadUserAvatar,
    updateSettings,
    logout,
    showToast,
  } = useApp();

  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Edit profile local form
  const [nama, setNama] = useState(user?.nama ?? '');
  const [nip, setNip] = useState(user?.nip ?? '');
  const [jabatan, setJabatan] = useState(user?.jabatan ?? '');
  const [unit, setUnit] = useState(user?.unit ?? '');
  const [avatar, setAvatar] = useState(user?.avatar ?? 'nurse-female');
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    document.title = 'Profil & Pengaturan | QR-SURGERY';
  }, []);

  if (!user) return null;

  const openEditModal = () => {
    setNama(user.nama);
    setNip(user.nip);
    setJabatan(user.jabatan);
    setUnit(user.unit);
    setAvatar(user.avatar);
    setPendingAvatarFile(null);
    setAvatarPreview(null);
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !nip.trim()) return;
    setSavingProfile(true);
    try {
      let avatarPatch: string | undefined;
      if (pendingAvatarFile) {
        avatarPatch = await uploadUserAvatar(pendingAvatarFile);
      } else if (!avatar.startsWith('http')) {
        avatarPatch = avatar;
      }

      await updateProfile({
        nama: nama.trim(),
        nip: nip.trim(),
        jabatan: jabatan.trim(),
        unit: unit.trim(),
        ...(avatarPatch ? { avatar: avatarPatch } : {}),
      });
      setEditOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan profil.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleLogout = async () => {
    await logout();
    setLogoutOpen(false);
    navigate('/login', { replace: true });
  };

  const menuItems = [
    {
      label: 'Ubah Profil',
      icon: UserPen,
      onClick: openEditModal,
      danger: false,
    },
    {
      label: 'Pengaturan Aplikasi',
      icon: Settings,
      onClick: () => setSettingsOpen(true),
      danger: false,
    },
    {
      label: 'Tentang Aplikasi',
      icon: Info,
      onClick: () => setAboutOpen(true),
      danger: false,
    },
    {
      label: 'Keluar',
      icon: LogOut,
      onClick: () => setLogoutOpen(true),
      danger: true,
    },
  ];

  return (
    <MobileFrameLayout
      title="Profil & Pengaturan"
      showBack
      onBack={() => navigate('/beranda')}
      showBottomNav
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5 pt-2"
      >
        {/* Profile Header Card */}
        <section className="flex flex-col items-center text-center gap-2.5">
          <div className="p-1.5 rounded-full bg-gradient-to-br from-[#3B5BDB] to-[#1E3A8A] shadow-lg">
            <AvatarIllustration avatar={user.avatar} name={user.nama} size={96} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <h2 className="text-xl font-extrabold text-[var(--brand-accent-text)]">
                {user.nama}
              </h2>
              <span
                className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                  user.role === 'admin'
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-[var(--brand-soft-bg)] text-[var(--brand-accent-text)]'
                }`}
              >
                {user.role === 'admin' ? 'Admin' : 'Perawat'}
              </span>
            </div>
            <p className="text-sm font-bold text-[var(--text-secondary)]">
              NIP. {user.nip || '-'}
            </p>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {user.jabatan} • {user.unit}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{user.email}</p>
          </div>
        </section>

        {/* Menu List */}
        <ul className="space-y-3 list-none p-0 m-0">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={item.onClick}
                  className={`w-full min-h-[56px] px-4 rounded-[20px] flex items-center justify-between gap-3 transition ${
                    item.danger
                      ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border border-red-300/40'
                      : 'med-card-muted text-[var(--brand-accent-text)] hover:border-[var(--brand-primary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-3 text-sm font-extrabold">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 opacity-75" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </motion.div>

      {/* Dialog: Ubah Profil */}
      <NativeDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Ubah Profil Petugas"
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div className="flex flex-col items-center gap-2">
            <AvatarIllustration
              avatar={avatarPreview ?? avatar}
              name={nama || user.nama}
              size={74}
            />
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { id: 'nurse-female', label: 'Perawat (P)' },
                { id: 'nurse-male', label: 'Perawat (L)' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPendingAvatarFile(null);
                    setAvatarPreview(null);
                    setAvatar(p.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    !pendingAvatarFile && avatar === p.id
                      ? 'bg-[var(--brand-primary)] text-white border-transparent'
                      : 'med-card-muted text-[var(--text-secondary)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <label className="px-3 py-1.5 rounded-xl text-xs font-bold med-card border cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unggah Foto</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="visually-hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="prof-nama" className="block text-xs font-bold mb-1">
              Nama Lengkap
            </label>
            <input
              id="prof-nama"
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="prof-nip" className="block text-xs font-bold mb-1">
              NIP
            </label>
            <input
              id="prof-nip"
              type="text"
              required
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="prof-jabatan" className="block text-xs font-bold mb-1">
              Jabatan
            </label>
            <input
              id="prof-jabatan"
              type="text"
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
              className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="prof-unit" className="block text-xs font-bold mb-1">
              Unit / Kamar Operasi
            </label>
            <input
              id="prof-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-sm disabled:opacity-50"
          >
            {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </form>
      </NativeDialog>

      {/* Dialog: Pengaturan Aplikasi (with 3-state Dark Mode toggle) */}
      <NativeDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Pengaturan Aplikasi"
      >
        <div className="space-y-4 text-sm">
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Tema Tampilan
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'system', label: 'Sistem', icon: Monitor },
                { id: 'light', label: 'Terang', icon: Sun },
                { id: 'dark', label: 'Gelap', icon: Moon },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = settings.colorScheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateSettings({
                        colorScheme: opt.id as ColorSchemePreference,
                      })
                    }
                    className={`min-h-12 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition ${
                      active
                        ? 'med-gradient-btn text-white border-transparent'
                        : 'med-card-muted text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Umpan Balik Verifikasi
            </p>
            <label className="min-h-12 p-3 rounded-2xl med-card-muted flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-bold">Bunyi Konfirmasi & Peringatan</span>
              <input
                type="checkbox"
                checked={settings.soundFeedback}
                onChange={(e) => updateSettings({ soundFeedback: e.target.checked })}
                className="w-5 h-5"
              />
            </label>
            <label className="min-h-12 p-3 rounded-2xl med-card-muted flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-bold">Getaran Haptic (Mobile)</span>
              <input
                type="checkbox"
                checked={settings.vibrationFeedback}
                onChange={(e) => updateSettings({ vibrationFeedback: e.target.checked })}
                className="w-5 h-5"
              />
            </label>
          </div>
        </div>
      </NativeDialog>

      {/* Dialog: Tentang Aplikasi */}
      <NativeDialog
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="Tentang QR-SURGERY"
      >
        <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
          <div className="p-3.5 rounded-2xl med-card-muted space-y-1">
            <p className="text-sm font-extrabold text-[var(--brand-accent-text)]">
              QR-SURGERY v2.0.0 (Supabase Cloud)
            </p>
            <p className="font-bold text-[var(--brand-primary)]">Scan - Verify - Safe</p>
            <p>
              Aplikasi PWA verifikasi keselamatan pra-bedah untuk memastikan ketepatan pasien, jenis tindakan, lokasi & sisi operasi, serta kepatuhan WHO Surgical Safety Checklist (Sign In, Time Out, Sign Out).
            </p>
          </div>
          <div className="flex items-start gap-2.5 p-3 rounded-2xl med-card">
            <ShieldCheck
              className="w-5 h-5 text-[var(--status-success)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p>
              <strong>Keamanan & Row Level Security (RLS):</strong> QR Code gelang hanya memuat tautan ID acak tanpa data pribadi. Autentikasi, penyimpanan foto, dan hak akses Admin/Perawat dijaga langsung oleh Supabase Auth & PostgreSQL RLS.
            </p>
          </div>
        </div>
      </NativeDialog>

      {/* Dialog: Konfirmasi Keluar */}
      <NativeDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Keluar dari Akun?"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">
            Anda akan keluar dari sesi <strong>{user.nama}</strong>. Pastikan tidak ada proses verifikasi aktif yang tertinggal.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLogoutOpen(false)}
              autoFocus
              className="min-h-12 rounded-2xl med-card font-bold text-[var(--text-primary)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-12 rounded-2xl bg-[var(--status-danger)] text-white font-bold"
            >
              Ya, Keluar
            </button>
          </div>
        </div>
      </NativeDialog>
    </MobileFrameLayout>
  );
}
