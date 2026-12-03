import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, KeyRound, ShieldCheck } from 'lucide-react';
import { MobileFrameLayout } from '../components/layout/MobileFrameLayout';
import { QrScannerBox } from '../components/qr/QrScannerBox';
import { useApp } from '../context/AppContext';
import { parseQrPayload } from '../utils/qrToken';

export function ScanQrPage() {
  const navigate = useNavigate();
  const { clearActiveSession, showToast } = useApp();
  const [scanError, setScanError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const navigatingRef = useRef(false);

  useEffect(() => {
    document.title = 'Scan QR Code | QR-SURGERY';
    navigatingRef.current = false;
  }, []);

  const handleQrDetected = useCallback(
    async (rawQr: string): Promise<boolean> => {
      if (navigatingRef.current) return true;
      setScanError(null);

      const parsed = parseQrPayload(rawQr);
      if (parsed.kind !== 'patient' || !parsed.qrId) {
        const msg =
          'QR Code tidak valid. Pastikan QR berasal dari gelang pasien QR-SURGERY.';
        console.error('[QR-SURGERY ScanQrPage] Invalid QR payload:', rawQr);
        setScanError(msg);
        showToast(msg, 'error');
        return false;
      }

      navigatingRef.current = true;
      setProcessing(true);
      try {
        // Clear any previous patient and verification selections before opening the new patient
        await clearActiveSession();
        navigate(`/p/${encodeURIComponent(parsed.qrId)}`);
        return true;
      } catch (err) {
        navigatingRef.current = false;
        console.error('[QR-SURGERY ScanQrPage] Navigation/clear error:', err);
        const msg = err instanceof Error ? err.message : 'Gagal membuka profil pasien.';
        setScanError(msg);
        showToast(msg, 'error');
        return false;
      } finally {
        setProcessing(false);
      }
    },
    [clearActiveSession, navigate, showToast]
  );

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (processing) return;
    await handleQrDetected(manualInput);
  };

  return (
    <MobileFrameLayout title="Scan QR Code" showBack onBack={() => navigate('/beranda')}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <QrScannerBox
          instruction="Arahkan kamera ke QR Code pada gelang pasien"
          onScanSuccess={handleQrDetected}
        />

        {scanError ? (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] text-xs font-bold flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{scanError}</span>
          </div>
        ) : null}

        {/* Privacy & Direct Camera Scan Info */}
        <div className="p-3.5 rounded-2xl med-card-muted flex items-start gap-2.5 text-xs">
          <ShieldCheck
            className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-[var(--text-secondary)] leading-relaxed">
            <strong>Scan Langsung & Aman:</strong> QR gelang berisi tautan <code>/p/&lt;id-acak&gt;</code> tanpa data pribadi. Bisa dipindai lewat pemindai ini maupun kamera bawaan HP.
          </p>
        </div>

        {/* Manual QR ID Fallback */}
        <form onSubmit={handleManualSubmit} className="med-card rounded-[22px] p-4 space-y-2.5">
          <label
            htmlFor="manual-qr-id"
            className="text-xs font-extrabold text-[var(--brand-accent-text)] flex items-center gap-1.5"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>Input Manual ID Gelang (Darurat)</span>
          </label>
          <div className="flex gap-2">
            <input
              id="manual-qr-id"
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Tempel URL atau ID gelang..."
              className="med-input flex-1 rounded-2xl px-3.5 text-xs font-semibold"
            />
            <button
              type="submit"
              disabled={processing || !manualInput.trim()}
              className="min-h-12 px-4 rounded-2xl med-gradient-btn text-white text-xs font-bold disabled:opacity-45 shrink-0"
            >
              {processing ? 'Buka...' : 'Buka'}
            </button>
          </div>
        </form>
      </motion.div>
    </MobileFrameLayout>
  );
}
