-- ============================================================================
-- QR-SURGERY: Skema Database PostgreSQL, Relasi, Storage, dan RLS (Supabase)
-- Jalankan seluruh skrip ini melalui Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tabel Profil Petugas (terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'nurse' CHECK (role IN ('admin', 'nurse')),
  nama text NOT NULL,
  nip text NOT NULL DEFAULT '',
  jabatan text NOT NULL DEFAULT 'Perawat Bedah',
  unit text NOT NULL DEFAULT 'Instalasi Bedah Sentral (IBS)',
  avatar_url text NOT NULL DEFAULT 'nurse-female',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Tabel Pasien
CREATE TABLE IF NOT EXISTS public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_id text NOT NULL UNIQUE,
  no_rm text NOT NULL UNIQUE,
  nama text NOT NULL,
  tanggal_lahir date NOT NULL,
  jenis_kelamin text NOT NULL CHECK (jenis_kelamin IN ('Laki-laki', 'Perempuan')),
  diagnosis text NOT NULL,
  rencana_operasi text NOT NULL,
  lokasi_operasi text NOT NULL,
  sisi text NOT NULL CHECK (sisi IN ('Kanan', 'Kiri', 'Tengah')),
  ruang_rawat text NOT NULL DEFAULT 'Rawat Inap',
  photo_url text NOT NULL DEFAULT 'male-adult',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_patients_qr_id ON public.patients(qr_id);
CREATE INDEX IF NOT EXISTS idx_patients_no_rm ON public.patients(no_rm);
CREATE INDEX IF NOT EXISTS idx_patients_is_active ON public.patients(is_active);

-- 4. Tabel Rencana / Jadwal Operasi
CREATE TABLE IF NOT EXISTS public.surgical_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL UNIQUE REFERENCES public.patients(id) ON DELETE CASCADE,
  no_rm text NOT NULL,
  nama_pasien text NOT NULL,
  diagnosis text NOT NULL,
  tindakan text NOT NULL,
  lokasi_operasi text NOT NULL,
  sisi text NOT NULL CHECK (sisi IN ('Kanan', 'Kiri', 'Tengah')),
  jadwal_operasi text NOT NULL DEFAULT 'Terjadwal',
  ruang_ok text NOT NULL DEFAULT 'OK-1 Bedah Sentral',
  dokter_bedah text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'terjadwal' CHECK (status IN ('terjadwal', 'selesai', 'dibatalkan')),
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Tabel Riwayat & Sesi Verifikasi Keselamatan
CREATE TABLE IF NOT EXISTS public.verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  patient_snapshot jsonb NOT NULL,
  plan_snapshot jsonb,
  data_comparison jsonb NOT NULL,
  selected_side text CHECK (selected_side IN ('Kanan', 'Kiri', 'Tengah')),
  site_matched boolean NOT NULL DEFAULT false,
  site_verified_at timestamptz,
  site_verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  site_verified_by_name text,
  site_verified_by_nip text,
  checklist jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('in_progress', 'blocked_mismatch', 'completed')),
  blocked_reason text,
  started_at timestamptz NOT NULL DEFAULT now(),
  started_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  started_by_name text NOT NULL,
  started_by_nip text NOT NULL,
  completed_at timestamptz,
  completed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed_by_name text,
  completed_by_nip text,
  CONSTRAINT chk_completed_requires_safety CHECK (
    status <> 'completed'
    OR (site_matched = true AND completed_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_verifications_started_at ON public.verifications(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_verifications_patient_id ON public.verifications(patient_id);

-- 6. Tabel Notifikasi & Status Baca Per Petugas
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_reads (
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);

-- ============================================================================
-- FUNGSI & TRIGGER KEAMANAN
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_patients_updated_at ON public.patients;
CREATE TRIGGER trg_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_surgical_plans_updated_at ON public.surgical_plans;
CREATE TRIGGER trg_surgical_plans_updated_at
  BEFORE UPDATE ON public.surgical_plans
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Helper role berbasis SECURITY DEFINER agar tidak memicu rekursi RLS
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', false);
$$;

-- Otomatis buat baris profiles saat user Auth baru terdaftar (default role = 'nurse')
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, nama, nip, jabatan, unit)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    'nurse',
    COALESCE(NEW.raw_user_meta_data ->> 'nama', split_part(COALESCE(NEW.email, 'Petugas'), '@', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'nip', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'jabatan', 'Perawat Bedah'),
    COALESCE(NEW.raw_user_meta_data ->> 'unit', 'Instalasi Bedah Sentral (IBS)')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Cegah eskalasi hak akses (non-admin dilarang mengubah kolom role miliknya sendiri)
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Izinkan jika dijalankan dari SQL Editor / service_role (auth.uid() IS NULL) atau oleh Admin
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Hanya Admin yang diizinkan mengubah peran pengguna.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_non_admin_role_change();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surgical_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- PATIENTS (Hanya Admin yang boleh INSERT, UPDATE, atau menonaktifkan)
DROP POLICY IF EXISTS "patients_select_authenticated" ON public.patients;
CREATE POLICY "patients_select_authenticated"
  ON public.patients FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "patients_insert_admin_only" ON public.patients;
CREATE POLICY "patients_insert_admin_only"
  ON public.patients FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "patients_update_admin_only" ON public.patients;
CREATE POLICY "patients_update_admin_only"
  ON public.patients FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "patients_delete_admin_only" ON public.patients;
CREATE POLICY "patients_delete_admin_only"
  ON public.patients FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- SURGICAL_PLANS (Hanya Admin yang boleh mengubah rencana operasi)
DROP POLICY IF EXISTS "plans_select_authenticated" ON public.surgical_plans;
CREATE POLICY "plans_select_authenticated"
  ON public.surgical_plans FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "plans_insert_admin_only" ON public.surgical_plans;
CREATE POLICY "plans_insert_admin_only"
  ON public.surgical_plans FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "plans_update_admin_only" ON public.surgical_plans;
CREATE POLICY "plans_update_admin_only"
  ON public.surgical_plans FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "plans_delete_admin_only" ON public.surgical_plans;
CREATE POLICY "plans_delete_admin_only"
  ON public.surgical_plans FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- VERIFICATIONS (Perawat & Admin boleh membaca dan membuat catatan verifikasi)
DROP POLICY IF EXISTS "verifications_select_authenticated" ON public.verifications;
CREATE POLICY "verifications_select_authenticated"
  ON public.verifications FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "verifications_insert_authenticated" ON public.verifications;
CREATE POLICY "verifications_insert_authenticated"
  ON public.verifications FOR INSERT
  TO authenticated
  WITH CHECK (started_by = auth.uid());

DROP POLICY IF EXISTS "verifications_update_owner_or_admin" ON public.verifications;
CREATE POLICY "verifications_update_owner_or_admin"
  ON public.verifications FOR UPDATE
  TO authenticated
  USING (started_by = auth.uid() OR public.is_admin())
  WITH CHECK (started_by = auth.uid() OR public.is_admin());

-- NOTIFICATIONS
DROP POLICY IF EXISTS "notifications_select_authenticated" ON public.notifications;
CREATE POLICY "notifications_select_authenticated"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "notifications_insert_authenticated" ON public.notifications;
CREATE POLICY "notifications_insert_authenticated"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "notification_reads_own" ON public.notification_reads;
CREATE POLICY "notification_reads_own"
  ON public.notification_reads FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- SUPABASE STORAGE: Bucket Foto Pasien & Avatar Petugas (Privat)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'surgical-photos',
  'surgical-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Petugas terautentikasi boleh melihat foto (via signed URL)
DROP POLICY IF EXISTS "storage_read_authenticated" ON storage.objects;
CREATE POLICY "storage_read_authenticated"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'surgical-photos');

-- Hanya Admin yang boleh mengunggah/mengubah foto pasien di folder patients/
DROP POLICY IF EXISTS "storage_patients_admin_insert" ON storage.objects;
CREATE POLICY "storage_patients_admin_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'surgical-photos'
    AND (
      (storage.foldername(name))[1] = 'patients' AND public.is_admin()
      OR (storage.foldername(name))[1] = 'avatars' AND auth.uid() IS NOT NULL
    )
  );

DROP POLICY IF EXISTS "storage_patients_admin_update" ON storage.objects;
CREATE POLICY "storage_patients_admin_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'surgical-photos'
    AND (
      (storage.foldername(name))[1] = 'patients' AND public.is_admin()
      OR (storage.foldername(name))[1] = 'avatars' AND owner = auth.uid()
    )
  );

DROP POLICY IF EXISTS "storage_patients_admin_delete" ON storage.objects;
CREATE POLICY "storage_patients_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'surgical-photos'
    AND (
      (storage.foldername(name))[1] = 'patients' AND public.is_admin()
      OR (storage.foldername(name))[1] = 'avatars' AND owner = auth.uid()
    )
  );
