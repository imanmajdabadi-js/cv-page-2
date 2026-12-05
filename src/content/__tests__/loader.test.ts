// @vitest-environment node
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { ContentError, loadContent, loadLocale } from '../loader';
import { VALID_FIXTURE, withFixture } from './helpers';

vi.mock('server-only', () => ({}));

describe('loader', () => {
  it('loads and merges the valid fixture for both locales', async () => {
    const en = await loadLocale('en', VALID_FIXTURE);
    const fa = await loadLocale('fa', VALID_FIXTURE);
    expect(en.site.name).toBe('Iman Majdabadi');
    expect(fa.site.name).toBe('ایمان مجدآبادی');
    expect(en.site.email).toMatch(/^TODO:/);
    // shared + locale fields are merged by id
    expect(en.projects[0]).toMatchObject({
      id: 'legal-office',
      year: '2022',
      name: 'Legal Office Management System',
    });
    expect(fa.media.find((m) => m.id === 'portrait')).toMatchObject({
      src: expect.stringContaining('/images/'),
      alt: expect.any(String),
    });
    expect(en.engineering.layers.map((l) => l.id)).toEqual(['ui', 'state']);
    expect(en.biography.bootcamps).toHaveLength(2);
    expect(en.biography.bootcamps[1]).toMatchObject({
      id: 'bamdad',
      badgeLabel: 'Top Student in Class',
      photoId: 'bootcamp-photo',
    });
  });

  it('sorts by `order`, not file order', async () => {
    const en = await loadLocale('en', VALID_FIXTURE);
    // fixture lists rashin-teb first (order 1), then nami-gasht (2), golrang (3), bamdad (4)
    expect(en.experience.map((e) => e.id)).toEqual(['rashin-teb', 'nami-gasht', 'golrang', 'bamdad']);
    await withFixture(async (root, edit) => {
      await edit('shared/projects.yaml', (l) => [
        { ...l[0], order: 9 },
        { ...l[1], order: 1 },
      ]);
      expect((await loadLocale('en', root)).projects.map((p) => p.id)).toEqual([
        'idicorp',
        'legal-office',
      ]);
    });
  });

  it('reports a missing fa id with the file and id', async () => {
    await withFixture(async (root, edit) => {
      await edit('fa/projects.yaml', (o) => {
        delete o.idicorp;
        return o;
      });
      await expect(loadLocale('fa', root)).rejects.toThrow(
        'content/fa/projects.yaml is missing id "idicorp" (present in shared/projects.yaml)',
      );
      await expect(loadLocale('en', root)).resolves.toBeDefined();
    });
  });

  it('reports ids present in a locale but not in shared', async () => {
    await withFixture(async (root, edit) => {
      await edit('en/projects.yaml', (o) => ({ ...o, ghost: o.idicorp }));
      await expect(loadLocale('en', root)).rejects.toThrow(
        /content\/en\/projects\.yaml has id "ghost"/,
      );
    });
  });

  it('rejects unknown keys (typos) naming file and key', async () => {
    await withFixture(async (root, edit) => {
      await edit('en/site.yaml', (o) => {
        o.positionning = o.positioning;
        delete o.positioning;
        return o;
      });
      const err = await loadLocale('en', root).catch((e) => e);
      expect(err).toBeInstanceOf(ContentError);
      expect(err.message).toContain('content/en/site.yaml');
      expect(err.message).toContain('positionning');
      expect(err.message).toContain('positioning');
    });
  });

  it('rejects typos inside nested map entries', async () => {
    await withFixture(async (root, edit) => {
      await edit('en/projects.yaml', (o) => {
        o['legal-office'].tagLine = 'x';
        return o;
      });
      await expect(loadLocale('en', root)).rejects.toThrow(
        /content\/en\/projects\.yaml › legal-office.*tagLine/,
      );
    });
  });

  it('rejects unknown media ids', async () => {
    await withFixture(async (root, edit) => {
      await edit('shared/projects.yaml', (l) => {
        l[0].screenshots = ['nope'];
        return l;
      });
      await expect(loadLocale('en', root)).rejects.toThrow(
        'content/shared/projects.yaml › legal-office.screenshots[0]: unknown media id "nope"',
      );
    });
  });

  it('requires fa _meta and accepts reviewed', async () => {
    await withFixture(async (root, edit) => {
      await edit('fa/hero.yaml', (o) => {
        delete o._meta;
        return o;
      });
      await expect(loadLocale('fa', root)).rejects.toThrow('content/fa/hero.yaml › _meta');
    });
    await withFixture(async (root, edit) => {
      await edit('fa/hero.yaml', (o) => ({ ...o, _meta: { status: 'reviewed' } }));
      const r = await loadContent(root);
      expect(r.issues).toEqual([]);
      expect(r.drafts).not.toContain('content/fa/hero.yaml');
      expect(r.drafts).toContain('content/fa/site.yaml');
    });
  });

  it('checks ui.yaml key parity between locales', async () => {
    await withFixture(async (root, edit) => {
      await edit('fa/ui.yaml', (o) => {
        delete o.common.close;
        return o;
      });
      await expect(loadLocale('fa', root)).rejects.toThrow(
        'content/fa/ui.yaml is missing key "common.close"',
      );
    });
  });

  it('accepts YYYY-MM or TODO dates and rejects other strings', async () => {
    await withFixture(async (root, edit) => {
      await edit('shared/experience.yaml', (l) => {
        l[0].start = 'March 2021';
        return l;
      });
      await expect(loadLocale('en', root)).rejects.toThrow(/shared\/experience\.yaml › 0\.start/);
    });
  });

  it('names the file when it is missing or malformed', async () => {
    await withFixture(async (root) => {
      await rm(path.join(root, 'en/hero.yaml'));
      await expect(loadLocale('en', root)).rejects.toThrow('content/en/hero.yaml is missing');
    });
  });

  it('collects TODO placeholders with file and key path', async () => {
    const { todos } = await loadContent(VALID_FIXTURE);
    expect(todos).toContainEqual({
      file: 'content/en/projects.yaml',
      keyPath: 'idicorp.tagline',
      value: expect.stringMatching(/^TODO:/),
    });
    expect(todos.every((t) => t.value.startsWith('TODO:'))).toBe(true);
  });

  it('validates the real /content with no errors', async () => {
    const { issues } = await loadContent();
    expect(issues).toEqual([]);
  });
});
