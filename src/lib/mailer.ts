import nodemailer from "nodemailer";
import type { OrderItem, SiteSettings } from "@prisma/client";
import { escapeHtml, formatMoney } from "./validation";

export interface OrderEmailPayload {
  orderCode: string;
  username: string;
  edition: string;
  totalAmount: number;
  currencySymbol: string;
  transactionId: string;
  screenshotUrl: string | null;
  createdAt: Date;
  items: OrderItem[];
}

const SMTP_NOT_CONFIGURED =
  "Email login is not set up. Set SMTP_USER to your Gmail address and SMTP_PASS to a 16-character Google App Password (in Vercel: Settings > Environment Variables), then redeploy.";

function getSmtpCredentials(): { user: string; pass: string } | null {
  const user = process.env.SMTP_USER?.trim();
  // Google shows App Passwords as "abcd efgh ijkl mnop"; the spaces are not part of it.
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  // Values copied unchanged from .env.example.
  if (/your-store-email|your-16-char/i.test(user + pass)) return null;
  return { user, pass };
}

/** Turn SMTP errors into a message the store owner can act on. */
function describeSmtpError(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : fallback;
  if (/535|Username and Password not accepted|BadCredentials|Invalid login/i.test(message)) {
    return `Gmail rejected the login. SMTP_PASS must be a Google App Password (not your normal Gmail password) created for the same account as SMTP_USER. Details: ${message}`;
  }
  return message;
}

function getTransporter() {
  const creds = getSmtpCredentials();
  if (!creds) {
    return null;
  }
  const { user, pass } = creds;

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === "true"
      : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });
}

export async function sendOrderNotificationEmails(
  order: OrderEmailPayload,
  settings: SiteSettings,
  recipients: string[],
  siteUrl?: string,
  screenshot?: { filename: string; content: Buffer; contentType: string } | null
): Promise<{ sent: boolean; error?: string }> {
  const cleanRecipients = recipients
    .map((r) => r.trim())
    .filter((r) => r.length > 0);

  if (cleanRecipients.length === 0) {
    return {
      sent: false,
      error: "No active notification email addresses configured in CPanel.",
    };
  }

  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, error: SMTP_NOT_CONFIGURED };
  }

  const fromName = process.env.SMTP_FROM_NAME?.trim() || settings.siteName;
  const fromEmail = process.env.SMTP_USER!.trim();
  const timestamp = order.createdAt.toUTCString();

  // Screenshot links are stored as "/api/uploads/..."; make them clickable in the email.
  const screenshotLink =
    order.screenshotUrl && siteUrl && order.screenshotUrl.startsWith("/")
      ? `${siteUrl}${order.screenshotUrl}`
      : order.screenshotUrl;

  const itemRowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #fbcfe8;color:#5c2348;font-size:14px;">
          ${escapeHtml(item.itemTitle)}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #fbcfe8;color:#8f5277;font-size:14px;text-align:center;">
          ${item.quantity}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #fbcfe8;color:#8f5277;font-size:14px;text-align:right;">
          ${escapeHtml(formatMoney(item.unitPrice, order.currencySymbol))}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #fbcfe8;color:#4a1838;font-weight:600;font-size:14px;text-align:right;">
          ${escapeHtml(formatMoney(item.lineTotal, order.currencySymbol))}
        </td>
      </tr>`
    )
    .join("");

  const html = `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:24px;background-color:#fff0f6;font-family:Inter,Segoe UI,Arial,sans-serif;color:#5c2348;">
      <div style="max-width:620px;margin:0 auto;background-color:#4a1838;border:1px solid #fbcfe8;border-radius:14px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#fce7f3,#ffffff);padding:24px;border-bottom:1px solid #fbcfe8;">
          <div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#db2777;font-weight:700;">
            ${escapeHtml(settings.siteName)} — New Order Alert
          </div>
          <h1 style="margin:8px 0 4px;font-size:22px;color:#4a1838;">
            Order ${escapeHtml(order.orderCode)}
          </h1>
          <div style="font-size:13px;color:#8f5277;">
            Status: <strong style="color:#b45309;">Pending Verification</strong> • ${escapeHtml(timestamp)}
          </div>
        </div>

        <div style="padding:24px;">
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background-color:#fff7fb;border:1px solid #fbcfe8;border-radius:10px;">
            <tr>
              <td style="padding:12px 16px;font-size:13px;color:#8f5277;border-bottom:1px solid #fbcfe8;">Player Username</td>
              <td style="padding:12px 16px;font-size:14px;color:#4a1838;font-weight:700;text-align:right;border-bottom:1px solid #fbcfe8;">
                ${escapeHtml(order.username)} (${escapeHtml(order.edition)} Edition)
              </td>
            </tr>
            <tr>
              <td style="padding:12px 16px;font-size:13px;color:#8f5277;border-bottom:1px solid #fbcfe8;">Transaction ID / UTR</td>
              <td style="padding:12px 16px;font-size:14px;color:#db2777;font-weight:700;text-align:right;font-family:monospace;border-bottom:1px solid #fbcfe8;">
                ${escapeHtml(order.transactionId)}
              </td>
            </tr>
            <tr>
              <td style="padding:12px 16px;font-size:13px;color:#8f5277;">Total Payable Amount</td>
              <td style="padding:12px 16px;font-size:16px;color:#059669;font-weight:700;text-align:right;">
                ${escapeHtml(formatMoney(order.totalAmount, order.currencySymbol))}
              </td>
            </tr>
          </table>

          <h2 style="margin:0 0 10px;font-size:15px;color:#4a1838;">Purchased Items</h2>
          <table style="width:100%;border-collapse:collapse;background-color:#fff7fb;border:1px solid #fbcfe8;border-radius:10px;">
            <thead>
              <tr style="background-color:#fce7f3;">
                <th style="padding:10px 12px;text-align:left;font-size:12px;color:#8f5277;text-transform:uppercase;">Item</th>
                <th style="padding:10px 12px;text-align:center;font-size:12px;color:#8f5277;text-transform:uppercase;">Qty</th>
                <th style="padding:10px 12px;text-align:right;font-size:12px;color:#8f5277;text-transform:uppercase;">Unit</th>
                <th style="padding:10px 12px;text-align:right;font-size:12px;color:#8f5277;text-transform:uppercase;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemRowsHtml}
            </tbody>
          </table>

          ${
            screenshot
              ? `<h2 style="margin:20px 0 10px;font-size:15px;color:#4a1838;">Payment Screenshot</h2>
                <p style="margin:0 0 10px;font-size:13px;color:#8f5277;">Attached to this email as <strong>${escapeHtml(screenshot.filename)}</strong>.</p>
                <img src="cid:payment-screenshot" alt="Payment screenshot" style="max-width:100%;border:1px solid #fbcfe8;border-radius:10px;" />`
              : screenshotLink
              ? `<p style="margin:16px 0 0;font-size:13px;color:#8f5277;">
                  Payment Screenshot: <a href="${escapeHtml(screenshotLink)}" style="color:#db2777;font-weight:700;">View screenshot</a> (also in CPanel Orders Manager).
                </p>`
              : `<p style="margin:16px 0 0;font-size:13px;color:#8f5277;">No payment screenshot was uploaded.</p>`
          }

          <p style="margin:20px 0 0;font-size:12px;color:#a96f91;">
            Verify this UTR in your payment app, deliver the items in-game to <strong>${escapeHtml(order.username)}</strong>, and update the order status in <code>/cpanel</code>.
          </p>
        </div>
      </div>
    </body>
  </html>`;

  try {
    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: cleanRecipients.join(", "),
      subject: `[${settings.siteName}] New Order ${order.orderCode} - ${order.username} (${formatMoney(order.totalAmount, order.currencySymbol)})`,
      html,
      attachments: screenshot
        ? [
            {
              filename: screenshot.filename,
              content: screenshot.content,
              contentType: screenshot.contentType,
              cid: "payment-screenshot",
            },
          ]
        : undefined,
    });
    return { sent: true };
  } catch (err) {
    return { sent: false, error: describeSmtpError(err, "Failed to send SMTP email") };
  }
}

export async function sendTestNotificationEmail(
  recipient: string,
  settings: SiteSettings
): Promise<{ sent: boolean; error?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, error: SMTP_NOT_CONFIGURED };
  }
  const fromName = process.env.SMTP_FROM_NAME?.trim() || settings.siteName;
  const fromEmail = process.env.SMTP_USER!.trim();

  try {
    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: recipient.trim(),
      subject: `[${settings.siteName}] Test Order Notification`,
      html: `
        <div style="padding:20px;background:#fff7fb;color:#5c2348;font-family:Arial,sans-serif;border-radius:10px;">
          <h2 style="color:#db2777;margin-top:0;">SMTP Notification Test Passed</h2>
          <p>This confirms <strong>${escapeHtml(settings.siteName)}</strong> can deliver order notifications to <strong>${escapeHtml(recipient)}</strong>.</p>
          <p style="color:#8f5277;font-size:12px;">Sent at ${escapeHtml(new Date().toUTCString())}</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    return { sent: false, error: describeSmtpError(err, "SMTP test failed") };
  }
}
