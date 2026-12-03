import type {
  ChecklistPhaseId,
  ChecklistPhaseRecord,
  ComparisonFieldDiff,
  DataComparisonResult,
  Patient,
  SisiOperasi,
  SurgicalPlan,
} from '../types/domain';

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Compares scanned patient record against active surgical plan.
 * Never returns a hardcoded "sesuai" — always compares real fields.
 */
export function comparePatientWithSurgicalPlan(
  patient: Patient,
  plan: SurgicalPlan | undefined
): DataComparisonResult {
  if (!plan) {
    return {
      isMatch: false,
      diffs: [],
      reason:
        'Tidak ditemukan jadwal/rencana operasi aktif untuk pasien ini. Verifikasi dihentikan demi keselamatan pasien.',
    };
  }

  if (plan.status === 'dibatalkan') {
    return {
      isMatch: false,
      diffs: [],
      reason:
        'Rencana operasi untuk pasien ini berstatus DIBATALKAN. Hubungi dokter penanggung jawab sebelum melanjutkan.',
    };
  }

  const diffs: ComparisonFieldDiff[] = [
    {
      field: 'noRM',
      label: 'No. Rekam Medis',
      patientValue: patient.noRM,
      planValue: plan.noRM,
      matched: normalizeText(patient.noRM) === normalizeText(plan.noRM),
    },
    {
      field: 'nama',
      label: 'Nama Pasien',
      patientValue: patient.nama,
      planValue: plan.namaPasien,
      matched: normalizeText(patient.nama) === normalizeText(plan.namaPasien),
    },
    {
      field: 'diagnosis',
      label: 'Diagnosis',
      patientValue: patient.diagnosis,
      planValue: plan.diagnosis,
      matched: normalizeText(patient.diagnosis) === normalizeText(plan.diagnosis),
    },
    {
      field: 'tindakan',
      label: 'Tindakan Operasi',
      patientValue: patient.rencanaOperasi,
      planValue: plan.tindakan,
      matched: normalizeText(patient.rencanaOperasi) === normalizeText(plan.tindakan),
    },
    {
      field: 'lokasi',
      label: 'Lokasi & Sisi',
      patientValue: `${patient.lokasiOperasi}${patient.sisi !== 'Tengah' ? ` ${patient.sisi}` : ''}`,
      planValue: `${plan.lokasiOperasi}${plan.sisi !== 'Tengah' ? ` ${plan.sisi}` : ''}`,
      matched:
        normalizeText(patient.lokasiOperasi) === normalizeText(plan.lokasiOperasi) &&
        normalizeText(patient.sisi) === normalizeText(plan.sisi),
    },
  ];

  const mismatchedFields = diffs.filter((d) => !d.matched);
  if (mismatchedFields.length > 0) {
    return {
      isMatch: false,
      diffs,
      reason: `Ketidaksesuaian ditemukan pada: ${mismatchedFields.map((m) => m.label).join(', ')}.`,
    };
  }

  return {
    isMatch: true,
    diffs,
  };
}

/**
 * Evaluates whether the nurse-selected surgical side matches the surgical plan/consent.
 */
export function compareSurgicalSide(
  selectedSide: SisiOperasi | null,
  expectedSide: SisiOperasi
): { status: 'unselected' | 'match' | 'mismatch'; message: string } {
  if (!selectedSide) {
    return {
      status: 'unselected',
      message: 'Pilih sisi operasi (Kanan / Kiri) sesuai hasil pemeriksaan fisik pasien.',
    };
  }
  if (selectedSide === expectedSide) {
    return {
      status: 'match',
      message: 'Lokasi Sesuai Dengan Persetujuan Operasi',
    };
  }
  return {
    status: 'mismatch',
    message: `PERINGATAN KESELAMATAN: Anda memilih sisi ${selectedSide}, sedangkan persetujuan operasi tercatat untuk sisi ${expectedSide}. Proses dilanjutkan diblokir!`,
  };
}

export function createInitialChecklist(): Record<ChecklistPhaseId, ChecklistPhaseRecord> {
  return {
    sign_in: {
      id: 'sign_in',
      order: 1,
      title: 'Sign In',
      subtitle: 'Verifikasi pasien & persetujuan operasi',
      completed: false,
      items: [
        {
          id: 'si-1',
          label: 'Identitas pasien, No. RM, dan gelang QR terkonfirmasi cocok',
          checked: false,
        },
        {
          id: 'si-2',
          label: 'Prosedur, lokasi, dan sisi operasi sudah ditandai (site marking)',
          checked: false,
        },
        {
          id: 'si-3',
          label: 'Lembar persetujuan operasi (informed consent) telah ditandatangani',
          checked: false,
        },
        {
          id: 'si-4',
          label: 'Mesin anestesi, pulse oximeter, & riwayat alergi telah diperiksa',
          checked: false,
        },
      ],
    },
    time_out: {
      id: 'time_out',
      order: 2,
      title: 'Time Out',
      subtitle: 'Konfirmasi bersama tim operasi',
      completed: false,
      items: [
        {
          id: 'to-1',
          label: 'Seluruh anggota tim (bedah, anestesi, perawat) perkenalkan nama & peran',
          checked: false,
        },
        {
          id: 'to-2',
          label: 'Konfirmasi verbal ulang nama pasien, tindakan, dan sisi insisi',
          checked: false,
        },
        {
          id: 'to-3',
          label: 'Profilaksis antibiotik telah diberikan ≤ 60 menit sebelum insisi',
          checked: false,
        },
        {
          id: 'to-4',
          label: 'Pencitraan medis (X-Ray/MRI/CT) & kesiapan instrumen steril terpasang',
          checked: false,
        },
      ],
    },
    sign_out: {
      id: 'sign_out',
      order: 3,
      title: 'Sign Out',
      subtitle: 'Pemeriksaan akhir sebelum pasien keluar',
      completed: false,
      items: [
        {
          id: 'so-1',
          label: 'Nama tindakan operasi yang dilakukan telah dicatat dengan akurat',
          checked: false,
        },
        {
          id: 'so-2',
          label: 'Penghitungan akhir kasa, jarum, dan instrumen bedah dinyatakan lengkap',
          checked: false,
        },
        {
          id: 'so-3',
          label: 'Spesimen jaringan (bila ada) telah diberi label identitas pasien',
          checked: false,
        },
        {
          id: 'so-4',
          label: 'Rencana pemulihan pascaoperasi & catatan khusus tim telah disampaikan',
          checked: false,
        },
      ],
    },
  };
}

export function getChecklistProgress(
  checklist: Record<ChecklistPhaseId, ChecklistPhaseRecord>
): { completedPhases: number; totalPhases: 3; isAllComplete: boolean } {
  const phases: ChecklistPhaseId[] = ['sign_in', 'time_out', 'sign_out'];
  const completedPhases = phases.filter((key) => checklist[key].completed).length;
  return {
    completedPhases,
    totalPhases: 3,
    isAllComplete: completedPhases === 3,
  };
}
