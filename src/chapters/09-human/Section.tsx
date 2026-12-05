import type { CSSProperties, ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { SmartImage, toMediaMap, type MediaMap } from '@/components/SmartImage';
import { getContentProvider } from '@/content/provider';
import type { Locale } from '@/content/schema/common';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { revealStart } from './scrub';
import { SignatureWrapper } from './Signature';
import styles from './Human.module.css';

const MAIN_SIZES = '(min-width: 768px) 50vw, 100vw';

function Photo({
  id,
  index,
  media,
  sizes,
  className = '',
}: {
  id: string;
  index: number;
  media: MediaMap;
  sizes: string;
  className?: string;
}) {
  const asset = media[id];
  if (!asset) return null;
  return (
    <div className={`${styles.drift} ${className}`} style={{ '--k': 1 } as CSSProperties}>
      <figure
        className={`${styles.photo} bg-surface-2 -mx-6 md:mx-0`}
        style={
          {
            '--s': revealStart(index),
            aspectRatio: `${asset.width} / ${asset.height}`,
          } as CSSProperties
        }
      >
        <SmartImage
          mediaId={id}
          media={media}
          sizes={sizes}
          className={`${styles.photoImg} h-full w-full object-cover`}
        />
      </figure>
    </div>
  );
}

function PersonalityPill({
  label,
  icon,
}: {
  label: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      className={styles.personalityPill}
      aria-label={label}
    >
      <span className={styles.personalityIcon} aria-hidden="true">{icon}</span>
      <span className={styles.personalityLabel}>{label}</span>
    </button>
  );
}

const PersonalityIcons = {
  curiosity: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  ),
  perspective: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v10" />
      <path d="M3 15h18" />
      <path d="M9 15v6" />
      <path d="M15 15v6" />
    </svg>
  ),
  people: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
};

async function HumanContent(props: ChapterSectionProps) {
  const locale = (await getLocale()) as Locale;
  const cp = getContentProvider();
  const [human, mediaList, t] = await Promise.all([
    cp.getHuman(locale),
    cp.getMedia(locale),
    getTranslations({ locale, namespace: 'human' }),
  ]);
  const media = toMediaMap(mediaList);
  const ids = human.photos.filter((id) => media[id]);

  const personalities = [
    { key: 'curiosity', label: t('personalities.curiosity') },
    { key: 'perspective', label: t('personalities.perspective') },
    { key: 'people', label: t('personalities.people') },
  ] as const;

  return (
    <div
      className={styles.root}
      data-layout={ids.length === 1 ? 'single' : 'multiple'}
    >
      <div
        aria-hidden="true"
        className={`${styles.accentShape} bg-accent/10 pointer-events-none absolute -end-24 top-1/3 size-72 rounded-full blur-3xl md:size-[28rem]`}
      />
      <div className="relative mx-auto max-w-[88rem] overflow-hidden px-6 py-24 md:px-12 md:py-40">
        <div className="relative grid grid-cols-1 gap-x-8 gap-y-16 md:grid-cols-12 md:gap-y-24">
          {/* Main portrait - left side on desktop */}
          {ids[0] && (
            <div className="md:col-span-7 md:col-start-1">
              <Photo
                id={ids[0]}
                index={0}
                media={media}
                sizes={MAIN_SIZES}
                className={styles.mainPhoto}
              />
            </div>
          )}

          {/* Text content - right side on desktop */}
          <div className={ids[0] ? 'md:col-span-5 md:col-start-8 md:self-center' : 'md:col-span-12'}>
            <div className="flex flex-col gap-8">
              <h2
                id={`${definition.id}-heading`}
                className={
                  props.hideTitle
                    ? 'sr-only'
                    : 'text-muted text-sm font-medium ltr:tracking-[0.2em] ltr:uppercase rtl:tracking-[0.15em] rtl:uppercase'
                }
              >
                {t('sectionLabel')}
              </h2>
              <h3 className="font-display text-[clamp(2.25rem,5.2vw,5rem)] leading-[1.05] font-semibold break-words ltr:tracking-tight rtl:tracking-tight">
                {human.heading}
              </h3>
              <div className="flex max-w-[64ch] flex-col gap-5 text-lg leading-relaxed">
                {human.paragraphs.map((p, i) => (
                  <p key={i} className={`break-words ${i === 0 ? styles.dropCap : ''}`}>
                    {p}
                  </p>
                ))}
              </div>
              <blockquote className="border-accent font-display border-s-4 ps-6 text-[clamp(1.5rem,2.8vw,2.5rem)] leading-snug break-words">
                {human.pullQuote}
              </blockquote>

              {/* Personality concepts */}
              <div className={styles.personalityRow} role="list" aria-label={t('personalities.label')}>
                {personalities.map((p) => (
                  <PersonalityPill
                    key={p.key}
                    label={p.label}
                    icon={PersonalityIcons[p.key as keyof typeof PersonalityIcons]}
                  />
                ))}
              </div>

              {/* Signature - appears at the end of the chapter */}
              <div className={styles.signatureWrapper} aria-hidden="true">
                <SignatureWrapper />
                <p className={styles.signatureLabel}>
                  {locale === 'fa' ? 'ایمان مجدآبادی' : 'Iman Majdabadi'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {props.children}
    </div>
  );
}

export function Section(props: ChapterSectionProps) {
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={`${definition.id}-heading`}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <HumanContent {...props} />
    </section>
  );
}