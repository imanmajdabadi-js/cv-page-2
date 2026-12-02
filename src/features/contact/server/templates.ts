import type { ContactInput } from '../schema';

export interface EmailMeta {
  timestamp: string; // ISO
  userAgent: string; // summarized
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strip CR/LF so user input can never inject headers into the subject. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function summarizeUserAgent(ua: string | null): string {
  if (!ua) return 'unknown';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'other';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'other';
  return `${browser} on ${os}`;
}

export function buildSubject(input: ContactInput): string {
  return `[Portfolio] New message from ${oneLine(input.name)}`;
}

export function buildText(input: ContactInput, meta: EmailMeta): string {
  return [
    `Name: ${oneLine(input.name)}`,
    `Email: ${oneLine(input.email)}`,
    `Locale: ${input.locale}`,
    `Sent: ${meta.timestamp}`,
    `Client: ${meta.userAgent}`,
    '',
    input.message,
  ].join('\n');
}

export function buildHtml(input: ContactInput, meta: EmailMeta): string {
  const e = escapeHtml;
  return [
    '<div style="font-family:system-ui,sans-serif;line-height:1.5">',
    `<p><strong>Name:</strong> ${e(oneLine(input.name))}<br>`,
    `<strong>Email:</strong> ${e(oneLine(input.email))}<br>`,
    `<strong>Locale:</strong> ${e(input.locale)}<br>`,
    `<strong>Sent:</strong> ${e(meta.timestamp)}<br>`,
    `<strong>Client:</strong> ${e(meta.userAgent)}</p>`,
    `<p style="white-space:pre-wrap">${e(input.message)}</p>`,
    '</div>',
  ].join('\n');
}
