import type { CSSProperties, ReactNode } from 'react';
import { getLocale } from 'next-intl/server';
import { SmartImage, toMediaMap, type MediaMap } from '@/components/SmartImage';
import { getContentProvider } from '@/content/provider';
import type { Locale } from '@/content/schema/common';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { HumanScrub } from './HumanScrub';
import { MAX_HUMAN_PHOTOS, selectHumanLayout } from './layout';
import { revealStart } from './scrub';
import styles from './Human.module.css';

const MAIN_SIZES = '(min-width: 768px) 58vw, 100vw';
const SIDE_SIZES = '(min-width: 768px) 34vw, 100vw';

/** Placement of the secondary photos (desktop). Logical columns, so RTL mirrors automatically. */
const TRIO_SLOTS = ['md:col-span-4 md:col-start-2', 'md:col-span-5 md:col-start-7 md:mt-24'];
const GALLERY_SLOTS = [
  'md:col-span-4',
  'md:col-span-4 md:mt-20',
  'md:col-span-4 md:mt-6',
  'md:col-span-4 md:-mt-4',
  'md:col-span-4 md:mt-16',
];

function Photo({
  id,
  index,
  media,
  sizes,
  drift = 1,
  className = '',
}: {
  id: string;
  index: number;
  media: MediaMap;
  sizes: string;
  drift?: number;
  className?: string;
}) {
  const asset = media[id];
  if (!asset) return null;
  return (
    <div className={`${styles.drift} ${className}`} style={{ '--k': drift } as CSSProperties}>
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

function TextBlock({
  title,
  hideTitle,
  heading,
  paragraphs,
  pullQuote,
  children,
}: {
  title: string;
  hideTitle: boolean;
  heading: string;
  paragraphs: string[];
  pullQuote: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-8 md:col-span-5 md:self-center">
      <h2
        id={`${definition.id}-heading`}
        className={
          hideTitle
            ? 'sr-only'
            : 'text-muted text-sm font-medium ltr:tracking-[0.2em] ltr:uppercase'
        }
      >
        {title}
      </h2>
      <h3 className="font-display text-[clamp(2.25rem,5.2vw,5rem)] leading-[1.05] font-semibold break-words ltr:tracking-tight">
        {heading}
      </h3>
      <div className="flex max-w-[64ch] flex-col gap-5 text-lg leading-relaxed">
        {paragraphs.map((p, i) => (
          <p key={i} className={`break-words ${i === 0 ? styles.dropCap : ''}`}>
            {p}
          </p>
        ))}
      </div>
      <blockquote className="border-accent font-display border-s-4 ps-6 text-[clamp(1.5rem,2.8vw,2.5rem)] leading-snug break-words">
        {pullQuote}
      </blockquote>
      {children}
    </div>
  );
}

async function HumanContent(props: ChapterSectionProps) {
  const locale = (await getLocale()) as Locale;
  const cp = getContentProvider();
  const [human, mediaList] = await Promise.all([cp.getHuman(locale), cp.getMedia(locale)]);
  const media = toMediaMap(mediaList);
  const ids = human.photos.filter((id) => media[id]).slice(0, MAX_HUMAN_PHOTOS);
  const layout = selectHumanLayout(ids.length);
  const [main, ...rest] = ids;
  const slots = layout === 'trio' ? TRIO_SLOTS : GALLERY_SLOTS;

  return (
    <HumanScrub>
      <div
        className="relative mx-auto max-w-[88rem] overflow-hidden px-6 py-24 md:px-12 md:py-40"
        data-layout={layout}
      >
        <div
          aria-hidden="true"
          className={`${styles.accentShape} bg-accent/10 pointer-events-none absolute -end-24 top-1/3 size-72 rounded-full blur-3xl md:size-[28rem]`}
        />
        <div className="relative grid grid-cols-1 gap-x-8 gap-y-16 md:grid-cols-12 md:gap-y-24">
          {main && (
            <div className="md:col-span-7">
              <Photo id={main} index={0} media={media} sizes={MAIN_SIZES} drift={0.6} />
            </div>
          )}
          <div className={main ? 'contents' : 'md:col-span-12'}>
            <TextBlock
              title={props.title}
              hideTitle={props.hideTitle ?? false}
              heading={human.heading}
              paragraphs={human.paragraphs}
              pullQuote={human.pullQuote}
            >
              {props.children}
            </TextBlock>
          </div>
          {rest.map((id, i) => (
            <Photo
              key={id}
              id={id}
              index={i + 1}
              media={media}
              sizes={SIDE_SIZES}
              drift={i % 2 ? 1 : 0.5}
              className={slots[i] ?? 'md:col-span-4'}
            />
          ))}
        </div>
      </div>
    </HumanScrub>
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
