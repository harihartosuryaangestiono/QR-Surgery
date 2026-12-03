/**
 * Generates an opaque, non-PII random QR identifier for a patient.
 * Safety rule: QR codes must NEVER contain patient names, medical record numbers, DOB, or diagnoses.
 */
export function generateOpaqueQrId(): string {
  const bytes = new Uint8Array(7);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const alphabet = '23456789abcdefghjkmnpqrstuvwxyz';
  let token = '';
  for (const byte of bytes) {
    token += alphabet[byte % alphabet.length];
    token += alphabet[(byte >> 3) % alphabet.length];
  }
  return token.slice(0, 12);
}

/**
 * Builds the canonical URL encoded inside the patient wristband QR Code:
 * https://<domain>/p/<id-acak>
 */
export function buildPatientQrUrl(qrId: string): string {
  const envBase = import.meta.env.VITE_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');
  const origin =
    envBase ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://qr-surgery.app');
  return `${origin}/p/${encodeURIComponent(qrId)}`;
}

/**
 * Normalizes a raw QR token or path segment (handles legacy prefixes like QRSURG: or QRS-ID:).
 */
export function normalizeQrToken(rawId: string): string {
  let clean = rawId.trim();
  if (clean.toUpperCase().startsWith('QRSURG:')) {
    clean = clean.slice('QRSURG:'.length).trim();
  } else if (clean.toUpperCase().startsWith('QRS-ID:')) {
    clean = clean.slice('QRS-ID:'.length).trim();
  }
  return clean;
}

/**
 * Extracts the opaque patient ID from a scanned QR string.
 * Supports:
 * - Full URLs (`https://<domain>/p/<id-acak>`, including legacy `/p/QRS-PAT-...`)
 * - Relative paths (`/p/<id-acak>`)
 * - Legacy QR payloads (`QRS-PAT-...`, `QRSURG:QRS-PAT-...`, `QRS-ID:...`)
 * - Raw opaque alphanumeric IDs
 */
export function parseQrPayload(rawText: string): {
  kind: 'patient' | 'unknown';
  qrId: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { kind: 'unknown', qrId: '' };
  }

  // 1. Match full URL containing /p/<id>
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const match = url.pathname.match(/\/p\/([^/]+)\/?$/i);
      if (match?.[1]) {
        const candidate = normalizeQrToken(decodeURIComponent(match[1]));
        if (/^[A-Za-z0-9_-]{4,64}$/.test(candidate)) {
          return { kind: 'patient', qrId: candidate };
        }
      }
    }
  } catch {
    // Fall through to path/token check
  }

  // 2. Match relative path /p/<id>
  const pathMatch = trimmed.match(/^\/?p\/([^/?#]+)\/?/i);
  if (pathMatch?.[1]) {
    const candidate = normalizeQrToken(decodeURIComponent(pathMatch[1]));
    if (/^[A-Za-z0-9_-]{4,64}$/.test(candidate)) {
      return { kind: 'patient', qrId: candidate };
    }
  }

  // 3. Match legacy QRS-PAT-... or prefixed QRSURG:/QRS-ID: or raw token
  const normalized = normalizeQrToken(trimmed);
  if (/^QRS-PAT-[A-Za-z0-9_-]{4,64}$/i.test(normalized)) {
    return { kind: 'patient', qrId: normalized.toUpperCase() };
  }
  if (/^[A-Za-z0-9_-]{6,64}$/.test(normalized)) {
    return { kind: 'patient', qrId: normalized };
  }

  return { kind: 'unknown', qrId: '' };
}
