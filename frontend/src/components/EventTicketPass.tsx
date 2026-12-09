import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  MapPin,
  Printer,
  QrCode,
  Ticket,
  User,
  Video,
} from "lucide-react";
import type { RegistrationConfirmationData } from "@/pages/PublicEventPage";

interface EventTicketPassProps {
  registration: RegistrationConfirmationData["registration"];
  event: RegistrationConfirmationData["event"];
}

function formatUtcDate(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 3 && ctx.measureText(`${truncated}...`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}...`;
}

export function EventTicketPass({ registration, event }: EventTicketPassProps) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [copied, setCopied] = useState(false);

  const formattedDate = useMemo(() => formatUtcDate(event.date), [event.date]);

  const ticketUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";
    return `${origin}/event/${encodeURIComponent(event.slug)}/confirmation/${encodeURIComponent(registration.registrationCode)}`;
  }, [event.slug, registration.registrationCode]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(ticketUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error("QR generation failed:", err);
      });

    return () => {
      active = false;
    };
  }, [ticketUrl]);

  async function handleDownloadPng() {
    if (!qrDataUrl) return;
    setDownloading(true);
    setDownloadError("");

    try {
      const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Could not load QR image."));
        img.src = qrDataUrl;
      });

      const width = 1200;
      const height = 520;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is unavailable in this browser.");

      // Outer backdrop
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 0, width, height);

      // Ticket body
      const pad = 28;
      const cardW = width - pad * 2;
      const cardH = height - pad * 2;
      ctx.save();
      ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;
      drawRoundedRect(ctx, pad, pad, cardW, cardH, 24);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();

      // Clip interior to rounded ticket card
      ctx.save();
      drawRoundedRect(ctx, pad, pad, cardW, cardH, 24);
      ctx.clip();

      // Top gradient header bar
      const headerH = 92;
      const grad = ctx.createLinearGradient(pad, pad, pad + cardW, pad + headerH);
      grad.addColorStop(0, "#4338ca");
      grad.addColorStop(0.55, "#4f46e5");
      grad.addColorStop(1, "#7c3aed");
      ctx.fillStyle = grad;
      ctx.fillRect(pad, pad, cardW, headerH);

      // Header text
      ctx.fillStyle = "#e0e7ff";
      ctx.font = "600 16px Inter, system-ui, -apple-system, sans-serif";
      ctx.fillText("EVENTFLOW · OFFICIAL ENTRY PASS", pad + 36, pad + 42);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 22px Inter, system-ui, -apple-system, sans-serif";
      ctx.fillText(fitText(ctx, event.organizerName, 640), pad + 36, pad + 72);

      // Right stub divider X
      const stubX = pad + 760;

      // Stub header badge
      ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      drawRoundedRect(ctx, stubX + 36, pad + 26, 290, 40, 20);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 15px Inter, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("VERIFIED FREE ADMISSION", stubX + 181, pad + 52);
      ctx.textAlign = "left";

      // Main Left Ticket Details
      const leftX = pad + 36;
      const maxLeftW = 690;

      ctx.fillStyle = "#0f172a";
      ctx.font = "800 32px Inter, system-ui, -apple-system, sans-serif";
      ctx.fillText(fitText(ctx, event.name, maxLeftW), leftX, pad + 150);

      // Detail Grid
      const rows = [
        { label: "ATTENDEE", value: registration.participantName },
        { label: "TICKET TIER", value: `${registration.ticketCategoryName} (Free)` },
        { label: "DATE & TIME", value: `${formattedDate} · ${event.startTime} - ${event.endTime}` },
        {
          label: event.mode === "ONLINE" ? "ONLINE ACCESS" : "VENUE",
          value: event.venue,
        },
      ];

      rows.forEach((row, idx) => {
        const col = idx % 2;
        const r = Math.floor(idx / 2);
        const rx = leftX + col * 355;
        const ry = pad + 215 + r * 95;

        ctx.fillStyle = "#64748b";
        ctx.font = "700 13px Inter, system-ui, -apple-system, sans-serif";
        ctx.fillText(row.label, rx, ry);

        ctx.fillStyle = "#0f172a";
        ctx.font = "600 20px Inter, system-ui, -apple-system, sans-serif";
        ctx.fillText(fitText(ctx, row.value, 330), rx, ry + 32);
      });

      // Footer note on left side
      ctx.fillStyle = "#64748b";
      ctx.font = "500 14px Inter, system-ui, -apple-system, sans-serif";
      ctx.fillText(
        fitText(ctx, `Contact: ${event.contactEmail} · Present QR code at entry`, maxLeftW),
        leftX,
        pad + cardH - 28
      );

      // Dashed divider line
      ctx.save();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(stubX, pad + headerH + 16);
      ctx.lineTo(stubX, pad + cardH - 16);
      ctx.stroke();
      ctx.restore();

      // Right Stub Background
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(stubX + 1, pad + headerH, cardW - (stubX - pad), cardH - headerH);

      // QR frame
      const qrSize = 210;
      const qrCenterX = stubX + (pad + cardW - stubX) / 2;
      const qrBoxX = qrCenterX - (qrSize + 20) / 2;
      const qrBoxY = pad + headerH + 34;

      drawRoundedRect(ctx, qrBoxX, qrBoxY, qrSize + 20, qrSize + 20, 16);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.drawImage(qrImg, qrBoxX + 10, qrBoxY + 10, qrSize, qrSize);

      ctx.textAlign = "center";
      ctx.fillStyle = "#4338ca";
      ctx.font = "700 22px monospace";
      ctx.fillText(registration.registrationCode, qrCenterX, qrBoxY + qrSize + 54);

      ctx.fillStyle = "#64748b";
      ctx.font = "600 13px Inter, system-ui, -apple-system, sans-serif";
      ctx.fillText("SCAN FOR ENTRY CHECK-IN", qrCenterX, qrBoxY + qrSize + 80);
      ctx.textAlign = "left";

      ctx.restore();

      // Ticket notches over perforation line
      ctx.fillStyle = "#f1f5f9";
      for (const cy of [pad, pad + cardH]) {
        ctx.beginPath();
        ctx.arc(stubX, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `eventflow-ticket-${registration.registrationCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : "Could not generate ticket PNG."
      );
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(ticketUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Visual Entry Pass */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md print:border-slate-300 print:shadow-none">
        {/* Top Gradient Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 text-indigo-200" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
              Official Event Entry Pass
            </span>
          </div>
          <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-sm">
            FREE ADMISSION
          </span>
        </div>

        <div className="grid md:grid-cols-12">
          {/* Left Main Pass Info */}
          <div className="space-y-4 p-5 sm:p-6 md:col-span-8">
            <div>
              <p className="text-xs font-medium text-indigo-600">
                Organized by {event.organizerName}
              </p>
              <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900">
                {event.name}
              </h2>
            </div>

            <div className="grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Attendee
                  </p>
                  <p className="truncate font-semibold text-slate-900">
                    {registration.participantName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Ticket Tier
                  </p>
                  <p className="truncate font-semibold text-slate-900">
                    {registration.ticketCategoryName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Date &amp; Time
                  </p>
                  <p className="font-medium text-slate-800">{formattedDate}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" />
                    {event.startTime} – {event.endTime}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                {event.mode === "ONLINE" ? (
                  <Video className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                ) : (
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {event.mode === "ONLINE" ? "Online Access" : "Venue"}
                  </p>
                  <p className="break-words font-medium text-slate-800">
                    {event.venue}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Perforated QR Stub */}
          <div className="relative flex flex-col items-center justify-center border-t-2 border-dashed border-slate-200 bg-slate-50/80 p-5 text-center md:col-span-4 md:border-t-0 md:border-l-2">
            <span className="hidden md:block absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full border border-slate-200 bg-slate-50 print:hidden" />
            <span className="hidden md:block absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full border border-slate-200 bg-slate-50 print:hidden" />

            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ticket ${registration.registrationCode}`}
                  className="h-32 w-32 object-contain"
                />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center text-slate-400">
                  <QrCode className="h-10 w-10 animate-pulse" />
                </div>
              )}
            </div>

            <p className="mt-3 font-mono text-sm font-bold text-indigo-700">
              {registration.registrationCode}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              Scan for check-in verification
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          disabled={!qrDataUrl || downloading}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {downloading ? "Preparing Ticket..." : "Download QR Ticket (PNG)"}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              Link Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Ticket Link
            </>
          )}
        </button>
      </div>

      {downloadError && (
        <p className="text-center text-xs font-medium text-rose-600 print:hidden">
          {downloadError}
        </p>
      )}
    </div>
  );
}
