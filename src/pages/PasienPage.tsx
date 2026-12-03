import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  CalendarClock,
  Edit3,
  Eye,
  FileText,
  Lock,
  MapPin,
  Power,
  QrCode,
  Search,
  ShieldPlus,
  Stethoscope,
  Upload,
  User,
  Users,
} from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { AvatarIllustration } from '../components/illustrations/MedicalIllustrations';
import { PatientWristbandCard } from '../components/qr/PatientWristbandCard';
import { NativeDialog } from '../components/ui/NativeDialog';
import { EmptyState, SkeletonCard } from '../components/ui/Skeleton';
import { useApp } from '../context/AppContext';
import { repositories } from '../data/repositories';
import type {
  JenisKelamin,
  LokasiAnatomi,
  Patient,
  PatientWithPlan,
  SisiOperasi,
  SurgicalPlan,
} from '../types/domain';
import { formatBirthDateIndo } from '../utils/formatters';

const LOKASI_OPTIONS: LokasiAnatomi[] = [
  'Lutut',
  'Pergelangan Tangan',
  'Bahu',
  'Pinggul',
  'Kandung Empedu',
  'Mata',
  'Kepala',
  'Lainnya',
];

const AVATAR_PRESETS = [
  { id: 'male-elder', label: 'Pria Lansia' },
  { id: 'male-adult', label: 'Pria Dewasa' },
  { id: 'female-adult', label: 'Wanita Dewasa' },
  { id: 'female-elder', label: 'Wanita Lansia' },
];

export function PasienPage() {
  const navigate = useNavigate();
  const { user, showToast } = useApp();
  const isAdmin = user?.role === 'admin';

  const [mobileTab, setMobileTab] = useState<'form' | 'daftar'>(isAdmin ? 'form' : 'daftar');
  const [patients, setPatients] = useState<PatientWithPlan[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInactive, setShowInactive] = useState(isAdmin);

  // Editing state (null = create new)
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [avatar, setAvatar] = useState('male-adult');
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [noRM, setNoRM] = useState('');
  const [nama, setNama] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('Laki-laki');
  const [diagnosis, setDiagnosis] = useState('');
  const [rencanaOperasi, setRencanaOperasi] = useState('');
  const [lokasiOperasi, setLokasiOperasi] = useState<LokasiAnatomi>('Lutut');
  const [sisi, setSisi] = useState<SisiOperasi>('Kanan');
  const [ruangRawat, setRuangRawat] = useState('Melati 1');
  const [jadwalOperasi, setJadwalOperasi] = useState('Hari ini, 10.00 WIB');
  const [ruangOK, setRuangOK] = useState('OK-1 Bedah Sentral');
  const [dokterBedah, setDokterBedah] = useState('');
  const [planStatus, setPlanStatus] = useState<SurgicalPlan['status']>('terjadwal');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [generatedPatient, setGeneratedPatient] = useState<Patient | null>(null);

  const refreshPatients = useCallback(
    async (q = searchQuery) => {
      setLoadingList(true);
      try {
        const list = q
          ? await repositories.patients.search(q, { includeInactive: isAdmin && showInactive })
          : await repositories.patients.list({ includeInactive: isAdmin && showInactive });
        setPatients(list);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat daftar pasien.', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [isAdmin, showInactive, searchQuery, showToast]
  );

  useEffect(() => {
    document.title = isAdmin ? 'Manajemen Pasien (Admin) | QR-SURGERY' : 'Data Pasien | QR-SURGERY';
  }, [isAdmin]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const list = searchQuery
          ? await repositories.patients.search(searchQuery, {
              includeInactive: isAdmin && showInactive,
            })
          : await repositories.patients.list({ includeInactive: isAdmin && showInactive });
        if (active) {
          setPatients(list);
          setLoadingList(false);
        }
      } catch {
        if (active) setLoadingList(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, isAdmin, showInactive]);

  const resetForm = () => {
    setEditingId(null);
    setAvatar('male-adult');
    setPendingPhotoFile(null);
    setPhotoPreviewUrl(null);
    setNoRM('');
    setNama('');
    setTanggalLahir('');
    setJenisKelamin('Laki-laki');
    setDiagnosis('');
    setRencanaOperasi('');
    setLokasiOperasi('Lutut');
    setSisi('Kanan');
    setRuangRawat('Melati 1');
    setJadwalOperasi('Hari ini, 10.00 WIB');
    setRuangOK('OK-1 Bedah Sentral');
    setDokterBedah('');
    setPlanStatus('terjadwal');
    setFormError(null);
  };

  const startEdit = (item: PatientWithPlan) => {
    if (!isAdmin) return;
    const { patient: p, plan } = item;
    setEditingId(p.id);
    setAvatar(p.avatar);
    setPendingPhotoFile(null);
    setPhotoPreviewUrl(null);
    setNoRM(p.noRM);
    setNama(p.nama);
    setTanggalLahir(p.tanggalLahir);
    setJenisKelamin(p.jenisKelamin);
    setDiagnosis(p.diagnosis);
    setRencanaOperasi(p.rencanaOperasi);
    setLokasiOperasi(p.lokasiOperasi);
    setSisi(p.sisi);
    setRuangRawat(p.ruangRawat);
    setJadwalOperasi(plan?.jadwalOperasi ?? 'Terjadwal');
    setRuangOK(plan?.ruangOK ?? 'OK-1 Bedah Sentral');
    setDokterBedah(plan?.dokterBedah ?? '');
    setPlanStatus(plan?.status ?? 'terjadwal');
    setFormError(null);
    setMobileTab('form');
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setFormError(null);

    if (
      !noRM.trim() ||
      !nama.trim() ||
      !tanggalLahir ||
      !diagnosis.trim() ||
      !rencanaOperasi.trim()
    ) {
      setFormError('Harap lengkapi seluruh kolom wajib pasien dan rencana operasi.');
      return;
    }

    setSubmitting(true);
    try {
      let avatarValue = avatar;
      if (pendingPhotoFile) {
        avatarValue = await repositories.patients.uploadPatientPhoto(pendingPhotoFile);
      }

      let result: PatientWithPlan;
      if (editingId) {
        result = await repositories.patients.updateWithPlan(
          editingId,
          {
            noRM: noRM.trim().toUpperCase(),
            nama: nama.trim(),
            tanggalLahir,
            jenisKelamin,
            diagnosis: diagnosis.trim(),
            rencanaOperasi: rencanaOperasi.trim(),
            lokasiOperasi,
            sisi,
            ruangRawat: ruangRawat.trim() || 'Rawat Inap',
            avatar: pendingPhotoFile ? avatarValue : avatar.startsWith('http') ? undefined : avatar,
          },
          {
            jadwalOperasi: jadwalOperasi.trim() || 'Terjadwal',
            ruangOK: ruangOK.trim() || 'OK-1 Bedah Sentral',
            dokterBedah: dokterBedah.trim(),
            status: planStatus,
          }
        );
        showToast('Perubahan data pasien & rencana operasi disimpan.', 'success');
      } else {
        result = await repositories.patients.createWithPlan(
          {
            noRM: noRM.trim().toUpperCase(),
            nama: nama.trim(),
            tanggalLahir,
            jenisKelamin,
            diagnosis: diagnosis.trim(),
            rencanaOperasi: rencanaOperasi.trim(),
            lokasiOperasi,
            sisi,
            ruangRawat: ruangRawat.trim() || 'Rawat Inap',
            avatar: avatarValue,
          },
          {
            jadwalOperasi: jadwalOperasi.trim() || 'Terjadwal',
            ruangOK: ruangOK.trim() || 'OK-1 Bedah Sentral',
            dokterBedah: dokterBedah.trim(),
            status: planStatus,
          }
        );
        showToast('Pasien baru terdaftar & QR gelang unik berhasil dibuat.', 'success');
      }

      setGeneratedPatient(result.patient);
      resetForm();
      await refreshPatients(searchQuery);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data pasien.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: PatientWithPlan) => {
    if (!isAdmin) return;
    try {
      const next = !item.patient.isActive;
      await repositories.patients.setActiveStatus(item.patient.id, next);
      showToast(
        next
          ? `Pasien ${item.patient.nama} diaktifkan kembali.`
          : `Pasien ${item.patient.nama} dinonaktifkan.`,
        'info'
      );
      await refreshPatients(searchQuery);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status pasien.', 'error');
    }
  };

  const displayedAvatar = photoPreviewUrl ?? avatar;

  const formPanel = (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="med-card rounded-[24px] p-4 md:p-5 space-y-4"
      noValidate
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldPlus className="w-5 h-5 text-[var(--brand-primary)]" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-[var(--brand-accent-text)]">
            {editingId ? 'Ubah Data & Rencana Operasi' : 'Pendaftaran Pasien Baru'}
          </h2>
        </div>
        {editingId ? (
          <button
            type="button"
            onClick={resetForm}
            className="text-xs font-bold text-[var(--status-danger)] hover:underline"
          >
            Batal Ubah
          </button>
        ) : null}
      </div>

      {/* Avatar / Photo Picker */}
      <div className="med-card-muted rounded-[20px] p-3.5 flex flex-col sm:flex-row items-center gap-3.5">
        <AvatarIllustration
          avatar={displayedAvatar}
          name={nama || 'Pasien'}
          size={72}
        />
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
          {AVATAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setPendingPhotoFile(null);
                setPhotoPreviewUrl(null);
                setAvatar(preset.id);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                !pendingPhotoFile && avatar === preset.id
                  ? 'bg-[var(--brand-primary)] text-white border-transparent'
                  : 'med-card text-[var(--text-secondary)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <label className="px-3 py-1.5 rounded-xl text-[11px] font-bold med-card border border-[var(--brand-primary)]/40 cursor-pointer inline-flex items-center gap-1 text-[var(--brand-accent-text)]">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{pendingPhotoFile ? 'Ganti Foto' : 'Unggah Foto'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              className="visually-hidden"
            />
          </label>
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] text-xs font-bold"
        >
          {formError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="input-norm"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            No. Rekam Medis (Unik) <span aria-hidden="true">*</span>
          </label>
          <div className="relative flex items-center">
            <FileText
              className="w-4 h-4 text-[var(--brand-primary)] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="input-norm"
              name="noRM"
              type="text"
              required
              value={noRM}
              onChange={(e) => setNoRM(e.target.value)}
              placeholder="RM-122806"
              className="med-input w-full rounded-2xl pl-10 pr-4 font-semibold"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-nama"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Nama Lengkap Pasien <span aria-hidden="true">*</span>
          </label>
          <div className="relative flex items-center">
            <User
              className="w-4 h-4 text-[var(--brand-primary)] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="input-nama"
              name="nama"
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Tn. Sadam Saqhaa Al-Malik"
              className="med-input w-full rounded-2xl pl-10 pr-4 font-semibold"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-tgl"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Tanggal Lahir <span aria-hidden="true">*</span>
          </label>
          <div className="relative flex items-center">
            <Calendar
              className="w-4 h-4 text-[var(--brand-primary)] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="input-tgl"
              name="tanggalLahir"
              type="date"
              required
              value={tanggalLahir}
              onChange={(e) => setTanggalLahir(e.target.value)}
              className="med-input w-full rounded-2xl pl-9 pr-3 text-sm font-semibold"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-ruang"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Ruang Rawat
          </label>
          <input
            id="input-ruang"
            name="ruangRawat"
            type="text"
            value={ruangRawat}
            onChange={(e) => setRuangRawat(e.target.value)}
            placeholder="Melati 1"
            className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
          />
        </div>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-xs font-bold text-[var(--brand-accent-text)]">
          Jenis Kelamin
        </legend>
        <div className="grid grid-cols-2 gap-2.5">
          {(['Laki-laki', 'Perempuan'] as JenisKelamin[]).map((jk) => (
            <label
              key={jk}
              className={`min-h-12 px-3 rounded-2xl border flex items-center gap-2.5 cursor-pointer text-sm font-semibold transition ${
                jenisKelamin === jk
                  ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-primary)] text-[var(--brand-accent-text)]'
                  : 'med-card text-[var(--text-secondary)]'
              }`}
            >
              <input
                type="radio"
                name="jenisKelamin"
                value={jk}
                checked={jenisKelamin === jk}
                onChange={() => setJenisKelamin(jk)}
                className="w-4 h-4"
              />
              <span>{jk}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="input-diagnosis"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Diagnosis <span aria-hidden="true">*</span>
          </label>
          <div className="relative flex items-center">
            <Stethoscope
              className="w-4 h-4 text-[var(--brand-primary)] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="input-diagnosis"
              name="diagnosis"
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Cedera Lutut"
              className="med-input w-full rounded-2xl pl-10 pr-4 font-semibold"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-rencana"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Tindakan / Rencana Operasi <span aria-hidden="true">*</span>
          </label>
          <input
            id="input-rencana"
            name="rencanaOperasi"
            type="text"
            required
            value={rencanaOperasi}
            onChange={(e) => setRencanaOperasi(e.target.value)}
            placeholder="Operasi Lutut"
            className="med-input w-full rounded-2xl px-4 font-semibold"
          />
        </div>

        <div>
          <label
            htmlFor="input-lokasi"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Lokasi Operasi
          </label>
          <div className="relative flex items-center">
            <MapPin
              className="w-4 h-4 text-[var(--brand-primary)] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              id="input-lokasi"
              name="lokasiOperasi"
              value={lokasiOperasi}
              onChange={(e) => setLokasiOperasi(e.target.value as LokasiAnatomi)}
              className="med-input w-full rounded-2xl pl-9 pr-3 text-sm font-semibold"
            >
              {LOKASI_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="input-sisi"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Sisi Operasi
          </label>
          <select
            id="input-sisi"
            name="sisi"
            value={sisi}
            onChange={(e) => setSisi(e.target.value as SisiOperasi)}
            className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
          >
            <option value="Kanan">Kanan</option>
            <option value="Kiri">Kiri</option>
            <option value="Tengah">Tengah / Bilateral</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="input-jadwal"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Jadwal Operasi
          </label>
          <div className="relative flex items-center">
            <CalendarClock
              className="w-4 h-4 text-[var(--brand-primary)] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="input-jadwal"
              type="text"
              value={jadwalOperasi}
              onChange={(e) => setJadwalOperasi(e.target.value)}
              placeholder="Hari ini, 10.30 WIB"
              className="med-input w-full rounded-2xl pl-9 pr-3 text-sm font-semibold"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-ok"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Ruang Kamar Operasi (OK)
          </label>
          <input
            id="input-ok"
            type="text"
            value={ruangOK}
            onChange={(e) => setRuangOK(e.target.value)}
            placeholder="OK-2 Ortopedi"
            className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
          />
        </div>

        <div>
          <label
            htmlFor="input-dokter"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Dokter Bedah (DPJP)
          </label>
          <input
            id="input-dokter"
            type="text"
            value={dokterBedah}
            onChange={(e) => setDokterBedah(e.target.value)}
            placeholder="dr. Hendra Wijaya, Sp.OT"
            className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
          />
        </div>

        <div>
          <label
            htmlFor="input-plan-status"
            className="block text-xs font-bold text-[var(--brand-accent-text)] mb-1"
          >
            Status Rencana Operasi
          </label>
          <select
            id="input-plan-status"
            value={planStatus}
            onChange={(e) => setPlanStatus(e.target.value as SurgicalPlan['status'])}
            className="med-input w-full rounded-2xl px-3.5 text-sm font-semibold"
          >
            <option value="terjadwal">Terjadwal</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="med-btn w-full min-h-12 rounded-2xl med-gradient-btn text-white font-bold text-base hover:brightness-110 transition disabled:opacity-60"
      >
        {submitting
          ? 'Menyimpan ke Supabase...'
          : editingId
            ? 'Simpan Perubahan & Lihat QR'
            : 'Simpan & Buat QR'}
      </button>
    </motion.form>
  );

  const listPanel = (
    <div className="space-y-3">
      {!isAdmin ? (
        <div className="p-3.5 rounded-2xl med-card-muted flex items-start gap-2.5 text-xs">
          <Lock className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--text-secondary)]">
            <strong>Mode Perawat (Baca-Saja):</strong> Anda dapat mencari pasien dan membuka profil verifikasi. Pendaftaran dan perubahan data pasien hanya dilakukan oleh Admin.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row gap-2">
        <search className="flex-1">
          <label htmlFor="cari-pasien" className="visually-hidden">
            Cari pasien berdasarkan nama, No. RM, atau diagnosis
          </label>
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="cari-pasien"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, No. RM, atau tindakan..."
              className="med-input w-full rounded-2xl pl-11 pr-4 text-sm font-medium"
            />
          </div>
        </search>

        {isAdmin ? (
          <button
            type="button"
            aria-pressed={showInactive}
            onClick={() => setShowInactive((v) => !v)}
            className={`min-h-12 px-3.5 rounded-2xl text-xs font-bold border transition shrink-0 ${
              showInactive
                ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-primary)] text-[var(--brand-accent-text)]'
                : 'med-card text-[var(--text-secondary)]'
            }`}
          >
            {showInactive ? 'Tampilkan Nonaktif: Ya' : 'Hanya Aktif'}
          </button>
        ) : null}
      </div>

      {loadingList ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : patients.length === 0 ? (
        <EmptyState
          icon={<Users className="w-7 h-7" aria-hidden="true" />}
          title="Belum Ada Data Pasien"
          description={
            isAdmin
              ? 'Daftarkan pasien pertama melalui formulir untuk membuat QR gelang otomatis.'
              : 'Belum ada pasien terjadwal yang cocok dengan pencarian Anda.'
          }
        />
      ) : (
        <ul className="space-y-3 list-none p-0 m-0">
          {patients.map(({ patient: p, plan }) => (
            <li key={p.id}>
              <div
                className={`med-card rounded-[20px] p-4 space-y-3 ${
                  !p.isActive ? 'opacity-65 border-dashed' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarIllustration avatar={p.avatar} name={p.nama} size={50} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                          {p.nama}
                        </p>
                        {!p.isActive ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]">
                            Nonaktif
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs font-semibold text-[var(--brand-accent-text)]">
                        {p.noRM} • {formatBirthDateIndo(p.tanggalLahir)}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {p.rencanaOperasi} ({p.lokasiOperasi} {p.sisi})
                      </p>
                      {plan ? (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {plan.jadwalOperasi} • {plan.ruangOK}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGeneratedPatient(p)}
                    aria-label={`Lihat QR gelang ${p.nama}`}
                    className="shrink-0 min-h-11 px-3 rounded-2xl med-card-muted text-[var(--brand-accent-text)] font-bold text-xs inline-flex items-center gap-1.5 hover:border-[var(--brand-primary)] transition"
                  >
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                    <span>QR</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => navigate(`/p/${encodeURIComponent(p.qrId)}`)}
                    className="flex-1 min-h-10 px-3 rounded-xl med-card-muted text-xs font-bold text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Profil</span>
                  </button>

                  {isAdmin ? (
                    <>
                      <button
                        type="button"
                        onClick={() => startEdit({ patient: p, plan })}
                        className="flex-1 min-h-10 px-3 rounded-xl med-card text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleActive({ patient: p, plan })}
                        className={`min-h-10 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                          p.isActive
                            ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
                            : 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{p.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <MobileFrameLayout
      title={isAdmin ? 'Admin: Manajemen Pasien' : 'Daftar Pasien Terjadwal'}
      showBack
      onBack={() => navigate('/beranda')}
      layoutMode={isAdmin ? 'responsive' : 'mobile'}
    >
      {isAdmin ? (
        <div className="space-y-4">
          {/* Mobile Tab Switcher (hidden on md+ where both panels appear side-by-side) */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl med-card-muted md:hidden">
            <button
              type="button"
              onClick={() => setMobileTab('form')}
              aria-pressed={mobileTab === 'form'}
              className={`min-h-11 rounded-xl text-xs font-extrabold transition ${
                mobileTab === 'form'
                  ? 'med-gradient-btn text-white shadow'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {editingId ? 'Ubah Pasien' : 'Daftar Baru'}
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('daftar')}
              aria-pressed={mobileTab === 'daftar'}
              className={`min-h-11 rounded-xl text-xs font-extrabold transition ${
                mobileTab === 'daftar'
                  ? 'med-gradient-btn text-white shadow'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Daftar Pasien ({patients.length})
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className={`md:col-span-6 ${mobileTab === 'form' ? 'block' : 'hidden md:block'}`}>
              {formPanel}
            </div>
            <div className={`md:col-span-6 ${mobileTab === 'daftar' ? 'block' : 'hidden md:block'}`}>
              {listPanel}
            </div>
          </div>
        </div>
      ) : (
        listPanel
      )}

      {/* Modal: QR Gelang Pasien */}
      <NativeDialog
        open={Boolean(generatedPatient)}
        onClose={() => setGeneratedPatient(null)}
        title="QR Gelang Pasien"
      >
        {generatedPatient ? (
          <PatientWristbandCard
            patient={generatedPatient}
            onOpenProfile={() => {
              const target = generatedPatient.qrId;
              setGeneratedPatient(null);
              navigate(`/p/${encodeURIComponent(target)}`);
            }}
          />
        ) : null}
      </NativeDialog>
    </MobileFrameLayout>
  );
}
