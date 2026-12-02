import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContactContent } from '@/content/types';
import type { Locale } from '@/i18n/config';
import { ContactForm, errorKeyFor } from './ContactForm';
import { submitContact } from './client';

const FORM: Record<Locale, ContactContent['form']> = {
  en: {
    labels: { name: 'Name', email: 'Email', message: 'Message' },
    placeholders: { name: 'Your name', email: 'you@example.com', message: 'Tell me' },
    submit: 'Send message',
    sending: 'Sending…',
    success: 'Thanks! Sent.',
    errors: {
      required: 'This field is required.',
      email: 'Please enter a valid email address.',
      tooShort: 'Please write a little more.',
      tooLong: 'That message is too long.',
      rateLimited: 'Too many messages.',
      server: 'Server problem.',
      network: 'Network error.',
    },
  },
  fa: {
    labels: { name: 'نام', email: 'ایمیل', message: 'پیام' },
    placeholders: { name: 'نام شما', email: 'you@example.com', message: 'بنویسید' },
    submit: 'ارسال پیام',
    sending: 'در حال ارسال…',
    success: 'ممنون!',
    errors: {
      required: 'این فیلد الزامی است.',
      email: 'ایمیل معتبر وارد کنید.',
      tooShort: 'کمی بیشتر بنویسید.',
      tooLong: 'پیام طولانی است.',
      rateLimited: 'پیام‌های زیاد.',
      server: 'مشکل سرور.',
      network: 'خطای شبکه.',
    },
  },
};
const UI = {
  contact: {
    form: {
      charCount: '{count, number} / {max, number}',
      summary: 'Fix the fields.',
      errorTitle: 'Not sent',
      retry: 'Try again',
      successTitle: 'Message sent',
      sendAnother: 'Send another message',
      notConfigured: 'Unavailable.',
      validation: 'Check the fields.',
    },
  },
};

function setup(locale: Locale = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={UI}>
      <ContactForm content={FORM[locale]} locale={locale} />
    </NextIntlClientProvider>,
  );
}

function mockFetch(impl: () => Promise<Response>) {
  const spy = vi.fn(impl);
  vi.stubGlobal('fetch', spy);
  return spy;
}
const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

async function fillValid(user: ReturnType<typeof userEvent.setup>, locale: Locale = 'en') {
  await user.type(screen.getByLabelText(FORM[locale].labels.name), 'Ada Lovelace');
  await user.type(screen.getByLabelText(FORM[locale].labels.email), 'ada@example.com');
  await user.type(screen.getByLabelText(FORM[locale].labels.message), 'Hello, a longer message.');
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
});

describe('errorKeyFor', () => {
  it('maps zod codes to localized keys', () => {
    expect(errorKeyFor('too_small', '')).toBe('required');
    expect(errorKeyFor('too_small', 'a')).toBe('tooShort');
    expect(errorKeyFor('too_big', 'x')).toBe('tooLong');
    expect(errorKeyFor('invalid_format', 'x')).toBe('email');
    expect(errorKeyFor('invalid_type', 'x')).toBe('required');
  });
});

describe.each(['en', 'fa'] as const)('ContactForm validation (%s)', (locale) => {
  it('shows localized errors on submit and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    const fetchSpy = mockFetch(() => json({ ok: true }));
    setup(locale);
    await user.click(screen.getByRole('button', { name: FORM[locale].submit }));
    const name = screen.getByLabelText(FORM[locale].labels.name);
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getAllByText(FORM[locale].errors.required).length).toBeGreaterThan(0);
    expect(name).toHaveFocus();
    expect(name.getAttribute('aria-describedby')).toContain('contact-name-error');
    expect(document.getElementById('contact-name-error')).toHaveTextContent(
      FORM[locale].errors.required,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('validates email on blur', async () => {
    const user = userEvent.setup();
    setup(locale);
    const email = screen.getByLabelText(FORM[locale].labels.email);
    expect(email).toHaveAttribute('dir', 'ltr');
    await user.type(email, 'nope');
    await user.tab();
    await waitFor(() =>
      expect(document.getElementById('contact-email-error')).toHaveTextContent(
        FORM[locale].errors.email,
      ),
    );
  });
});

describe('ContactForm submission', () => {
  it('goes submitting then success with focus on the confirmation', async () => {
    const user = userEvent.setup();
    let resolve!: (r: Response) => void;
    const fetchSpy = mockFetch(() => new Promise<Response>((r) => (resolve = r)));
    setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    const busy = await screen.findByRole('button', { name: /Sending/ });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');
    await act(async () => resolve(new Response(JSON.stringify({ ok: true }), { status: 200 })));
    const heading = await screen.findByRole('heading', { name: 'Message sent' });
    expect(heading).toHaveFocus();
    expect(fetchSpy).toHaveBeenCalledOnce();
    const body = JSON.parse(
      String(
        (fetchSpy.mock.calls[0] as unknown[])[1]
          ? (fetchSpy.mock.calls[0] as unknown as [string, RequestInit])[1].body
          : '{}',
      ),
    ) as Record<string, string>;
    expect(body).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com', locale: 'en' });
    await user.click(screen.getByRole('button', { name: 'Send another message' }));
    expect(screen.getByLabelText('Name')).toHaveValue('');
  });

  it.each([
    ['rate_limited', 429, 'Too many messages.'],
    ['server', 502, 'Server problem.'],
    ['not_configured', 500, 'Unavailable.'],
  ])('shows an alert for %s and keeps the input', async (code, status, text) => {
    const user = userEvent.setup();
    mockFetch(() => json({ ok: false, code }, status));
    setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(text);
    expect(screen.getByLabelText('Name')).toHaveValue('Ada Lovelace');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('maps server validation errors onto fields', async () => {
    const user = userEvent.setup();
    mockFetch(() =>
      json({ ok: false, code: 'validation', fieldErrors: { email: ['invalid_format'] } }, 400),
    );
    setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() =>
      expect(document.getElementById('contact-email-error')).toHaveTextContent(
        'Please enter a valid email address.',
      ),
    );
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  it('shows the network error and retries', async () => {
    const user = userEvent.setup();
    const spy = mockFetch(() => Promise.reject(new TypeError('offline')));
    setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error.');
    spy.mockImplementation(() => json({ ok: true }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Message sent' })).toBeInTheDocument();
  });

  it('honeypot is out of the tab order and hidden from assistive tech', () => {
    const { container } = setup();
    const hp = container.querySelector<HTMLInputElement>('input[name="company"]')!;
    expect(hp).toHaveAttribute('tabindex', '-1');
    expect(hp).toHaveAttribute('autocomplete', 'off');
    expect(hp.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('shows the success state from ?sent=1 (progressive enhancement)', () => {
    window.history.replaceState(null, '', '/en?sent=1#connection');
    setup();
    expect(screen.getByRole('heading', { name: 'Message sent' })).toBeInTheDocument();
  });

  it('shows an error alert from ?error=rate_limited', () => {
    window.history.replaceState(null, '', '/en?error=rate_limited');
    setup();
    expect(screen.getByRole('alert')).toHaveTextContent('Too many messages.');
  });
});

describe('submitContact', () => {
  const data = {
    name: 'Ada',
    email: 'a@b.co',
    message: 'long enough message',
    company: '',
    locale: 'en' as const,
  };

  it('resolves { ok: false, code: "network" } on a 15 s timeout', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_res, rej) => {
            init.signal?.addEventListener('abort', () =>
              rej(new DOMException('aborted', 'AbortError')),
            );
          }),
      ),
    );
    const p = submitContact(data);
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(p).resolves.toEqual({ ok: false, code: 'network' });
  });

  it('maps a non-JSON error body to server and a 429 to rate_limited', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('oops', { status: 500 }))),
    );
    await expect(submitContact(data)).resolves.toEqual({ ok: false, code: 'server' });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => json({ ok: false, code: 'rate_limited' }, 429)),
    );
    await expect(submitContact(data)).resolves.toEqual({ ok: false, code: 'rate_limited' });
  });
});
