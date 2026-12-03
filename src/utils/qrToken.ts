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
 * Extracts the opaque patient ID from a scanned QR string.
 * Supports full URLs (`https://<domain>/p/<id-acak>`), relative paths (`/p/<id-acak>`),
 * or raw opaque IDs.
 */
export function parseQrPayload(rawText: string): {
  kind: 'patient' | 'unknown';
  qrId: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { kind: 'unknown', qrId: '' };
  }

  // Match URL or path containing /p/<id>
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const match = url.pathname.match(/^\/p\/([A-Za-z0-9_-]{4,64})\/?$/);
      if (match?.[1]) {
        return { kind: 'patient', qrId: decodeURIComponent(match[1]) };
      }
    }
  } catch {
    // Fall through to path/token check
  }

  const pathMatch = trimmed.match(/^\/p\/([A-Za-z0-9_-]{4,64})\/?$/);
  if (pathMatch?.[1]) {
    return { kind: 'patient', qrId: decodeURIComponent(pathMatch[1]) };
  }

  if (/^[A-Za-z0-9_-]{6,64}$/.test(trimmed)) {
    return { kind: 'patient', qrId: trimmed };
  }

  return { kind: 'unknown', qrId: '' };
}
