import { Resend } from 'resend';
import type { ContactInput } from '../schema';
import { buildHtml, buildSubject, buildText, type EmailMeta } from './templates';

export type SendOutcome = 'sent' | 'mocked' | 'not_configured' | 'failed';

/**
 * Mock mode (no email sent, redacted log, returns ok) is allowed outside production, or when the
 * e2e harness sets CONTACT_E2E_MOCK=1 on a production *build* (CI runs `next start`). It is never
 * honoured on Vercel production (VERCEL_ENV=production) and only ever applies when RESEND_API_KEY
 * is unset, so a real deployment with a key can never be put into mock mode.
 */
export function mockModeAllowed(): boolean {
  if (process.env.NODE_ENV !== 'production') return true;
  return process.env.CONTACT_E2E_MOCK === '1' && process.env.VERCEL_ENV !== 'production';
}

/**
 * Sends the contact email. Never logs the message body or sender email in production;
 * in dev mock mode only redacted metadata is logged.
 */
export async function sendContactEmail(
  input: ContactInput,
  meta: EmailMeta,
  requestId: string,
): Promise<SendOutcome> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey) {
    if (!mockModeAllowed()) return 'not_configured';
    console.info(
      `[contact ${requestId}] mock mode (no RESEND_API_KEY): would send "${buildSubject({ ...input, name: '[redacted]' })}" ` +
        `locale=${input.locale} nameLen=${input.name.length} messageLen=${input.message.length}`,
    );
    return 'mocked';
  }
  if (!to || !from) return 'not_configured';

  try {
    const { error, data } = await new Resend(apiKey).emails.send({
      from,
      to,
      replyTo: input.email,
      subject: buildSubject(input),
      text: buildText(input, meta),
      html: buildHtml(input, meta),
    });
    if (error) {
      console.error(`[contact ${requestId}] Resend error:`, JSON.stringify(error));
      return 'failed';
    }
    console.info(`[contact ${requestId}] Email sent successfully:`, data?.id);
    return 'sent';
  } catch (err) {
    console.error(`[contact ${requestId}] Resend exception:`, err);
    return 'failed';
  }
}
