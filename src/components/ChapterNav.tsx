'use client';

import { useTranslations } from 'next-intl';
import { useState, type MouseEvent } from 'react';
import { Dialog } from '@/components/Dialog';
import { useIsActive } from '@/experience/hooks';
import { scrollToChapter } from '@/experience/scroll';
import { CHAPTER_IDS, type ChapterId } from '@/experience/store';

export type ChapterTitles = Record<ChapterId, string>;

function ChapterLink({
  id,
  title,
  onNavigate,
  className,
}: {
  id: ChapterId;
  title: string;
  onNavigate?: () => void;
  className?: string;
}) {
  const active = useIsActive(id);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    if (!document.querySelector(`section[data-chapter="${id}"]`)) return; // native hash nav
    e.preventDefault();
    onNavigate?.();
    scrollToChapter(id);
    history.replaceState(null, '', `#${id}`);
  };
  return (
    <a
      href={`#${id}`}
      onClick={onClick}
      aria-current={active ? 'location' : undefined}
      className={`${className ?? ''} ${active ? 'text-accent' : 'text-muted hover:text-text'}`}
    >
      {title}
    </a>
  );
}

/** Desktop: compact inline list. Mobile: menu button opening a Dialog with the same list. */
export function ChapterNav({ titles }: { titles: ChapterTitles }) {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);

  return (
    <nav aria-label={t('label')} className="flex items-center">
      <ul className="hidden items-center gap-3 text-xs lg:flex xl:gap-4">
        {CHAPTER_IDS.map((id) => (
          <li key={id}>
            <ChapterLink id={id} title={titles[id]} />
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="border-line rounded-full border px-3 py-1.5 text-sm lg:hidden"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {t('openMenu')}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('chapters')}>
        <ol className="flex flex-col gap-1">
          {CHAPTER_IDS.map((id) => (
            <li key={id}>
              <ChapterLink
                id={id}
                title={titles[id]}
                onNavigate={() => setOpen(false)}
                className="block rounded px-2 py-2"
              />
            </li>
          ))}
        </ol>
      </Dialog>
    </nav>
  );
}
