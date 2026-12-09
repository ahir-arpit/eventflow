import nodemailer from "nodemailer";
import { env } from "../config/env";

interface ConfirmationEmailParams {
  to: string;
  participantName: string;
  registrationCode: string;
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
      auth: {
        user: cachedTestAccount.user,
        pass: cachedTestAccount.pass,
      },
    }),
    isEthereal: true,
  };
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
    const { transporter, isEthereal } = await createTransporter();
    const formattedDate = new Date(params.eventDate).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });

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
      ``,
      `Keep your Registration ID (${params.registrationCode}) handy for check-in.`,
    ].join("\n");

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
        <p style="font-size: 13px; color: #475569;">
          Organized by ${escapeHtml(params.organizerName)} · Contact: ${escapeHtml(params.contactEmail)}
        </p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: resolveFromAddress(isEthereal),
      to: params.to,
      subject,
      text,
      html,
    });

    const previewUrl = isEthereal
      ? nodemailer.getTestMessageUrl(info) || undefined
      : undefined;

    if (previewUrl) {
      console.log(`Ethereal sandbox email preview (${params.to}): ${previewUrl}`);
    }

    return { sent: true, sandbox: isEthereal, previewUrl };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Email delivery failed.";
    console.warn("Confirmation email could not be sent:", message);
    return { sent: false, error: message };
  }
}
