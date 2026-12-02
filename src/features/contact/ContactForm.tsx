'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useForm, useWatch, type FieldError } from 'react-hook-form';
import type { ContactContent } from '@/content/types';
import type { Locale } from '@/i18n/config';
import { submitContact } from './client';
import { contactResolver } from './clientValidation';
import type { ContactInput } from './schema';
import type { ContactErrorCode } from './types';

type FormContent = ContactContent['form'];
type Field = 'name' | 'email' | 'message';
type ErrorKey = keyof FormContent['errors'];
type Status = 'idle' | 'submitting' | 'success' | 'error';

const FIELDS: readonly Field[] = ['name', 'email', 'message'];
const MAX = { name: 100, email: 200, message: 5000 } as const;
const URL_CODES = ['validation', 'rate_limited', 'server', 'not_configured', 'network'] as const;

/** Maps a zod issue code (client or server) to a localized error key. Never exposes raw zod text. */
export function errorKeyFor(code: string | undefined, value: string): ErrorKey {
  if (value.trim().length === 0) return 'required';
  switch (code) {
    case 'too_small':
      return 'tooShort';
    case 'too_big':
      return 'tooLong';
    case 'invalid_format':
      return 'email';
    default:
      return 'required';
  }
}

const subscribeNoop = () => () => {};
const readSearch = () => window.location.search;
const readServerSearch = () => '';

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 animate-spin motion-reduce:animate-none"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
    >
      <circle cx="12" cy="12" r="9" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
    </svg>
  );
}

const inputClass =
  'block w-full min-h-12 rounded-xl border border-line bg-surface px-4 py-3 text-base text-text ' +
  'placeholder:text-muted/70 aria-[invalid=true]:border-danger';
const buttonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-medium';

interface Props {
  content: FormContent;
  locale: Locale;
}

export function ContactForm({ content, locale }: Props) {
  const t = useTranslations('contact.form');
  const [status, setStatus] = useState<Status>('idle');
  const [errorCode, setErrorCode] = useState<ContactErrorCode | null>(null);
  const [urlDismissed, setUrlDismissed] = useState(false);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const search = useSyncExternalStore(subscribeNoop, readSearch, readServerSearch);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    control,
    getValues,
    formState: { errors },
  } = useForm<ContactInput>({
    resolver: contactResolver,
    mode: 'onTouched',
    defaultValues: { name: '', email: '', message: '', company: '', locale },
  });

  // Progressive enhancement: the no-JS POST redirects back with ?sent=1 / ?error=<code>.
  const params = new URLSearchParams(search);
  const urlSent = params.get('sent') === '1';
  const urlErrorRaw = params.get('error');
  const urlError = URL_CODES.find((c) => c === urlErrorRaw) ?? null;
  const fromUrl = !urlDismissed && status === 'idle';
  const view: Status = fromUrl ? (urlSent ? 'success' : urlError ? 'error' : 'idle') : status;
  const shownCode: ContactErrorCode | null =
    view === 'error' ? (fromUrl ? urlError : errorCode) : null;

  useEffect(() => {
    if (view === 'success') successHeading.current?.focus();
  }, [view]);

  const messageLength = (useWatch({ control, name: 'message' }) ?? '').length;

  const textFor = useCallback(
    (field: Field, err: FieldError | undefined): string | null => {
      if (!err) return null;
      return content.errors[errorKeyFor(err.type, getValues(field) ?? '')];
    },
    [content.errors, getValues],
  );

  const onSubmit = useCallback(
    async (data: ContactInput) => {
      setUrlDismissed(true);
      setStatus('submitting');
      setErrorCode(null);
      const result = await submitContact({ ...data, company: data.company ?? '', locale });
      if (result.ok) {
        setStatus('success');
        return;
      }
      if (result.code === 'validation' && result.fieldErrors) {
        const first = FIELDS.find((f) => result.fieldErrors?.[f]?.length);
        for (const f of FIELDS) {
          const issue = result.fieldErrors[f]?.[0];
          if (issue) setError(f, { type: issue });
        }
        setStatus('error');
        setErrorCode('validation');
        if (first) setFocus(first);
        return;
      }
      setErrorCode(result.code);
      setStatus('error');
    },
    [locale, setError, setFocus],
  );

  // RHF focuses the first invalid field on a failed submit (shouldFocusError, DOM order).
  const retry = () => void handleSubmit(onSubmit)();

  const sendAnother = () => {
    reset({ name: '', email: '', message: '', company: '', locale });
    setUrlDismissed(true);
    setStatus('idle');
    setErrorCode(null);
    window.history.replaceState(null, '', window.location.pathname + '#connection');
    requestAnimationFrame(() => setFocus('name'));
  };

  const submitting = status === 'submitting';
  const hasFieldErrors = FIELDS.some((f) => errors[f]);
  const alertText =
    shownCode === 'rate_limited'
      ? content.errors.rateLimited
      : shownCode === 'network'
        ? content.errors.network
        : shownCode === 'not_configured'
          ? t('notConfigured')
          : shownCode === 'validation'
            ? t('validation')
            : content.errors.server;

  const live = submitting ? content.sending : view === 'success' ? t('successTitle') : '';

  return (
    <div data-contact-form className="w-full">
      <div aria-live="polite" role="status" className="sr-only">
        {live}
      </div>

      {view === 'success' ? (
        <div
          data-state="success"
          className="border-line bg-surface/80 rounded-2xl border p-6 backdrop-blur"
        >
          <h3
            ref={successHeading}
            tabIndex={-1}
            className="font-display text-text text-2xl outline-none"
          >
            {t('successTitle')}
          </h3>
          <p className="text-muted mt-2">{content.success}</p>
          <button
            type="button"
            onClick={sendAnother}
            className={`${buttonClass} border-line text-text mt-6 border`}
          >
            {t('sendAnother')}
          </button>
        </div>
      ) : (
        <form
          method="post"
          action="/api/contact"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          aria-busy={submitting}
          className="border-line bg-surface/80 flex flex-col gap-5 rounded-2xl border p-5 backdrop-blur sm:p-6"
        >
          <input type="hidden" defaultValue={locale} {...register('locale')} />

          {FIELDS.map((field) => {
            const err = errors[field] as FieldError | undefined;
            const msg = textFor(field, err);
            const errId = `contact-${field}-error`;
            const countId = 'contact-message-count';
            const describedBy =
              [msg ? errId : null, field === 'message' ? countId : null]
                .filter(Boolean)
                .join(' ') || undefined;
            const common = {
              id: `contact-${field}`,
              'aria-invalid': msg ? true : undefined,
              'aria-describedby': describedBy,
              'aria-required': true,
              className: inputClass,
              readOnly: submitting,
              placeholder: content.placeholders[field],
            } as const;
            return (
              <div key={field} className="flex flex-col gap-2">
                <label htmlFor={`contact-${field}`} className="text-text text-sm font-medium">
                  {content.labels[field]}
                </label>
                {field === 'message' ? (
                  <textarea rows={6} autoComplete="off" {...common} {...register('message')} />
                ) : field === 'email' ? (
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    dir="ltr"
                    {...common}
                    {...register('email')}
                  />
                ) : (
                  <input type="text" autoComplete="name" {...common} {...register('name')} />
                )}
                <div className="flex items-start justify-between gap-3">
                  <p id={errId} className="text-danger min-h-5 text-sm" hidden={!msg}>
                    {msg}
                  </p>
                  {field === 'message' && (
                    <p
                      id={countId}
                      className={`text-sm whitespace-nowrap ${messageLength > MAX.message ? 'text-danger' : 'text-muted'}`}
                    >
                      {t('charCount', { count: messageLength, max: MAX.message })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* Honeypot: unreachable by keyboard, hidden from assistive tech and sight. */}
          <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
            <input type="text" tabIndex={-1} autoComplete="off" {...register('company')} />
          </div>

          {hasFieldErrors && view !== 'error' && (
            <p role="status" className="text-danger text-sm">
              {t('summary')}
            </p>
          )}

          {view === 'error' && (
            <div
              role="alert"
              data-state="error"
              className="border-danger/60 text-text flex flex-col gap-3 rounded-xl border p-4"
            >
              <p className="font-medium">{t('errorTitle')}</p>
              <p className="text-sm">{alertText}</p>
              {shownCode !== 'validation' && (
                <button
                  type="button"
                  onClick={retry}
                  className={`${buttonClass} border-line text-text self-start border`}
                >
                  {t('retry')}
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className={`${buttonClass} bg-accent text-bg self-start disabled:opacity-70`}
          >
            {submitting && <Spinner />}
            {submitting ? content.sending : content.submit}
          </button>
        </form>
      )}
    </div>
  );
}
