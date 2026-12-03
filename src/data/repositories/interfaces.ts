import type {
  AppSettings,
  NotificationItem,
  Patient,
  PatientWithPlan,
  SurgicalPlan,
  UserProfile,
  VerificationSession,
} from '../../types/domain';

export interface AuthRepository {
  loginWithEmail(email: string, password: string): Promise<UserProfile>;
  requestPasswordReset(email: string): Promise<void>;
  getCurrentUser(): Promise<UserProfile | null>;
  onAuthStateChange(callback: (user: UserProfile | null) => void): () => void;
  updateProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, 'nama' | 'nip' | 'jabatan' | 'unit' | 'avatar'>>
  ): Promise<UserProfile>;
  uploadAvatar(userId: string, file: File): Promise<string>;
  logout(): Promise<void>;
}

export interface PatientRepository {
  list(options?: { includeInactive?: boolean }): Promise<PatientWithPlan[]>;
  getById(id: string): Promise<PatientWithPlan | undefined>;
  getByQrId(qrId: string): Promise<PatientWithPlan | undefined>;
  search(query: string, options?: { includeInactive?: boolean }): Promise<PatientWithPlan[]>;
  uploadPatientPhoto(file: File): Promise<string>;
  createWithPlan(
    patientInput: Omit<Patient, 'id' | 'qrId' | 'isActive' | 'createdAt' | 'updatedAt'>,
    planDetails?: Partial<Pick<SurgicalPlan, 'jadwalOperasi' | 'ruangOK' | 'dokterBedah' | 'status'>>
  ): Promise<PatientWithPlan>;
  updateWithPlan(
    patientId: string,
    patientPatch: Partial<Omit<Patient, 'id' | 'qrId' | 'createdAt' | 'updatedAt'>>,
    planPatch?: Partial<Pick<SurgicalPlan, 'jadwalOperasi' | 'ruangOK' | 'dokterBedah' | 'status'>>
  ): Promise<PatientWithPlan>;
  setActiveStatus(patientId: string, isActive: boolean): Promise<void>;
}

export interface SurgicalPlanRepository {
  list(): Promise<SurgicalPlan[]>;
  getByPatientId(patientId: string): Promise<SurgicalPlan | undefined>;
}

export interface VerificationRepository {
  listHistory(): Promise<VerificationSession[]>;
  getActiveSession(): Promise<VerificationSession | null>;
  saveActiveSession(session: VerificationSession | null): Promise<void>;
  saveCompletedOrBlocked(session: VerificationSession): Promise<void>;
  getById(id: string): Promise<VerificationSession | undefined>;
}

export interface NotificationRepository {
  list(): Promise<NotificationItem[]>;
  add(item: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>): Promise<NotificationItem>;
  markAllRead(): Promise<void>;
}

export interface SettingsRepository {
  get(): Promise<AppSettings>;
  update(patch: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings>;
}

export interface DataRepositories {
  auth: AuthRepository;
  patients: PatientRepository;
  plans: SurgicalPlanRepository;
  verifications: VerificationRepository;
  notifications: NotificationRepository;
  settings: SettingsRepository;
}
