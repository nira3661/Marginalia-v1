import { Resend } from "resend";
import { logger } from "./logger.js";

/**
 * Sends a transactional HTML email via Resend.
 * In local development when RESEND_API_KEY is unset, logs the email contents
 * (including any verification/reset links) to the console instead of throwing.
 *
 * @param {{ to: string, subject: string, html: string }} options
 */
export async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Marginalia <onboarding@resend.dev>";

  if (!apiKey) {
    const urls = html.match(/https?:\/\/[^\s"'<>]+/g) || [];
    logger.info("RESEND_API_KEY not set — logging email instead of sending", {
      from,
      to,
      subject,
      urls,
    });
    console.log(`\n--- EMAIL (dev fallback) ---\nFrom: ${from}\nTo: ${to}\nSubject: ${subject}\n${html}\n--- END EMAIL ---\n`);
    return { skipped: true };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
  });

  if (error) {
    const message = error.message || "Failed to send email via Resend";
    logger.error("Resend email delivery failed", { to, subject, error: message });
    throw new Error(message);
  }

  logger.info("Email sent via Resend", { id: data?.id, to, subject });
  return { skipped: false, id: data?.id };
}
