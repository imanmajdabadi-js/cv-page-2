import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));
const logSubmission = vi.fn();
vi.mock('@/features/contact/server/log', () => ({
  logSubmission: (...a: unknown[]) => logSubmission(...a),
}));

import { resetRateLimit } from '@/features/contact/server/rateLimit';
import { buildHtml } from '@/features/contact/server/templates';
import { GET, POST } from './route';

const valid = {
  name: 'Ada',
  email: 'ada@example.com',
  message: 'Hello there, nice site',
  locale: 'fa',
};
const env = process.env as Record<string, string | undefined>;

function req(
  body: unknown,
  init: { headers?: Record<string, string>; form?: boolean; ip?: string } = {},
) {
  const form = init.form;
  return new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json',
      origin: 'http://localhost:3000',
      'x-forwarded-for': init.ip ?? '1.1.1.1, 9.9.9.9',
      ...init.headers,
    },
    body: form
      ? new URLSearchParams(body as Record<string, string>).toString()
      : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  sendMock.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
  logSubmission.mockReset();
  resetRateLimit();
  env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000';
  env.RESEND_API_KEY = 're_test';
  env.CONTACT_TO_EMAIL = 'to@example.com';
  env.CONTACT_FROM_EMAIL = 'from@example.com';
  delete env.UPSTASH_REDIS_REST_URL;
  delete env.UPSTASH_REDIS_REST_TOKEN;
  vi.stubEnv('NODE_ENV', 'test');
});

describe('POST /api/contact', () => {
  it('valid JSON -> 200 and sends with replyTo', async () => {
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendMock).toHaveBeenCalledOnce();
    expect(sendMock.mock.calls[0]?.[0]).toMatchObject({
      replyTo: 'ada@example.com',
      subject: '[Portfolio] New message from Ada',
    });
    expect(logSubmission).toHaveBeenCalledOnce();
  });

  it('dev mock mode without key -> ok, redacted log, nothing sent', async () => {
    delete env.RESEND_API_KEY;
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const res = await POST(req(valid));
    expect(await res.json()).toEqual({ ok: true });
    expect(sendMock).not.toHaveBeenCalled();
    const logged = info.mock.calls.flat().join('\n');
    expect(logged).toContain('mock mode');
    expect(logged).not.toContain('ada@example.com');
    expect(logged).not.toContain('Hello there');
  });

  it('production without key -> 500 not_configured', async () => {
    delete env.RESEND_API_KEY;
    vi.stubEnv('NODE_ENV', 'production');
    const res = await POST(req(valid));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, code: 'not_configured' });
  });

  it('production + CONTACT_E2E_MOCK=1 without key -> mock ok (e2e harness)', async () => {
    delete env.RESEND_API_KEY;
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('CONTACT_E2E_MOCK', '1');
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('CONTACT_E2E_MOCK is ignored on Vercel production', async () => {
    delete env.RESEND_API_KEY;
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('CONTACT_E2E_MOCK', '1');
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = await POST(req(valid));
    expect(res.status).toBe(500);
  });

  it('smoke test: valid secret validates but never sends (no Origin needed)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SMOKE_TEST_SECRET', 'smoke-secret-0123456789');
    const res = await POST(
      req(valid, { headers: { origin: '', 'x-smoke-test': 'smoke-secret-0123456789' } }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, smoke: true });
    expect(sendMock).not.toHaveBeenCalled();
    expect(logSubmission).not.toHaveBeenCalled();
  });

  it('smoke test: wrong secret is treated as a normal (origin-checked) request', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SMOKE_TEST_SECRET', 'smoke-secret-0123456789');
    const res = await POST(
      req(valid, { headers: { origin: 'https://evil.example', 'x-smoke-test': 'nope' } }),
    );
    expect(res.status).toBe(403);
  });

  it('smoke test: still validates the payload', async () => {
    vi.stubEnv('SMOKE_TEST_SECRET', 'smoke-secret-0123456789');
    const res = await POST(
      req({ ...valid, email: 'x' }, { headers: { 'x-smoke-test': 'smoke-secret-0123456789' } }),
    );
    expect(res.status).toBe(400);
  });

  it('invalid fields -> 400 with zod codes per field', async () => {
    const res = await POST(req({ name: 'A', email: 'x', message: 'short', locale: 'en' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.code).toBe('validation');
    expect(json.fieldErrors.name).toContain('too_small');
    expect(json.fieldErrors.email).toContain('invalid_format');
    expect(json.fieldErrors.message).toContain('too_small');
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('honeypot -> 200, nothing sent', async () => {
    const res = await POST(req({ ...valid, company: 'Spam Inc' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('6th request from same IP -> 429 with Retry-After', async () => {
    for (let i = 0; i < 5; i++) expect((await POST(req(valid))).status).toBe(200);
    const res = await POST(req(valid));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect(await res.json()).toEqual({ ok: false, code: 'rate_limited' });
  });

  it('global daily limit applies across IPs', async () => {
    for (let i = 0; i < 50; i++)
      await POST(req(valid, { ip: `10.0.${Math.floor(i / 4)}.${i % 4}` }));
    const res = await POST(req(valid, { ip: '8.8.8.8' }));
    expect(res.status).toBe(429);
  });

  it('wrong Origin -> 403', async () => {
    const res = await POST(req(valid, { headers: { origin: 'https://evil.example' } }));
    expect(res.status).toBe(403);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('GET -> 405', async () => {
    expect(GET().status).toBe(405);
  });

  it('body over 16 KB -> 413', async () => {
    const res = await POST(req({ ...valid, message: 'a'.repeat(17 * 1024) }));
    expect(res.status).toBe(413);
  });

  it('Resend failure -> 502 server', async () => {
    sendMock.mockResolvedValue({ data: null, error: { message: 'boom' } });
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, code: 'server' });
  });

  it('logSubmission failure does not fail request', async () => {
    logSubmission.mockRejectedValue(new Error('wp down'));
    expect((await POST(req(valid))).status).toBe(200);
  });

  it('form post -> 303 to locale URL with sent=1 / error=code', async () => {
    const ok = await POST(req(valid, { form: true }));
    expect(ok.status).toBe(303);
    expect(ok.headers.get('Location')).toBe('/fa?sent=1#connection');
    const bad = await POST(req({ ...valid, name: '', locale: 'en' }, { form: true }));
    expect(bad.status).toBe(303);
    expect(bad.headers.get('Location')).toBe('/en?error=validation#connection');
  });

  it('escapes HTML in email template', async () => {
    const evil = {
      ...valid,
      name: '<script>alert(1)</script>',
      message: '<img src=x onerror=1> hello',
    };
    await POST(req(evil));
    const { html, text } = sendMock.mock.calls[0]?.[0];
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<img');
    expect(text).toContain('<script>'); // plain text is not HTML
    expect(
      buildHtml({ ...valid, locale: 'en' } as never, { timestamp: 't', userAgent: 'u' }),
    ).toContain('<div');
  });

  it('never logs body or email in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    env.NEXT_PUBLIC_SITE_URL = 'https://site.example';
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await POST(req(valid, { headers: { origin: 'https://site.example' } }));
    const all = [...info.mock.calls, ...err.mock.calls].flat().join('\n');
    expect(all).not.toContain('ada@example.com');
    expect(all).not.toContain('Hello there');
  });
});
