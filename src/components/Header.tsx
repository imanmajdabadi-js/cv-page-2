import { ChapterNav, type ChapterTitles } from '@/components/ChapterNav';
import { LocaleSwitcher } from '@/components/LocaleSwitcher';
import { ThemeToggle } from '@/components/ThemeToggle';

/** Transparent header overlaid on the scene: monogram, chapter nav, theme and locale controls. */
export function Header({
  name,
  monogram,
  titles,
}: {
  name: string;
  monogram: string;
  titles: ChapterTitles;
}) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] px-4 py-3 backdrop-blur-md md:px-8">
      <a
        href="#entrance"
        className="font-display pointer-events-auto inline-block min-w-6 px-1 text-lg font-semibold"
      >
        <span aria-hidden="true">{monogram}</span>
        <span className="sr-only">{name}</span>
      </a>
      <div className="pointer-events-auto flex items-center gap-3 md:gap-5">
        <ChapterNav titles={titles} />
        <ThemeToggle className="p-1" />
        <LocaleSwitcher />
      </div>
    </header>
  );
}
