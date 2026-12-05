import { getLocale, getTranslations } from 'next-intl/server';
import { ContactForm } from '@/features/contact/ContactForm';
import { getContentProvider } from '@/content/provider';
import { formatPhoneForLocale } from '@/lib/numerals';
import type { Locale } from '@/i18n/config';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { RevealWords } from './RevealWords';

const iconProps = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  className: 'size-5 shrink-0',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const MailIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3.5 7 8.5 6 8.5-6" />
  </svg>
);
const LinkedInIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 10.5V16M8 7.8v.01M12 16v-5.5M12 13c0-1.6 1-2.5 2.3-2.5S16.5 11.4 16.5 13v3" />
  </svg>
);
const GitHubIcon = () => (
  <svg {...iconProps}>
    <path d="M9 19c-4 1.2-4-2-6-2.5m12 4.5v-3.2a2.8 2.8 0 0 0-.8-2.2c2.700-.3 5.500-1.300 5.500-6A4.600 4.600 0 0 0 18.500 6a4.300 4.300 0 0 0-.1-3.200s-1-.3-3.400 1.300a11.700 11.700 0 0 0-6 0C6.600 2.500 5.600 2.800 5.600 2.800A4.300 4.300 0 0 0 5.500 6 4.600 4.600 0 0 0 4.300 9.200c0 4.600 2.800 5.600 5.500 6a2.800 2.800 0 0 0-.8 2.200V21" />
  </svg>
);
const PhoneIcon = () => (
  <svg {...iconProps}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const isUrl = (v: string | null | undefined): v is string => !!v && /^https?:\/\//i.test(v);
const isEmail = (v: string | null | undefined): v is string => !!v && /^[^\s@]+@[^\s@]+$/.test(v);
const isPhone = (v: string | null | undefined): v is string => !!v && /^TODO:/.test(v) === false && v.trim().length > 0;

const linkClass =
  'inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-surface/70 px-5 py-3 ' +
  'text-text backdrop-blur transition-colors hover:border-accent focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2';

export async function Section({ title, hideTitle = false, children }: ChapterSectionProps) {
  const locale = (await getLocale()) as Locale;
  const cp = getContentProvider();
  const [contact, site, t] = await Promise.all([
    cp.getContact(locale),
    cp.getSite(locale),
    getTranslations({ locale, namespace: 'contact' }),
  ]);
  const headingId = `${definition.id}-heading`;
  const year = new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-US', {
    useGrouping: false,
  }).format(new Date().getFullYear());

  const email = isEmail(site.email) ? site.email : null;
  const linkedin = isUrl(site.social.linkedin) ? site.social.linkedin : null;
  const github = isUrl(site.social.github) ? site.social.github : null;
  const phone = isPhone(site.phone) ? site.phone : null;
  const external = t('links.external');

  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
      className="relative"
    >
      <div className="mx-auto flex min-h-svh w-full max-w-6xl flex-col justify-center gap-10 px-6 py-24 md:px-10">
        <h2 id={headingId} className={hideTitle ? 'sr-only' : 'text-muted text-sm tracking-wide'}>
          {title}
        </h2>

        <p
          data-testid="contact-cta"
          className="font-display text-text text-5xl leading-[1.05] text-balance sm:text-7xl lg:text-8xl"
        >
          <RevealWords text={contact.cta} />
        </p>

        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col gap-8">
            <p className="text-muted max-w-prose text-lg [overflow-wrap:anywhere]">
              {contact.intro}
            </p>

            <div className="flex flex-col gap-4">
              <h3 className="text-muted text-sm">{t('links.heading')}</h3>
              <ul className="flex flex-wrap gap-3" role="list">
                {email && (
                  <li>
                    <a href={`mailto:${email}`} className={linkClass}>
                      <MailIcon />
                      <span>{contact.links.email}</span>
                    </a>
                  </li>
                )}
                {linkedin && (
                  <li>
                    <a
                      href={linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      <LinkedInIcon />
                      <span>{contact.links.linkedin}</span>
                      <span className="sr-only"> {external}</span>
                    </a>
                  </li>
                )}
                {github && (
                  <li>
                    <a
                      href={github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      <GitHubIcon />
                      <span>{contact.links.github}</span>
                      <span className="sr-only"> {external}</span>
                    </a>
                  </li>
                )}
                {phone && (
                  <li>
                    <a href={`tel:${phone.replace(/\s/g, '')}`} className={linkClass}>
                      <PhoneIcon />
                      <span>{contact.links.phone}</span>
                      <span dir="ltr">{formatPhoneForLocale(phone, locale)}</span>
                    </a>
                  </li>
                )}
              </ul>
            </div>

            {/* Personal note */}
            <div className="border-line/50 pt-6 text-muted text-sm">
              <p>
                {locale === 'fa'
                  ? 'بدون ربات، بدون قالب آماده — فقط یک مکالمه واقعی.'
                  : 'No bots, no templates — just a real conversation.'}
              </p>
            </div>
          </div>

          <div id="contact-form">
            <ContactForm content={contact.form} locale={locale} />
          </div>
        </div>

        {children}

        <footer className="border-line text-muted flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-sm">
          <p>{t('footer.copyright', { year, name: site.name })}</p>
          <a
            href="#entrance"
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
          >
            {t('footer.backToTop')}
          </a>
        </footer>
      </div>
    </section>
  );
}