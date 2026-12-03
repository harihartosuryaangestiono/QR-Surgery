import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { repositories } from '../data/repositories';
import { isSupabaseConfigured, missingSupabaseMessage } from '../lib/supabase';
import type {
  AppSettings,
  ChecklistPhaseId,
  ColorSchemePreference,
  NotificationItem,
  Patient,
  SisiOperasi,
  SurgicalPlan,
  UserProfile,
  VerificationSession,
} from '../types/domain';
import { normalizeQrToken, parseQrPayload } from '../utils/qrToken';
import {
  comparePatientWithSurgicalPlan,
  compareSurgicalSide,
  createInitialChecklist,
  getChecklistProgress,
} from '../utils/safetyComparison';

const COLOR_SCHEME_KEY = 'qr-surgery-color-scheme';

function applyColorScheme(pref: ColorSchemePreference) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const value = pref === 'system' ? 'light dark' : pref;
  if (meta) {
    meta.setAttribute('content', value);
  }
  try {
    if (pref === 'system') {
      localStorage.removeItem(COLOR_SCHEME_KEY);
    } else {
      localStorage.setItem(COLOR_SCHEME_KEY, pref);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

function triggerFeedback(settings: AppSettings, type: 'success' | 'error' | 'tap') {
  if (settings.vibrationFeedback && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (type === 'error') {
        navigator.vibrate([80, 50, 80]);
      } else if (type === 'success') {
        navigator.vibrate([40, 30, 60]);
      } else {
        navigator.vibrate(20);
      }
    } catch {
      // Ignore vibration errors on iOS Safari
    }
  }
  if (settings.soundFeedback && typeof window !== 'undefined' && 'AudioContext' in window) {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'error' ? 'sawtooth' : 'sine';
      osc.frequency.value = type === 'error' ? 240 : type === 'success' ? 660 : 480;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (type === 'error' ? 0.16 : 0.08));
    } catch {
      // Audio context blocked before interaction
    }
  }
}

interface AppContextValue {
  user: UserProfile | null;
  settings: AppSettings;
  activeSession: VerificationSession | null;
  notifications: NotificationItem[];
  unreadCount: number;
  isBooting: boolean;
  bootError: string | null;
  supabaseReady: boolean;
  toastMessage: { text: string; tone: 'info' | 'success' | 'error' } | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  retryBoot: () => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<UserProfile, 'nama' | 'nip' | 'jabatan' | 'unit' | 'avatar'>>
  ) => Promise<void>;
  uploadUserAvatar: (file: File) => Promise<string>;
  updateSettings: (patch: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
  loadPatientVerificationByQrId: (
    qrId: string,
    options?: { forceReload?: boolean }
  ) => Promise<VerificationSession>;
  startVerificationFromScan: (rawQr: string) => Promise<{ qrId: string; session: VerificationSession }>;
  startVerificationForPatient: (
    patient: Patient,
    plan?: SurgicalPlan
  ) => Promise<VerificationSession>;
  selectSurgicalSide: (side: SisiOperasi) => Promise<VerificationSession>;
  toggleChecklistItem: (phaseId: ChecklistPhaseId, itemId: string) => Promise<void>;
  confirmChecklistPhase: (phaseId: ChecklistPhaseId) => Promise<void>;
  completeVerificationSession: () => Promise<VerificationSession>;
  clearActiveSession: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    id: 'app-settings',
    colorScheme: 'system',
    soundFeedback: true,
    vibrationFeedback: true,
  });
  const [activeSession, setActiveSession] = useState<VerificationSession | null>(null);
  const activeSessionRef = useRef<VerificationSession | null>(null);
  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isBooting, setIsBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(
    isSupabaseConfigured ? null : missingSupabaseMessage
  );
  const [bootTick, setBootTick] = useState(0);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    tone: 'info' | 'success' | 'error';
  } | null>(null);

  const showToast = useCallback(
    (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
      setToastMessage({ text, tone });
      window.setTimeout(() => {
        setToastMessage((prev) => (prev?.text === text ? null : prev));
      }, 3800);
    },
    []
  );

  const retryBoot = useCallback(() => {
    setBootError(isSupabaseConfigured ? null : missingSupabaseMessage);
    setIsBooting(true);
    setBootTick((t) => t + 1);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const list = await repositories.notifications.list();
      setNotifications(list);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        const [loadedSettings, loadedSession] = await Promise.all([
          repositories.settings.get(),
          repositories.verifications.getActiveSession(),
        ]);
        if (!mounted) return;
        setSettings(loadedSettings);
        applyColorScheme(loadedSettings.colorScheme);
        setActiveSession(loadedSession);

        if (!isSupabaseConfigured) {
          setBootError(missingSupabaseMessage);
          return;
        }

        setBootError(null);
        const currentUser = await repositories.auth.getCurrentUser();
        if (!mounted) return;
        setUser(currentUser);
        if (currentUser) {
          const list = await repositories.notifications.list().catch(() => []);
          if (mounted) setNotifications(list);
        }

        unsubscribe = repositories.auth.onAuthStateChange((nextUser) => {
          if (!mounted) return;
          setUser(nextUser);
          if (nextUser) {
            repositories.notifications
              .list()
              .then((list) => {
                if (mounted) setNotifications(list);
              })
              .catch(() => {});
          } else {
            setNotifications([]);
          }
        });
      } catch (err) {
        if (mounted) {
          setBootError(
            err instanceof Error
              ? err.message
              : 'Gagal menghubungkan ke layanan autentikasi Supabase.'
          );
        }
      } finally {
        if (mounted) setIsBooting(false);
      }
    })();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === COLOR_SCHEME_KEY) {
        const val = (e.newValue as ColorSchemePreference | null) ?? 'system';
        applyColorScheme(val);
        setSettings((prev) => ({ ...prev, colorScheme: val }));
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      mounted = false;
      unsubscribe?.();
      window.removeEventListener('storage', handleStorage);
    };
  }, [bootTick]);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await repositories.auth.loginWithEmail(email, password);
    setUser(loggedIn);
    const list = await repositories.notifications.list().catch(() => []);
    setNotifications(list);
    return loggedIn;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await repositories.auth.requestPasswordReset(email);
  }, []);

  const logout = useCallback(async () => {
    await repositories.auth.logout();
    setUser(null);
    setActiveSession(null);
    setNotifications([]);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'nama' | 'nip' | 'jabatan' | 'unit' | 'avatar'>>) => {
      if (!user) return;
      const updated = await repositories.auth.updateProfile(user.id, patch);
      setUser(updated);
      showToast('Profil petugas berhasil diperbarui.', 'success');
    },
    [user, showToast]
  );

  const uploadUserAvatar = useCallback(
    async (file: File) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      return repositories.auth.uploadAvatar(user.id, file);
    },
    [user]
  );

  const updateSettings = useCallback(
    async (patch: Partial<Omit<AppSettings, 'id'>>) => {
      const updated = await repositories.settings.update(patch);
      setSettings(updated);
      if (patch.colorScheme) {
        applyColorScheme(patch.colorScheme);
      }
      showToast('Pengaturan aplikasi disimpan.', 'success');
    },
    [showToast]
  );

  const startVerificationForPatient = useCallback(
    async (patient: Patient, existingPlan?: SurgicalPlan) => {
      if (!user) {
        throw new Error('Silakan masuk sebagai petugas terlebih dahulu.');
      }
      if (!patient.isActive) {
        throw new Error(
          `Pasien ${patient.nama} (${patient.noRM}) berstatus NONAKTIF. Hubungi Admin untuk mengaktifkan sebelum tindakan.`
        );
      }

      const plan = existingPlan ?? (await repositories.plans.getByPatientId(patient.id));
      const comparison = comparePatientWithSurgicalPlan(patient, plan);
      const now = new Date().toISOString();

      const session: VerificationSession = {
        id: `verif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        patientId: patient.id,
        patientSnapshot: patient,
        planSnapshot: plan,
        dataComparison: comparison,
        selectedSide: null, // MUST start empty!
        siteMatched: false,
        checklist: createInitialChecklist(),
        status: comparison.isMatch ? 'in_progress' : 'blocked_mismatch',
        blockedReason: comparison.isMatch ? undefined : comparison.reason,
        startedAt: now,
        startedByName: user.nama,
        startedByNip: user.nip || '-',
      };

      await repositories.verifications.saveActiveSession(session);
      setActiveSession(session);

      if (!comparison.isMatch) {
        triggerFeedback(settings, 'error');
        await repositories.notifications
          .add({
            title: 'Peringatan Ketidaksesuaian Data',
            message: `Verifikasi untuk ${patient.nama} (${patient.noRM}) diblokir: ${comparison.reason}`,
            type: 'warning',
          })
          .catch(() => {});
        await refreshNotifications();
      } else {
        triggerFeedback(settings, 'success');
      }

      return session;
    },
    [user, settings, refreshNotifications]
  );

  const loadPatientVerificationByQrId = useCallback(
    async (rawQrId: string, options?: { forceReload?: boolean }) => {
      const qrId = normalizeQrToken(rawQrId);
      if (!qrId) {
        throw new Error('Kode QR tidak valid atau kosong.');
      }

      const existing = activeSessionRef.current;
      if (
        !options?.forceReload &&
        existing &&
        existing.patientSnapshot?.qrId?.toLowerCase() === qrId.toLowerCase() &&
        existing.status !== 'completed'
      ) {
        return existing;
      }

      const found = await repositories.patients.getByQrId(qrId);
      if (!found) {
        throw new Error(
          `QR Code tidak dikenal. ID "${qrId}" tidak terdaftar pada sistem QR-SURGERY.`
        );
      }
      if (!found.patient.isActive) {
        throw new Error(
          `Pasien ${found.patient.nama} (${found.patient.noRM}) saat ini berstatus NONAKTIF. Verifikasi diblokir.`
        );
      }
      return startVerificationForPatient(found.patient, found.plan);
    },
    [startVerificationForPatient]
  );

  const startVerificationFromScan = useCallback(
    async (rawQr: string) => {
      const parsed = parseQrPayload(rawQr);
      if (parsed.kind !== 'patient' || !parsed.qrId) {
        throw new Error(
          'QR Code tidak valid. Pastikan QR berasal dari gelang pasien QR-SURGERY (format URL /p/<id> atau QRS-PAT-...).'
        );
      }
      const session = await loadPatientVerificationByQrId(parsed.qrId, { forceReload: true });
      return { qrId: session.patientSnapshot.qrId, session };
    },
    [loadPatientVerificationByQrId]
  );

  const selectSurgicalSide = useCallback(
    async (side: SisiOperasi) => {
      if (!activeSession || !user) {
        throw new Error('Tidak ada sesi verifikasi aktif.');
      }
      const expectedSide = activeSession.planSnapshot?.sisi ?? activeSession.patientSnapshot.sisi;
      const result = compareSurgicalSide(side, expectedSide);
      const now = new Date().toISOString();

      const updated: VerificationSession = {
        ...activeSession,
        selectedSide: side,
        siteMatched: result.status === 'match',
        siteVerifiedAt: now,
        siteVerifiedByName: user.nama,
        siteVerifiedByNip: user.nip || '-',
        status:
          activeSession.dataComparison.isMatch && result.status === 'match'
            ? 'in_progress'
            : result.status === 'mismatch'
              ? 'blocked_mismatch'
              : activeSession.status,
        blockedReason: result.status === 'mismatch' ? result.message : undefined,
      };

      await repositories.verifications.saveActiveSession(updated);
      setActiveSession(updated);
      triggerFeedback(settings, result.status === 'match' ? 'success' : 'error');
      return updated;
    },
    [activeSession, user, settings]
  );

  const toggleChecklistItem = useCallback(
    async (phaseId: ChecklistPhaseId, itemId: string) => {
      if (!activeSession || !user) return;
      const phase = activeSession.checklist[phaseId];
      if (phaseId === 'time_out' && !activeSession.checklist.sign_in.completed) return;
      if (phaseId === 'sign_out' && !activeSession.checklist.time_out.completed) return;

      const now = new Date().toISOString();
      const updatedItems = phase.items.map((item) => {
        if (item.id !== itemId) return item;
        const nextChecked = !item.checked;
        return {
          ...item,
          checked: nextChecked,
          checkedAt: nextChecked ? now : undefined,
          checkedByName: nextChecked ? user.nama : undefined,
          checkedByNip: nextChecked ? user.nip || '-' : undefined,
        };
      });

      const allChecked = updatedItems.every((i) => i.checked);
      const updated: VerificationSession = {
        ...activeSession,
        checklist: {
          ...activeSession.checklist,
          [phaseId]: {
            ...phase,
            items: updatedItems,
            completed: allChecked ? phase.completed : false,
          },
        },
      };

      triggerFeedback(settings, 'tap');
      await repositories.verifications.saveActiveSession(updated);
      setActiveSession(updated);
    },
    [activeSession, user, settings]
  );

  const confirmChecklistPhase = useCallback(
    async (phaseId: ChecklistPhaseId) => {
      if (!activeSession || !user) return;
      const phase = activeSession.checklist[phaseId];
      if (!phase.items.every((i) => i.checked)) {
        throw new Error('Semua butir pemeriksaan pada tahap ini wajib dicentang.');
      }

      const now = new Date().toISOString();
      const updated: VerificationSession = {
        ...activeSession,
        checklist: {
          ...activeSession.checklist,
          [phaseId]: {
            ...phase,
            completed: true,
            verifiedAt: now,
            verifiedByName: user.nama,
            verifiedByNip: user.nip || '-',
          },
        },
      };

      triggerFeedback(settings, 'success');
      await repositories.verifications.saveActiveSession(updated);
      setActiveSession(updated);
    },
    [activeSession, user, settings]
  );

  const completeVerificationSession = useCallback(async () => {
    if (!activeSession || !user) {
      throw new Error('Tidak ada sesi verifikasi aktif.');
    }
    const progress = getChecklistProgress(activeSession.checklist);
    if (
      !activeSession.dataComparison.isMatch ||
      !activeSession.siteMatched ||
      !progress.isAllComplete
    ) {
      throw new Error(
        'Verifikasi belum dapat diselesaikan: pastikan data cocok, lokasi sesuai, dan seluruh checklist 3/3 lengkap.'
      );
    }

    const now = new Date().toISOString();
    const completed: VerificationSession = {
      ...activeSession,
      status: 'completed',
      completedAt: now,
      completedByName: user.nama,
      completedByNip: user.nip || '-',
    };

    await repositories.verifications.saveCompletedOrBlocked(completed);
    await repositories.verifications.saveActiveSession(null);
    await repositories.notifications
      .add({
        title: 'Verifikasi Operasi Berhasil',
        message: `${completed.patientSnapshot.nama} (${completed.patientSnapshot.rencanaOperasi}) selesai diverifikasi 3/3 tahap oleh ${user.nama}.`,
        type: 'success',
      })
      .catch(() => {});
    await refreshNotifications();
    setActiveSession(null);
    triggerFeedback(settings, 'success');
    return completed;
  }, [activeSession, user, settings, refreshNotifications]);

  const clearActiveSession = useCallback(async () => {
    await repositories.verifications.saveActiveSession(null);
    setActiveSession(null);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await repositories.notifications.markAllRead();
    await refreshNotifications();
  }, [refreshNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      settings,
      activeSession,
      notifications,
      unreadCount,
      isBooting,
      bootError,
      supabaseReady: isSupabaseConfigured,
      toastMessage,
      showToast,
      retryBoot,
      login,
      requestPasswordReset,
      logout,
      updateProfile,
      uploadUserAvatar,
      updateSettings,
      loadPatientVerificationByQrId,
      startVerificationFromScan,
      startVerificationForPatient,
      selectSurgicalSide,
      toggleChecklistItem,
      confirmChecklistPhase,
      completeVerificationSession,
      clearActiveSession,
      markAllNotificationsRead,
      refreshNotifications,
    }),
    [
      user,
      settings,
      activeSession,
      notifications,
      unreadCount,
      isBooting,
      bootError,
      toastMessage,
      showToast,
      retryBoot,
      login,
      requestPasswordReset,
      logout,
      updateProfile,
      uploadUserAvatar,
      updateSettings,
      loadPatientVerificationByQrId,
      startVerificationFromScan,
      startVerificationForPatient,
      selectSurgicalSide,
      toggleChecklistItem,
      confirmChecklistPhase,
      completeVerificationSession,
      clearActiveSession,
      markAllNotificationsRead,
      refreshNotifications,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider.');
  return ctx;
}
