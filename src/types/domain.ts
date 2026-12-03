export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export type SisiOperasi = 'Kanan' | 'Kiri' | 'Tengah';

export type LokasiAnatomi =
  | 'Lutut'
  | 'Pergelangan Tangan'
  | 'Bahu'
  | 'Pinggul'
  | 'Kandung Empedu'
  | 'Mata'
  | 'Kepala'
  | 'Lainnya';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export type UserRole = 'admin' | 'nurse';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  nama: string;
  nip: string;
  jabatan: string;
  unit: string;
  avatar: string;
}

export interface Patient {
  id: string;
  /** Random opaque ID encoded into QR URL https://<domain>/p/<qrId> (NO PII inside QR) */
  qrId: string;
  noRM: string;
  nama: string;
  tanggalLahir: string;
  jenisKelamin: JenisKelamin;
  diagnosis: string;
  rencanaOperasi: string;
  lokasiOperasi: LokasiAnatomi;
  sisi: SisiOperasi;
  ruangRawat: string;
  avatar: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SurgicalPlan {
  id: string;
  patientId: string;
  noRM: string;
  namaPasien: string;
  diagnosis: string;
  tindakan: string;
  lokasiOperasi: LokasiAnatomi;
  sisi: SisiOperasi;
  jadwalOperasi: string;
  ruangOK: string;
  dokterBedah: string;
  status: 'terjadwal' | 'selesai' | 'dibatalkan';
}

export interface PatientWithPlan {
  patient: Patient;
  plan?: SurgicalPlan;
}

export interface ComparisonFieldDiff {
  field: string;
  label: string;
  patientValue: string;
  planValue: string;
  matched: boolean;
}

export interface DataComparisonResult {
  isMatch: boolean;
  diffs: ComparisonFieldDiff[];
  reason?: string;
}

export type ChecklistPhaseId = 'sign_in' | 'time_out' | 'sign_out';

export interface ChecklistItemState {
  id: string;
  label: string;
  checked: boolean;
  checkedAt?: string;
  checkedByName?: string;
  checkedByNip?: string;
}

export interface ChecklistPhaseRecord {
  id: ChecklistPhaseId;
  order: 1 | 2 | 3;
  title: string;
  subtitle: string;
  items: ChecklistItemState[];
  completed: boolean;
  verifiedAt?: string;
  verifiedByName?: string;
  verifiedByNip?: string;
}

export interface VerificationSession {
  id: string;
  patientId: string;
  patientSnapshot: Patient;
  planSnapshot?: SurgicalPlan;
  dataComparison: DataComparisonResult;
  selectedSide: SisiOperasi | null;
  siteMatched: boolean;
  siteVerifiedAt?: string;
  siteVerifiedByName?: string;
  siteVerifiedByNip?: string;
  checklist: Record<ChecklistPhaseId, ChecklistPhaseRecord>;
  status: 'in_progress' | 'blocked_mismatch' | 'completed';
  blockedReason?: string;
  startedAt: string;
  startedByName: string;
  startedByNip: string;
  completedAt?: string;
  completedByName?: string;
  completedByNip?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  createdAt: string;
  read: boolean;
}

export interface AppSettings {
  id: 'app-settings';
  colorScheme: ColorSchemePreference;
  soundFeedback: boolean;
  vibrationFeedback: boolean;
}
