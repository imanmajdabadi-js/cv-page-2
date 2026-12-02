import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FirstPlaceBadge } from './FirstPlaceBadge';

describe('FirstPlaceBadge', () => {
  it('is an image with the full accessible label and an ASCII numeral in en', () => {
    render(<FirstPlaceBadge locale="en" label="1st in class" institution="Bamdad Bootcamp" />);
    const badge = screen.getByRole('img', { name: '1st in class — Bamdad Bootcamp' });
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('1');
  });
  it('renders the Persian numeral in fa', () => {
    render(<FirstPlaceBadge locale="fa" label="رتبهٔ اول دوره" institution="بوت‌کمپ بامداد" />);
    expect(screen.getByRole('img', { name: /بامداد/ })).toHaveTextContent('۱');
  });
});
