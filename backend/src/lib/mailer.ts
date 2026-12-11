import nodemailer from "nodemailer";
import QRCode from "qrcode";
import { env } from "../config/env";

interface ConfirmationEmailParams {
  to: string;
  participantName: string;
  registrationCode: string;
  eventSlug?: string;
  eventName: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  venue: string;
  mode: string;
  ticketCategoryName: string;
  organizerName: string;
  contactEmail: string;
}

export interface EmailSendResult {
  sent: boolean;
  sandbox?: boolean;
  previewUrl?: string;
  error?: string;
}

let cachedTestAccount: nodemailer.TestAccount | null = null;

async function createTransporter(): Promise<{
  transporter: nodemailer.Transporter;
  isEthereal: boolean;
}> {
  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    return {
      transporter: nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpPort === 465,
        requireTLS: env.smtpPort === 587,
        connectionTimeout: 4000,
        greetingTimeout: 4000,
        socketTimeout: 5000,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      }),
      isEthereal: false,
    };
  }

  if (!cachedTestAccount) {
    cachedTestAccount = await nodemailer.createTestAccount();
  }

  return {
    transporter: nodemailer.createTransport({
      host: cachedTestAccount.smtp.host,
      port: cachedTestAccount.smtp.port,
      secure: cachedTestAccount.smtp.secure,
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 5000,
      auth: {
        user: cachedTestAccount.user,
        pass: cachedTestAccount.pass,
      },
    }),
    isEthereal: true,
  };
}

function resolveResendFromAddress(): string {
  if (env.resendFrom) {
    return env.resendFrom;
  }
  const smtpFrom = env.smtpFrom.trim();
  const isUnverifiedConsumerOrLocal =
    !smtpFrom ||
    /@gmail\.com/i.test(smtpFrom) ||
    /noreply@eventflow\.local/i.test(smtpFrom);
  return isUnverifiedConsumerOrLocal
    ? "EventFlow <onboarding@resend.dev>"
    : smtpFrom;
}

async function sendViaResendApi(payload: {
  to: string;
  subject: string;
  text: string;
  html: string;
  registrationCode: string;
  qrBuffer: Buffer | null;
}): Promise<EmailSendResult> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resolveResendFromAddress(),
      to: [payload.to],
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
      attachments: payload.qrBuffer
        ? [
            {
              filename: `eventflow-ticket-${payload.registrationCode}.png`,
              content: payload.qrBuffer.toString("base64"),
              content_id: "ticket-qr@eventflow",
            },
          ]
        : undefined,
    }),
    signal: AbortSignal.timeout(6000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Resend API error (${res.status}): ${errText || res.statusText}`);
  }

  return { sent: true, sandbox: false };
}

function resolveFromAddress(isEthereal: boolean): string {
  const configured = env.smtpFrom.trim();
  const isDefaultLocal =
    !configured || configured.includes("noreply@eventflow.local");

  if (!isEthereal && isDefaultLocal && env.smtpUser.includes("@")) {
    return `EventFlow <${env.smtpUser}>`;
  }
  return configured || "EventFlow <noreply@eventflow.local>";
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendRegistrationConfirmationEmail(
  params: ConfirmationEmailParams
): Promise<EmailSendResult> {
  if (!params.to || !params.to.includes("@")) {
    return { sent: false };
  }

  try {
    const formattedDate = new Date(params.eventDate).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });

    const baseFrontendUrl =
      env.frontendUrl.split(",")[0]?.trim().replace(/\/+$/, "") ||
      "http://localhost:5173";
    const ticketUrl = params.eventSlug
      ? `${baseFrontendUrl}/event/${encodeURIComponent(params.eventSlug)}/confirmation/${encodeURIComponent(params.registrationCode)}`
      : params.registrationCode;

    let qrBuffer: Buffer | null = null;
    try {
      qrBuffer = await QRCode.toBuffer(ticketUrl, {
        width: 280,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#0f172a", light: "#ffffff" },
      });
    } catch (qrErr) {
      console.warn("QR code generation skipped for confirmation email:", qrErr);
    }

    const subject = `Registration Confirmed: ${params.eventName} (${params.registrationCode})`;

    const text = [
      `Hi ${params.participantName},`,
      ``,
      `Your free registration for ${params.eventName} is confirmed!`,
      ``,
      `Registration ID: ${params.registrationCode}`,
      `Ticket Category: ${params.ticketCategoryName} (Free)`,
      `Date: ${formattedDate}`,
      `Time: ${params.startTime} - ${params.endTime}`,
      `${params.mode === "ONLINE" ? "Online Link/Platform" : "Venue"}: ${params.venue}`,
      `Organizer: ${params.organizerName} (${params.contactEmail})`,
      params.eventSlug ? `View & Download QR Ticket: ${ticketUrl}` : ``,
      ``,
      `Keep your Registration ID (${params.registrationCode}) handy for check-in.`,
    ]
      .filter(Boolean)
      .join("\n");

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #4f46e5;">Registration Confirmed</h2>
        <p>Hi ${escapeHtml(params.participantName)},</p>
        <p>Your registration for <strong>${escapeHtml(params.eventName)}</strong> is confirmed.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${escapeHtml(params.registrationCode)}</p>
          <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${escapeHtml(params.ticketCategoryName)} (Free)</p>
          <p style="margin: 4px 0;"><strong>Date:</strong> ${escapeHtml(formattedDate)}</p>
          <p style="margin: 4px 0;"><strong>Time:</strong> ${escapeHtml(params.startTime)} - ${escapeHtml(params.endTime)}</p>
          <p style="margin: 4px 0;"><strong>${params.mode === "ONLINE" ? "Online Access" : "Venue"}:</strong> ${escapeHtml(params.venue)}</p>
        </div>
        ${
          qrBuffer
            ? `<div style="text-align: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 16px 0;">
                 <img src="cid:ticket-qr@eventflow" alt="Ticket QR Code" width="160" height="160" style="display: block; margin: 0 auto 8px auto;" />
                 <p style="margin: 0; font-family: monospace; font-size: 13px; font-weight: bold; color: #4338ca;">${escapeHtml(params.registrationCode)}</p>
                 <p style="margin: 4px 0 0 0; font-size: 12px; color: #64748b;">Present this QR code at check-in</p>
               </div>`
            : ""
        }
        ${
          params.eventSlug
            ? `<p style="margin: 16px 0;">
                 <a href="${escapeHtml(ticketUrl)}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 10px 16px; border-radius: 8px; font-size: 13px; font-weight: bold;">
                   Open &amp; Download QR Ticket
                 </a>
               </p>`
            : ""
        }
        <p style="font-size: 13px; color: #475569;">
          Organized by ${escapeHtml(params.organizerName)} · Contact: ${escapeHtml(params.contactEmail)}
        </p>
      </div>
    `;

    // Prefer HTTPS API on production hosts (Render Free Tier blocks SMTP ports 25/465/587)
    if (env.resendApiKey) {
      return await sendViaResendApi({
        to: params.to,
        subject,
        text,
        html,
        registrationCode: params.registrationCode,
        qrBuffer,
      });
    }

    if (env.isProduction && (!env.smtpHost || !env.smtpUser || !env.smtpPass)) {
      return {
        sent: false,
        error:
          "Email provider not configured. On Render Free Tier, set RESEND_API_KEY (HTTPS) because SMTP ports are blocked.",
      };
    }

    const { transporter, isEthereal } = await createTransporter();

    const info = await transporter.sendMail({
      from: resolveFromAddress(isEthereal),
      to: params.to,
      subject,
      text,
      html,
      attachments: qrBuffer
        ? [
            {
              filename: `eventflow-ticket-${params.registrationCode}.png`,
              content: qrBuffer,
              cid: "ticket-qr@eventflow",
              contentType: "image/png",
            },
          ]
        : undefined,
    });

    const previewUrl = isEthereal
      ? nodemailer.getTestMessageUrl(info) || undefined
      : undefined;

    if (previewUrl) {
      console.log(`Ethereal sandbox email preview (${params.to}): ${previewUrl}`);
    }

    return { sent: true, sandbox: isEthereal, previewUrl };
  } catch (error) {
    const rawMessage =
      error instanceof Error ? error.message : "Email delivery failed.";
    const isTimeoutOrBlocked = /timeout|ETIMEDOUT|ECONNREFUSED/i.test(rawMessage);
    const message =
      isTimeoutOrBlocked && env.isProduction
        ? "SMTP connection timed out (Render Free Tier blocks outbound SMTP ports 465/587; configure RESEND_API_KEY instead)."
        : rawMessage;
    console.warn("Confirmation email could not be sent:", message);
    return { sent: false, error: message };
  }
}
