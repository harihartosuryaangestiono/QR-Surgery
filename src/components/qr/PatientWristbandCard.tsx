import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Printer, ShieldCheck } from 'lucide-react';
import type { Patient } from '../../types/domain';
import { formatBirthDateIndo } from '../../utils/formatters';
import { buildPatientQrUrl } from '../../utils/qrToken';

interface PatientWristbandCardProps {
  patient: Patient;
  onOpenProfile?: () => void;
}

export function PatientWristbandCard({
  patient,
  onOpenProfile,
}: PatientWristbandCardProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const qrUrl = buildPatientQrUrl(patient.qrId);

  const handleDownloadQr = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) return;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 760;
    exportCanvas.height = 370;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Header band
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(0, 0, exportCanvas.width, 64);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('QR-SURGERY • GELANG IDENTITAS PASIEN', 28, 41);

    // Patient info on left (printed wristband)
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(patient.nama, 28, 118);

    ctx.fillStyle = '#334155';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`No. RM: ${patient.noRM}`, 28, 158);
    ctx.fillText(`Tgl Lahir: ${formatBirthDateIndo(patient.tanggalLahir)}`, 28, 192);
    ctx.fillText(`Ruang: ${patient.ruangRawat}`, 28, 226);
    ctx.fillText(
      `Tindakan: ${patient.rencanaOperasi} (${patient.lokasiOperasi} ${patient.sisi})`,
      28,
      260
    );

    ctx.fillStyle = '#16A34A';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`URL QR (Tanpa PII): ${qrUrl}`, 28, 322);

    ctx.drawImage(canvas, 536, 94, 196, 196);

    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `gelang-${patient.noRM}-${patient.qrId}.png`;
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      <div
        id="printable-wristband"
        className="rounded-[22px] overflow-hidden border border-[var(--border-strong)] bg-white text-slate-900 shadow-lg"
      >
        <div className="bg-[#1E3A8A] text-white px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs font-extrabold tracking-wide uppercase">
            Gelang Identitas Operasi
          </span>
          <span className="text-[11px] font-semibold bg-white/15 px-2.5 py-0.5 rounded-full">
            QR-SURGERY
          </span>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1 text-xs">
            <p className="font-extrabold text-sm text-slate-900 leading-snug">
              {patient.nama}
            </p>
            <p className="text-slate-600 font-semibold">
              No. RM: <span className="text-slate-900">{patient.noRM}</span>
            </p>
            <p className="text-slate-600">
              Tgl Lahir: {formatBirthDateIndo(patient.tanggalLahir)}
            </p>
            <p className="text-slate-600">Ruang: {patient.ruangRawat}</p>
            <p className="text-[#1E3A8A] font-bold pt-0.5">
              {patient.rencanaOperasi} • {patient.lokasiOperasi} {patient.sisi}
            </p>
          </div>

          <div
            ref={qrContainerRef}
            className="shrink-0 p-2 rounded-2xl bg-white border border-slate-200 shadow-sm"
          >
            {/* SAFETY RULE: QR payload ONLY contains https://<domain>/p/<id-acak>, zero PII */}
            <QRCodeCanvas
              value={qrUrl}
              size={112}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#0F172A"
            />
          </div>
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex flex-col gap-1 text-[11px]">
          <span className="inline-flex items-center gap-1 text-[#16A34A] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Payload QR hanya tautan ID acak (tanpa data pribadi)
          </span>
          <code className="font-mono font-bold text-slate-700 break-all">{qrUrl}</code>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleDownloadQr}
          className="min-h-12 px-4 rounded-2xl med-card font-bold text-sm text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-2 hover:opacity-90 transition"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Unduh QR</span>
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="min-h-12 px-4 rounded-2xl med-card font-bold text-sm text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-2 hover:opacity-90 transition"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Cetak Gelang</span>
        </button>
      </div>

      {onOpenProfile ? (
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full min-h-12 px-5 rounded-2xl med-gradient-btn text-white font-bold text-sm hover:brightness-110 transition"
        >
          Buka Profil Verifikasi Pasien
        </button>
      ) : null}
    </div>
  );
}
