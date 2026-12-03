# Integrasi Supabase QR-SURGERY

Repositori data aktif aplikasi berada di `src/data/supabase/repositories.ts` dan menggunakan kontrak di `src/data/repositories/interfaces.ts`.

- Skema tabel, relasi, Storage bucket `surgical-photos`, dan kebijakan Row Level Security (RLS) berada di [`supabase/schema.sql`](../../../supabase/schema.sql).
- Kredensial dibaca dari `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di `src/lib/supabase.ts`.
