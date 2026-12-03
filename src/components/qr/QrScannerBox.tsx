import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Flashlight, ImageUp, RefreshCw } from 'lucide-react';

interface QrScannerBoxProps {
  /** Return false (or throw) to keep/resume scanner on error; resolve true/void on navigation */
  onScanSuccess: (decodedText: string) => Promise<boolean | void> | boolean | void;
  instruction?: string;
  compact?: boolean;
}

export function QrScannerBox({
  onScanSuccess,
  instruction = 'Arahkan kamera ke QR Code pada gelang pasien',
  compact = false,
}: QrScannerBoxProps) {
  const rawId = useId();
  const containerId = `qr-reader-${rawId.replace(/:/g, '')}`;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isRunningRef = useRef(false);
  const stopPromiseRef = useRef<Promise<void> | null>(null);
  const hasScannedRef = useRef(false);
  const mountedRef = useRef(true);
  const onScanSuccessRef = useRef(onScanSuccess);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'stopped' | 'error'>(
    'starting'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(true);
  const [restartKey, setRestartKey] = useState(0);

  const stopMediaTracksInContainer = useCallback(() => {
    try {
      const container = document.getElementById(containerId);
      const videos = container?.querySelectorAll('video') ?? [];
      videos.forEach((video) => {
        const stream = video.srcObject as MediaStream | null;
        if (stream) {
          stream.getTracks().forEach((track) => {
            try {
              track.stop();
            } catch {
              // ignore
            }
          });
          video.srcObject = null;
        }
      });
    } catch {
      // ignore
    }
  }, [containerId]);

  const stopScannerSafely = useCallback(async () => {
    if (stopPromiseRef.current) {
      return stopPromiseRef.current;
    }

    const runStop = async () => {
      const instance = scannerRef.current;
      const wasRunning = isRunningRef.current;
      isRunningRef.current = false;

      if (instance && wasRunning) {
        try {
          await instance.stop();
        } catch (err) {
          console.warn('[QR-SURGERY] html5-qrcode stop warning:', err);
        }
      }

      stopMediaTracksInContainer();

      if (instance) {
        try {
          instance.clear();
        } catch {
          // ignore if DOM node already detached
        }
      }
      scannerRef.current = null;
    };

    const promise = runStop().finally(() => {
      stopPromiseRef.current = null;
    });
    stopPromiseRef.current = promise;
    return promise;
  }, [stopMediaTracksInContainer]);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    hasScannedRef.current = false;

    const startCamera = async () => {
      // Ensure any prior instance is fully stopped before starting a new one
      await stopScannerSafely();
      if (cancelled) return;

      try {
        const html5QrCode = new Html5Qrcode(containerId, { verbose: false });
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: compact ? { width: 190, height: 190 } : { width: 225, height: 225 },
            aspectRatio: 1,
          },
          async (decodedText) => {
            if (hasScannedRef.current || cancelled) return;
            hasScannedRef.current = true;

            // Stop camera completely BEFORE triggering navigation or callback
            await stopScannerSafely();
            if (mountedRef.current) {
              setTorchOn(false);
              setCameraState('stopped');
            }

            try {
              const result = await onScanSuccessRef.current(decodedText);
              if (result === false && mountedRef.current && !cancelled) {
                hasScannedRef.current = false;
                setCameraState('starting');
                setRestartKey((k) => k + 1);
              }
            } catch (err) {
              console.error('[QR-SURGERY] Scan callback error:', err);
              if (mountedRef.current && !cancelled) {
                hasScannedRef.current = false;
                setCameraState('starting');
                setRestartKey((k) => k + 1);
              }
            }
          },
          () => {
            // Ignore frame-by-frame decode misses
          }
        );

        if (cancelled) {
          isRunningRef.current = true;
          await stopScannerSafely();
          return;
        }

        isRunningRef.current = true;
        if (mountedRef.current) {
          setCameraState('active');
        }
      } catch (err) {
        console.error('[QR-SURGERY] Camera start error:', err);
        isRunningRef.current = false;
        stopMediaTracksInContainer();
        if (!cancelled && mountedRef.current) {
          setCameraState('error');
          const msg =
            err instanceof Error
              ? err.message
              : 'Kamera tidak tersedia atau izin kamera ditolak.';
          setErrorMsg(
            msg.includes('Permission') || msg.includes('NotAllowed')
              ? 'Izin kamera belum diberikan. Aktifkan izin kamera di Safari/browser atau gunakan unggah gambar QR.'
              : 'Kamera tidak dapat diakses di perangkat ini. Anda dapat mengunggah gambar QR atau memasukkan ID gelang secara manual.'
          );
        }
      }
    };

    startCamera();

    return () => {
      mountedRef.current = false;
      cancelled = true;
      void stopScannerSafely();
    };
  }, [containerId, compact, restartKey, stopScannerSafely, stopMediaTracksInContainer]);

  const handleToggleTorch = async () => {
    const instance = scannerRef.current;
    if (!instance || cameraState !== 'active' || !isRunningRef.current) return;
    try {
      const next = !torchOn;
      await instance.applyVideoConstraints({
        advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || hasScannedRef.current) return;
    hasScannedRef.current = true;

    try {
      // Stop live camera cleanly before scanning uploaded file & navigating
      await stopScannerSafely();
      if (mountedRef.current) {
        setTorchOn(false);
        setCameraState('stopped');
      }

      const fileScanner = new Html5Qrcode(containerId, { verbose: false });
      const text = await fileScanner.scanFile(file, false);
      try {
        fileScanner.clear();
      } catch {
        // ignore
      }

      const result = await onScanSuccessRef.current(text);
      if (result === false && mountedRef.current) {
        hasScannedRef.current = false;
        setCameraState('starting');
        setRestartKey((k) => k + 1);
      }
    } catch (err) {
      console.error('[QR-SURGERY] Upload QR scan error:', err);
      hasScannedRef.current = false;
      if (mountedRef.current) {
        setErrorMsg('Gambar yang diunggah tidak memuat QR Code yang terbaca.');
        setCameraState('error');
      }
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div
        className={`relative w-full overflow-hidden rounded-[26px] bg-slate-950 border border-white/15 shadow-2xl ${
          compact ? 'h-[260px]' : 'h-[320px]'
        }`}
      >
        <div
          id={containerId}
          className="w-full h-full [&>video]:object-cover [&>video]:w-full [&>video]:h-full"
        />

        {/* Scanner Framing Overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`relative rounded-2xl border-2 border-white/30 ${
              compact ? 'w-44 h-44' : 'w-52 h-52'
            }`}
          >
            <span className="absolute -top-0.5 -left-0.5 w-7 h-7 border-t-4 border-l-4 border-[#60A5FA] rounded-tl-xl" />
            <span className="absolute -top-0.5 -right-0.5 w-7 h-7 border-t-4 border-r-4 border-[#60A5FA] rounded-tr-xl" />
            <span className="absolute -bottom-0.5 -left-0.5 w-7 h-7 border-b-4 border-l-4 border-[#60A5FA] rounded-bl-xl" />
            <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 border-b-4 border-r-4 border-[#60A5FA] rounded-br-xl" />

            {cameraState === 'active' ? (
              <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent shadow-[0_0_12px_#38BDF8] animate-[scanline_2.2s_ease-in-out_infinite]" />
            ) : null}
          </div>
        </div>

        {/* Starting / Stopped / Error Overlay */}
        {cameraState !== 'active' ? (
          <div className="absolute inset-0 bg-slate-950/90 text-white flex flex-col items-center justify-center p-5 text-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
              <Camera className="w-6 h-6 text-blue-300" aria-hidden="true" />
            </div>
            {cameraState === 'starting' ? (
              <p className="text-sm text-slate-200 font-medium">Mengaktifkan kamera pemindai...</p>
            ) : cameraState === 'stopped' ? (
              <p className="text-sm text-slate-200 font-medium">Memproses QR pasien...</p>
            ) : (
              <>
                <p className="text-xs text-slate-200 leading-relaxed max-w-[260px]">{errorMsg}</p>
                <button
                  type="button"
                  onClick={() => {
                    hasScannedRef.current = false;
                    setCameraState('starting');
                    setErrorMsg(null);
                    setRestartKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold min-h-10"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  Coba Kamera Lagi
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>

      <p className="text-xs sm:text-sm text-center font-medium text-[var(--text-secondary)]">
        {instruction}
      </p>

      {/* Camera Action Controls */}
      <div className="flex items-center justify-center gap-3 w-full">
        <button
          type="button"
          onClick={handleToggleTorch}
          disabled={cameraState !== 'active' || !torchSupported}
          aria-pressed={torchOn}
          className={`inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-2xl border text-sm font-semibold transition ${
            torchOn
              ? 'bg-amber-400 text-slate-950 border-amber-300'
              : 'med-card text-[var(--text-primary)] disabled:opacity-45'
          }`}
        >
          <Flashlight className="w-5 h-5" aria-hidden="true" />
          <span>{torchOn ? 'Senter Aktif' : torchSupported ? 'Senter' : 'Tanpa Senter'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="visually-hidden"
          aria-label="Unggah gambar QR Code"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-2xl med-card text-sm font-semibold text-[var(--brand-accent-text)] hover:opacity-90 transition"
        >
          <ImageUp className="w-5 h-5" aria-hidden="true" />
          <span>Unggah Gambar QR</span>
        </button>
      </div>

      <style>{`
        @keyframes scanline {
          0%, 100% { top: 12%; }
          50% { top: 84%; }
        }
      `}</style>
    </div>
  );
}
