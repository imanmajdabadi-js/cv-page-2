import { act, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { experienceStore } from '@/experience/store';
import { nodeProgress } from '../math';
import { OrbitStage, type StageEntry } from '../OrbitStage';

const scrollToChapter = vi.fn();
vi.mock('@/experience/scroll', () => ({
  scrollToChapter: (...a: unknown[]) => scrollToChapter(...a),
}));

const messages = {
  orbit: { listLabel: 'Companies', announce: '{role} at {company}', achievements: 'Achievements' },
};

const fixture = (n: number): StageEntry[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `c${i}`,
    company: `Company ${i}`,
    role: `Role ${i}`,
    range: 'TODO: range',
    dateTime: null,
    summary: 'TODO: summary',
    achievements: ['TODO: a'],
    logoSrc: `/logo-${i}.svg`,
    logo: <span>logo {i}</span>,
  }));

function setup(n: number, dir: 'ltr' | 'rtl' = 'ltr') {
  experienceStore.getState().set({ dir, focus: null });
  return render(
    <NextIntlClientProvider locale={dir === 'rtl' ? 'fa' : 'en'} messages={messages}>
      <OrbitStage entries={fixture(n)} core={<span>core</span>} articles={<article>a</article>} />
    </NextIntlClientProvider>,
  );
}

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
});
afterEach(() => {
  scrollToChapter.mockClear();
  experienceStore.getState().set({
    chapterProgress: { ...experienceStore.getState().chapterProgress, orbit: 0 },
    focus: null,
  });
});

describe.each([1, 4, 8])('OrbitStage with %i entries', (n) => {
  it('renders one button per company with a single tab stop', () => {
    setup(n);
    const buttons = screen.getAllByRole('button', { hidden: true });
    expect(buttons).toHaveLength(n);
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    expect(buttons[0]).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('list', { name: 'Companies', hidden: true })).toBeInTheDocument();
  });
});

describe('OrbitStage interaction', () => {
  it('ArrowRight x2 selects the third node and scrolls to its progress', () => {
    setup(4);
    const buttons = screen.getAllByRole('button', { hidden: true });
    buttons[0]!.focus();
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' });
    fireEvent.keyDown(buttons[1]!, { key: 'ArrowRight' });
    expect(buttons[2]).toHaveAttribute('aria-current', 'true');
    expect(scrollToChapter).toHaveBeenLastCalledWith('orbit', {
      offset: nodeProgress(2, 4),
      duration: 0.6,
    });
    expect(experienceStore.getState().focus).toEqual({ chapter: 'orbit', id: 'c2' });
    expect(document.activeElement).toBe(buttons[2]);
    expect(screen.getByText('Role 2 at Company 2')).toBeInTheDocument();
  });

  it('mirrors arrows in rtl', () => {
    setup(4, 'rtl');
    const buttons = screen.getAllByRole('button', { hidden: true });
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowLeft' });
    expect(buttons[1]).toHaveAttribute('aria-current', 'true');
    fireEvent.keyDown(buttons[1]!, { key: 'ArrowRight' });
    expect(buttons[0]).toHaveAttribute('aria-current', 'true');
  });

  it('Home/End jump and click selects', () => {
    setup(4);
    const buttons = screen.getAllByRole('button', { hidden: true });
    fireEvent.keyDown(buttons[0]!, { key: 'End' });
    expect(buttons[3]).toHaveAttribute('aria-current', 'true');
    fireEvent.click(buttons[1]!);
    expect(buttons[1]).toHaveAttribute('aria-current', 'true');
    fireEvent.keyDown(buttons[1]!, { key: 'Home' });
    expect(buttons[0]).toHaveAttribute('aria-current', 'true');
  });

  it('follows scroll progress and a manual wheel interrupts a pending move', () => {
    setup(4);
    const buttons = screen.getAllByRole('button', { hidden: true });
    act(() => {
      experienceStore.getState().set({
        chapterProgress: {
          ...experienceStore.getState().chapterProgress,
          orbit: nodeProgress(3, 4),
        },
      });
    });
    expect(buttons[3]).toHaveAttribute('aria-current', 'true');
    fireEvent.click(buttons[0]!);
    expect(experienceStore.getState().focus?.id).toBe('c0');
    act(() => {
      window.dispatchEvent(new Event('wheel'));
    });
    expect(experienceStore.getState().focus).toBeNull();
    expect(buttons[3]).toHaveAttribute('aria-current', 'true');
  });
});
