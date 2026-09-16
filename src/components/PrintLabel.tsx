"use client";

export default function PrintLabel({
  assetId,
  assetName,
  assetType,
  qrDataUrl,
  scanUrl,
}: {
  assetId: string;
  assetName: string;
  assetType: string;
  qrDataUrl: string;
  scanUrl: string;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 print:hidden">
        <button
          onClick={() => window.print()}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
        >
          Print label
        </button>
        <span className="text-xs text-slate-500">Opens your browser print dialog — select your label printer.</span>
      </div>

      <div className="print-label inline-flex w-64 flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm print:w-full print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <div className="h-1 w-10 rounded-full bg-brand-500 print:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt={`QR code for ${assetName}`} className="h-40 w-40" />
        <div className="text-sm font-semibold leading-tight text-slate-900">{assetName}</div>
        {assetType && <div className="text-xs text-slate-500">{assetType}</div>}
        <div className="font-mono text-xs tracking-wide text-slate-600">{assetId}</div>
        <div className="text-[10px] text-slate-400">Scan to update location</div>
      </div>
      <p className="mt-2 text-xs text-slate-400 print:hidden break-all">{scanUrl}</p>
    </div>
  );
}
