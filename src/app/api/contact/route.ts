import { contactSchema, type ContactInput } from '@/features/contact/schema';
import type { ContactErrorCode, ContactResult } from '@/features/contact/types';
import { logSubmission } from '@/features/contact/server/log';
import { GLOBAL_KEY, checkRateLimit } from '@/features/contact/server/rateLimit';
import { sendContactEmail } from '@/features/contact/server/send';
import { summarizeUserAgent } from '@/features/contact/server/templates';

import { timingSafeEqual } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 16 * 1024;
const STATUS: Record<Exclude<ContactErrorCode, 'network'>, number> = {
  validation: 400,
  rate_limited: 429,
  not_configured: 500,
  server: 502,
};

type Mode = 'json' | 'form';

/** Post-deploy smoke test: `x-smoke-test: <SMOKE_TEST_SECRET>`. Constant-time compare; disabled when unset. */
function isSmokeTest(request: Request): boolean {
  const secret = process.env.SMOKE_TEST_SECRET;
  const given = request.headers.get('x-smoke-test');
  if (!secret || secret.length < 16 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

function respond(
  mode: Mode,
  locale: 'en' | 'fa',
  result: ContactResult,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  if (mode === 'form') {
    const q = result.ok ? 'sent=1' : `error=${result.code}`;
    return new Response(null, {
      status: 303,
      headers: { ...headers, Location: `/${locale}?${q}#connection` },
    });
  }
  return Response.json(result, { status, headers });
}

function allowedOrigins(): Set<string> {
  const set = new Set<string>();
  try {
    set.add(new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '').origin);
  } catch {
    // unset or invalid
  }
  if (process.env.NODE_ENV !== 'production') {
    set.add('http://localhost:3000');
    set.add('http://127.0.0.1:3000');
  }
  return set;
}

function originAllowed(request: Request): boolean {
  const source = request.headers.get('origin') ?? request.headers.get('referer');
  const isProd = process.env.NODE_ENV === 'production';
  if (!source) return !isProd;
  let origin: string;
  try {
    origin = new URL(source).origin;
  } catch {
    return false;
  }
  if (allowedOrigins().has(origin)) return true;
  if (!isProd) {
    const { hostname } = new URL(origin);
    return hostname === 'localhost' || hostname === '127.0.0.1';
  }
  return false;
}

async function readBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  const buf = await request.arrayBuffer();
  return buf.byteLength > MAX_BODY_BYTES ? null : new TextDecoder().decode(buf);
}

function parseRaw(body: string, mode: Mode): Record<string, unknown> | null {
  if (mode === 'form') return Object.fromEntries(new URLSearchParams(body));
  try {
    const parsed: unknown = JSON.parse(body);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  const log = (outcome: string) => console.info(`[contact ${requestId}] ${outcome}`);

  const contentType = request.headers.get('content-type') ?? '';
  const mode: Mode = contentType.includes('application/x-www-form-urlencoded') ? 'form' : 'json';

  const smoke = isSmokeTest(request);

  if (!smoke && !originAllowed(request)) {
    log('forbidden_origin');
    return Response.json({ ok: false, code: 'server' } satisfies ContactResult, { status: 403 });
  }

  const body = await readBody(request);
  if (body === null) {
    log('too_large');
    return Response.json({ ok: false, code: 'validation' } satisfies ContactResult, {
      status: 413,
    });
  }

  const raw = parseRaw(body, mode);
  const rawLocale = raw?.locale === 'fa' ? 'fa' : 'en';
  if (!raw) {
    log('bad_body');
    return respond(mode, rawLocale, { ok: false, code: 'validation' }, 400);
  }

  // Honeypot: pretend success, send nothing.
  if (typeof raw.company === 'string' && raw.company.length > 0) {
    log('honeypot');
    return respond(mode, rawLocale, { ok: true });
  }

  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'unknown';
  for (const key of [`ip:${ip}`, GLOBAL_KEY]) {
    const rl = await checkRateLimit(key);
    if (!rl.ok) {
      log('rate_limited');
      return respond(mode, rawLocale, { ok: false, code: 'rate_limited' }, 429, {
        'Retry-After': String(rl.retryAfter ?? 60),
      });
    }
  }

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    log('validation');
    const fieldErrors: Partial<Record<keyof ContactInput, string[]>> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? '') as keyof ContactInput;
      (fieldErrors[field] ??= []).push(issue.code);
    }
    return respond(mode, rawLocale, { ok: false, code: 'validation', fieldErrors }, 400);
  }
  const input = parsed.data;

  if (smoke) {
    log('smoke_ok');
    return Response.json({ ok: true, smoke: true });
  }

  const outcome = await sendContactEmail(
    input,
    {
      timestamp: new Date().toISOString(),
      userAgent: summarizeUserAgent(request.headers.get('user-agent')),
    },
    requestId,
  );

  if (outcome === 'not_configured') {
    log('not_configured');
    return respond(
      mode,
      input.locale,
      { ok: false, code: 'not_configured' },
      STATUS.not_configured,
    );
  }
  if (outcome === 'failed') {
    log('send_failed');
    return respond(mode, input.locale, { ok: false, code: 'server' }, STATUS.server);
  }

  try {
    await logSubmission(input);
  } catch {
    // must not fail the request
  }
  log(outcome);
  return respond(mode, input.locale, { ok: true });
}

const methodNotAllowed = () => new Response(null, { status: 405, headers: { Allow: 'POST' } });
export const GET = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
