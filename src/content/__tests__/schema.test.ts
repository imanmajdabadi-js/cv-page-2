// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isTodo, monthSchema, todo, todoOr, urlOrNull } from '../schema';

describe('todo helpers', () => {
  it('detects TODO placeholders', () => {
    expect(isTodo('TODO: write this')).toBe(true);
    expect(isTodo('todo: lower')).toBe(false);
    expect(isTodo('A TODO: later')).toBe(false);
    expect(isTodo(null)).toBe(false);
    expect(isTodo(3)).toBe(false);
  });
  it('todo() accepts any non-empty string', () => {
    expect(todo().safeParse('TODO: x').success).toBe(true);
    expect(todo().safeParse('real').success).toBe(true);
    expect(todo().safeParse('').success).toBe(false);
  });
  it('todoOr() accepts the inner schema or a TODO string', () => {
    const s = todoOr(monthSchema.options[1], 'a month');
    expect(s.safeParse('TODO: month').success).toBe(true);
    expect(s.safeParse('2020-05').success).toBe(true);
    expect(s.safeParse('2020-13').success).toBe(false);
    expect(s.safeParse('whenever').success).toBe(false);
  });
  it('urlOrNull accepts URL, TODO, null', () => {
    expect(urlOrNull.safeParse(null).success).toBe(true);
    expect(urlOrNull.safeParse('https://example.com').success).toBe(true);
    expect(urlOrNull.safeParse('TODO: url').success).toBe(true);
    expect(urlOrNull.safeParse('example').success).toBe(false);
  });
});
