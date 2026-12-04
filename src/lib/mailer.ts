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

function getTransporter() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) {
    return null;
  }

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
  recipients: string[]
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
    return {
      sent: false,
      error: "SMTP credentials (SMTP_USER / SMTP_PASS) are not configured in .env.",
    };
  }

  const fromName = process.env.SMTP_FROM_NAME?.trim() || settings.siteName;
  const fromEmail = process.env.SMTP_USER!.trim();
  const timestamp = order.createdAt.toUTCString();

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
            order.screenshotUrl
              ? `<p style="margin:16px 0 0;font-size:13px;color:#8f5277;">
                  Payment Screenshot Attached: <strong style="color:#5c2348;">${escapeHtml(order.screenshotUrl)}</strong> (viewable in CPanel Orders Manager).
                </p>`
              : ""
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
    });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send SMTP email";
    return { sent: false, error: message };
  }
}

export async function sendTestNotificationEmail(
  recipient: string,
  settings: SiteSettings
): Promise<{ sent: boolean; error?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      error: "SMTP credentials (SMTP_USER / SMTP_PASS) are not configured in .env.",
    };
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
    const message = err instanceof Error ? err.message : "SMTP test failed";
    return { sent: false, error: message };
  }
}
