import { getSupabaseClient } from '../../lib/supabase';
import type {
  AppSettings,
  JenisKelamin,
  LokasiAnatomi,
  NotificationItem,
  Patient,
  PatientWithPlan,
  SisiOperasi,
  SurgicalPlan,
  UserProfile,
  UserRole,
  VerificationSession,
} from '../../types/domain';
import { generateOpaqueQrId } from '../../utils/qrToken';
import type {
  AuthRepository,
  DataRepositories,
  NotificationRepository,
  PatientRepository,
  SettingsRepository,
  SurgicalPlanRepository,
  VerificationRepository,
} from '../repositories/interfaces';

const STORAGE_BUCKET = 'surgical-photos';
const STORAGE_PREFIX = 'storage://';
const ACTIVE_VERIFICATION_KEY = 'qr-surgery-active-verification';
const SETTINGS_KEY = 'qr-surgery-app-settings';

const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  colorScheme: 'system',
  soundFeedback: true,
  vibrationFeedback: true,
};

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

async function resolvePhotoUrl(rawValue: string | null | undefined): Promise<string> {
  if (!rawValue) return 'male-adult';
  if (!rawValue.startsWith(STORAGE_PREFIX)) {
    return rawValue;
  }
  const path = rawValue.slice(STORAGE_PREFIX.length);
  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now() + 30_000) {
    return cached.url;
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) {
    return 'male-adult';
  }
  signedUrlCache.set(path, {
    url: data.signedUrl,
    expiresAt: Date.now() + 3500 * 1000,
  });
  return data.signedUrl;
}

function mapSupabaseError(err: { code?: string; message?: string } | null, fallback: string): Error {
  if (!err) return new Error(fallback);
  if (err.code === '23505') {
    if (err.message?.includes('no_rm')) {
      return new Error('No. Rekam Medis sudah terdaftar. Gunakan No. RM yang berbeda.');
    }
    return new Error('Data duplikat terdeteksi di database.');
  }
  if (err.code === '42501' || err.message?.toLowerCase().includes('row-level security')) {
    return new Error('Akses ditolak oleh kebijakan keamanan database (khusus Admin).');
  }
  return new Error(err.message || fallback);
}

interface ProfileRow {
  id: string;
  email: string;
  role: UserRole;
  nama: string;
  nip: string;
  jabatan: string;
  unit: string;
  avatar_url: string;
}

interface PatientRow {
  id: string;
  qr_id: string;
  no_rm: string;
  nama: string;
  tanggal_lahir: string;
  jenis_kelamin: JenisKelamin;
  diagnosis: string;
  rencana_operasi: string;
  lokasi_operasi: LokasiAnatomi;
  sisi: SisiOperasi;
  ruang_rawat: string;
  photo_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  surgical_plans?: SurgicalPlanRow | SurgicalPlanRow[] | null;
}

interface SurgicalPlanRow {
  id: string;
  patient_id: string;
  no_rm: string;
  nama_pasien: string;
  diagnosis: string;
  tindakan: string;
  lokasi_operasi: LokasiAnatomi;
  sisi: SisiOperasi;
  jadwal_operasi: string;
  ruang_ok: string;
  dokter_bedah: string;
  status: 'terjadwal' | 'selesai' | 'dibatalkan';
}

interface VerificationRow {
  id: string;
  patient_id: string;
  patient_snapshot: Patient;
  plan_snapshot: SurgicalPlan | null;
  data_comparison: VerificationSession['dataComparison'];
  selected_side: SisiOperasi | null;
  site_matched: boolean;
  site_verified_at: string | null;
  site_verified_by_name: string | null;
  site_verified_by_nip: string | null;
  checklist: VerificationSession['checklist'];
  status: VerificationSession['status'];
  blocked_reason: string | null;
  started_at: string;
  started_by_name: string;
  started_by_nip: string;
  completed_at: string | null;
  completed_by_name: string | null;
  completed_by_nip: string | null;
}

async function mapProfileRow(row: ProfileRow): Promise<UserProfile> {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    nama: row.nama,
    nip: row.nip,
    jabatan: row.jabatan,
    unit: row.unit,
    avatar: await resolvePhotoUrl(row.avatar_url),
  };
}

function mapPlanRow(row: SurgicalPlanRow): SurgicalPlan {
  return {
    id: row.id,
    patientId: row.patient_id,
    noRM: row.no_rm,
    namaPasien: row.nama_pasien,
    diagnosis: row.diagnosis,
    tindakan: row.tindakan,
    lokasiOperasi: row.lokasi_operasi,
    sisi: row.sisi,
    jadwalOperasi: row.jadwal_operasi,
    ruangOK: row.ruang_ok,
    dokterBedah: row.dokter_bedah,
    status: row.status,
  };
}

async function mapPatientWithPlan(row: PatientRow): Promise<PatientWithPlan> {
  const patient: Patient = {
    id: row.id,
    qrId: row.qr_id,
    noRM: row.no_rm,
    nama: row.nama,
    tanggalLahir: row.tanggal_lahir,
    jenisKelamin: row.jenis_kelamin,
    diagnosis: row.diagnosis,
    rencanaOperasi: row.rencana_operasi,
    lokasiOperasi: row.lokasi_operasi,
    sisi: row.sisi,
    ruangRawat: row.ruang_rawat,
    avatar: await resolvePhotoUrl(row.photo_url),
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  let plan: SurgicalPlan | undefined;
  if (Array.isArray(row.surgical_plans) && row.surgical_plans[0]) {
    plan = mapPlanRow(row.surgical_plans[0]);
  } else if (row.surgical_plans && !Array.isArray(row.surgical_plans)) {
    plan = mapPlanRow(row.surgical_plans);
  }

  return { patient, plan };
}

function mapVerificationRow(row: VerificationRow): VerificationSession {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientSnapshot: row.patient_snapshot,
    planSnapshot: row.plan_snapshot ?? undefined,
    dataComparison: row.data_comparison,
    selectedSide: row.selected_side,
    siteMatched: row.site_matched,
    siteVerifiedAt: row.site_verified_at ?? undefined,
    siteVerifiedByName: row.site_verified_by_name ?? undefined,
    siteVerifiedByNip: row.site_verified_by_nip ?? undefined,
    checklist: row.checklist,
    status: row.status,
    blockedReason: row.blocked_reason ?? undefined,
    startedAt: row.started_at,
    startedByName: row.started_by_name,
    startedByNip: row.started_by_nip,
    completedAt: row.completed_at ?? undefined,
    completedByName: row.completed_by_name ?? undefined,
    completedByNip: row.completed_by_nip ?? undefined,
  };
}

async function fetchProfileById(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapProfileRow(data as ProfileRow);
}

const authRepo: AuthRepository = {
  async loginWithEmail(email, password) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      throw new Error(
        error?.message === 'Invalid login credentials'
          ? 'Email atau password tidak sesuai.'
          : error?.message || 'Gagal masuk ke akun.'
      );
    }
    const profile = await fetchProfileById(data.user.id);
    if (!profile) {
      throw new Error('Profil petugas belum terdaftar di database.');
    }
    return profile;
  },

  async requestPasswordReset(email) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) {
      throw new Error(error.message || 'Gagal mengirim tautan reset password.');
    }
  },

  async getCurrentUser() {
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session?.user) return null;
    return fetchProfileById(data.session.user.id);
  },

  onAuthStateChange(callback) {
    const supabase = getSupabaseClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        callback(null);
        return;
      }
      fetchProfileById(session.user.id)
        .then(callback)
        .catch(() => callback(null));
    });
    return () => subscription.unsubscribe();
  },

  async updateProfile(userId, patch) {
    const supabase = getSupabaseClient();
    const payload: Record<string, string> = {};
    if (patch.nama !== undefined) payload.nama = patch.nama;
    if (patch.nip !== undefined) payload.nip = patch.nip;
    if (patch.jabatan !== undefined) payload.jabatan = patch.jabatan;
    if (patch.unit !== undefined) payload.unit = patch.unit;
    if (patch.avatar !== undefined) payload.avatar_url = patch.avatar;

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw mapSupabaseError(error, 'Gagal memperbarui profil petugas.');
    }
    return mapProfileRow(data as ProfileRow);
  },

  async uploadAvatar(userId, file) {
    const supabase = getSupabaseClient();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `avatars/${userId}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
      upsert: true,
      contentType: file.type,
    });
    if (error) {
      throw mapSupabaseError(error, 'Gagal mengunggah foto profil ke Storage.');
    }
    return `${STORAGE_PREFIX}${path}`;
  },

  async logout() {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    try {
      sessionStorage.removeItem(ACTIVE_VERIFICATION_KEY);
    } catch {
      // ignore
    }
  },
};

const patientsRepo: PatientRepository = {
  async list(options) {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('patients')
      .select('*, surgical_plans(*)')
      .order('created_at', { ascending: false });

    if (!options?.includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw mapSupabaseError(error, 'Gagal memuat daftar pasien.');
    return Promise.all(((data ?? []) as PatientRow[]).map(mapPatientWithPlan));
  },

  async getById(id) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('patients')
      .select('*, surgical_plans(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Gagal mengambil data pasien.');
    if (!data) return undefined;
    return mapPatientWithPlan(data as PatientRow);
  },

  async getByQrId(qrId) {
    const supabase = getSupabaseClient();
    const trimmed = qrId.trim();
    if (!trimmed) return undefined;

    const candidates = Array.from(
      new Set([trimmed, trimmed.toLowerCase(), trimmed.toUpperCase()])
    );

    const { data, error } = await supabase
      .from('patients')
      .select('*, surgical_plans(*)')
      .in('qr_id', candidates)
      .limit(1)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Gagal membaca data QR pasien.');
    if (!data) return undefined;
    return mapPatientWithPlan(data as PatientRow);
  },

  async search(queryText, options) {
    const q = queryText.trim().toLowerCase();
    const all = await this.list(options);
    if (!q) return all;
    return all.filter(
      ({ patient }) =>
        patient.nama.toLowerCase().includes(q) ||
        patient.noRM.toLowerCase().includes(q) ||
        patient.diagnosis.toLowerCase().includes(q) ||
        patient.rencanaOperasi.toLowerCase().includes(q)
    );
  },

  async uploadPatientPhoto(file) {
    const supabase = getSupabaseClient();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `patients/${generateOpaqueQrId()}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
      upsert: false,
      contentType: file.type,
    });
    if (error) {
      throw mapSupabaseError(error, 'Gagal mengunggah foto pasien ke Supabase Storage.');
    }
    return `${STORAGE_PREFIX}${path}`;
  },

  async createWithPlan(patientInput, planDetails) {
    const supabase = getSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    const qrId = generateOpaqueQrId();

    const { data: insertedPatient, error: patErr } = await supabase
      .from('patients')
      .insert({
        qr_id: qrId,
        no_rm: patientInput.noRM.trim().toUpperCase(),
        nama: patientInput.nama.trim(),
        tanggal_lahir: patientInput.tanggalLahir,
        jenis_kelamin: patientInput.jenisKelamin,
        diagnosis: patientInput.diagnosis.trim(),
        rencana_operasi: patientInput.rencanaOperasi.trim(),
        lokasi_operasi: patientInput.lokasiOperasi,
        sisi: patientInput.sisi,
        ruang_rawat: patientInput.ruangRawat.trim() || 'Rawat Inap',
        photo_url: patientInput.avatar,
        is_active: true,
        created_by: userData.user?.id ?? null,
      })
      .select('*')
      .single();

    if (patErr || !insertedPatient) {
      throw mapSupabaseError(patErr, 'Gagal mendaftarkan pasien baru.');
    }

    const pRow = insertedPatient as PatientRow;
    const { data: insertedPlan, error: planErr } = await supabase
      .from('surgical_plans')
      .insert({
        patient_id: pRow.id,
        no_rm: pRow.no_rm,
        nama_pasien: pRow.nama,
        diagnosis: pRow.diagnosis,
        tindakan: pRow.rencana_operasi,
        lokasi_operasi: pRow.lokasi_operasi,
        sisi: pRow.sisi,
        jadwal_operasi: planDetails?.jadwalOperasi?.trim() || 'Terjadwal Hari Ini',
        ruang_ok: planDetails?.ruangOK?.trim() || 'OK-1 Bedah Sentral',
        dokter_bedah: planDetails?.dokterBedah?.trim() || '',
        status: planDetails?.status ?? 'terjadwal',
        updated_by: userData.user?.id ?? null,
      })
      .select('*')
      .single();

    if (planErr || !insertedPlan) {
      throw mapSupabaseError(planErr, 'Pasien tersimpan, namun gagal menyimpan rencana operasi.');
    }

    return mapPatientWithPlan({
      ...pRow,
      surgical_plans: insertedPlan as SurgicalPlanRow,
    });
  },

  async updateWithPlan(patientId, patientPatch, planPatch) {
    const supabase = getSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();

    const patUpdate: Record<string, unknown> = {};
    if (patientPatch.noRM !== undefined) patUpdate.no_rm = patientPatch.noRM.trim().toUpperCase();
    if (patientPatch.nama !== undefined) patUpdate.nama = patientPatch.nama.trim();
    if (patientPatch.tanggalLahir !== undefined) patUpdate.tanggal_lahir = patientPatch.tanggalLahir;
    if (patientPatch.jenisKelamin !== undefined) patUpdate.jenis_kelamin = patientPatch.jenisKelamin;
    if (patientPatch.diagnosis !== undefined) patUpdate.diagnosis = patientPatch.diagnosis.trim();
    if (patientPatch.rencanaOperasi !== undefined)
      patUpdate.rencana_operasi = patientPatch.rencanaOperasi.trim();
    if (patientPatch.lokasiOperasi !== undefined) patUpdate.lokasi_operasi = patientPatch.lokasiOperasi;
    if (patientPatch.sisi !== undefined) patUpdate.sisi = patientPatch.sisi;
    if (patientPatch.ruangRawat !== undefined) patUpdate.ruang_rawat = patientPatch.ruangRawat.trim();
    if (patientPatch.avatar !== undefined && !patientPatch.avatar.startsWith('http')) {
      patUpdate.photo_url = patientPatch.avatar;
    }
    if (patientPatch.isActive !== undefined) patUpdate.is_active = patientPatch.isActive;

    const { data: updatedPat, error: patErr } = await supabase
      .from('patients')
      .update(patUpdate)
      .eq('id', patientId)
      .select('*')
      .single();

    if (patErr || !updatedPat) {
      throw mapSupabaseError(patErr, 'Gagal memperbarui data pasien.');
    }

    const pRow = updatedPat as PatientRow;
    const planUpsert: Record<string, unknown> = {
      patient_id: patientId,
      no_rm: pRow.no_rm,
      nama_pasien: pRow.nama,
      diagnosis: pRow.diagnosis,
      tindakan: pRow.rencana_operasi,
      lokasi_operasi: pRow.lokasi_operasi,
      sisi: pRow.sisi,
      updated_by: userData.user?.id ?? null,
    };
    if (planPatch?.jadwalOperasi !== undefined) planUpsert.jadwal_operasi = planPatch.jadwalOperasi;
    if (planPatch?.ruangOK !== undefined) planUpsert.ruang_ok = planPatch.ruangOK;
    if (planPatch?.dokterBedah !== undefined) planUpsert.dokter_bedah = planPatch.dokterBedah;
    if (planPatch?.status !== undefined) planUpsert.status = planPatch.status;

    const { data: updatedPlan, error: planErr } = await supabase
      .from('surgical_plans')
      .upsert(planUpsert, { onConflict: 'patient_id' })
      .select('*')
      .single();

    if (planErr) {
      throw mapSupabaseError(planErr, 'Gagal memperbarui rencana operasi.');
    }

    return mapPatientWithPlan({
      ...pRow,
      surgical_plans: updatedPlan as SurgicalPlanRow,
    });
  },

  async setActiveStatus(patientId, isActive) {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('patients')
      .update({ is_active: isActive })
      .eq('id', patientId);
    if (error) {
      throw mapSupabaseError(error, 'Gagal mengubah status aktif pasien.');
    }
  },
};

const plansRepo: SurgicalPlanRepository = {
  async list() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.from('surgical_plans').select('*');
    if (error) throw mapSupabaseError(error, 'Gagal memuat rencana operasi.');
    return ((data ?? []) as SurgicalPlanRow[]).map(mapPlanRow);
  },

  async getByPatientId(patientId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('surgical_plans')
      .select('*')
      .eq('patient_id', patientId)
      .maybeSingle();
    if (error) throw mapSupabaseError(error, 'Gagal mengambil rencana operasi.');
    return data ? mapPlanRow(data as SurgicalPlanRow) : undefined;
  },
};

const verificationsRepo: VerificationRepository = {
  async listHistory() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('verifications')
      .select('*')
      .order('started_at', { ascending: false });
    if (error) throw mapSupabaseError(error, 'Gagal memuat riwayat verifikasi.');
    return ((data ?? []) as VerificationRow[]).map(mapVerificationRow);
  },

  async getActiveSession() {
    try {
      const raw = sessionStorage.getItem(ACTIVE_VERIFICATION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as VerificationSession;
    } catch {
      return null;
    }
  },

  async saveActiveSession(session) {
    try {
      if (!session) {
        sessionStorage.removeItem(ACTIVE_VERIFICATION_KEY);
      } else {
        sessionStorage.setItem(ACTIVE_VERIFICATION_KEY, JSON.stringify(session));
      }
    } catch {
      // ignore storage failure
    }
  },

  async saveCompletedOrBlocked(session) {
    const supabase = getSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? null;

    const { error } = await supabase.from('verifications').insert({
      patient_id: session.patientId,
      patient_snapshot: session.patientSnapshot,
      plan_snapshot: session.planSnapshot ?? null,
      data_comparison: session.dataComparison,
      selected_side: session.selectedSide,
      site_matched: session.siteMatched,
      site_verified_at: session.siteVerifiedAt ?? null,
      site_verified_by: session.siteVerifiedAt ? userId : null,
      site_verified_by_name: session.siteVerifiedByName ?? null,
      site_verified_by_nip: session.siteVerifiedByNip ?? null,
      checklist: session.checklist,
      status: session.status,
      blocked_reason: session.blockedReason ?? null,
      started_at: session.startedAt,
      started_by: userId,
      started_by_name: session.startedByName,
      started_by_nip: session.startedByNip,
      completed_at: session.completedAt ?? null,
      completed_by: session.completedAt ? userId : null,
      completed_by_name: session.completedByName ?? null,
      completed_by_nip: session.completedByNip ?? null,
    });

    if (error) {
      throw mapSupabaseError(error, 'Gagal menyimpan hasil verifikasi ke database.');
    }
  },

  async getById(id) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('verifications')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw mapSupabaseError(error, 'Gagal mengambil detail verifikasi.');
    return data ? mapVerificationRow(data as VerificationRow) : undefined;
  },
};

const notificationsRepo: NotificationRepository = {
  async list() {
    const supabase = getSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;

    const [{ data: notifs, error: nErr }, { data: reads }] = await Promise.all([
      supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30),
      userId
        ? supabase
            .from('notification_reads')
            .select('notification_id')
            .eq('user_id', userId)
        : Promise.resolve({ data: [] }),
    ]);

    if (nErr) throw mapSupabaseError(nErr, 'Gagal memuat notifikasi.');
    const readSet = new Set((reads ?? []).map((r: { notification_id: string }) => r.notification_id));

    return (notifs ?? []).map(
      (n: { id: string; title: string; message: string; type: NotificationItem['type']; created_at: string }) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        createdAt: n.created_at,
        read: readSet.has(n.id),
      })
    );
  },

  async add(item) {
    const supabase = getSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        title: item.title,
        message: item.message,
        type: item.type,
        created_by: userData.user?.id ?? null,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw mapSupabaseError(error, 'Gagal menambahkan notifikasi.');
    }
    return {
      id: data.id,
      title: data.title,
      message: data.message,
      type: data.type,
      createdAt: data.created_at,
      read: false,
    };
  },

  async markAllRead() {
    const supabase = getSupabaseClient();
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return;

    const list = await this.list();
    const unreadIds = list.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    await supabase.from('notification_reads').upsert(
      unreadIds.map((nid) => ({
        notification_id: nid,
        user_id: userId,
      })),
      { onConflict: 'notification_id,user_id' }
    );
  },
};

const settingsRepo: SettingsRepository = {
  async get() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw), id: 'app-settings' };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  async update(patch) {
    const current = await this.get();
    const updated: AppSettings = { ...current, ...patch, id: 'app-settings' };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  },
};

export const supabaseRepositories: DataRepositories = {
  auth: authRepo,
  patients: patientsRepo,
  plans: plansRepo,
  verifications: verificationsRepo,
  notifications: notificationsRepo,
  settings: settingsRepo,
};
