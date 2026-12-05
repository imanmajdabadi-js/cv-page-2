// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createYamlProvider } from '../providers/yaml';
import { getContentProvider } from '../provider';
import { VALID_FIXTURE, withFixture } from './helpers';

vi.mock('server-only', () => ({}));

afterEach(() => vi.unstubAllEnvs());

describe('yaml provider', () => {
  it('implements the ContentProvider interface', async () => {
    const p = createYamlProvider(VALID_FIXTURE);
    expect((await p.getSite('en')).roles).toEqual(['Frontend Developer', 'Creative Engineer']);
    expect((await p.getHero('fa')).headline).toHaveLength(2);
    expect((await p.getBiography('en')).law.fromLabel).toBeTruthy();
    expect((await p.getExperience('en')).length).toBe(4);
    expect((await p.getEngineering('en')).layers.length).toBe(2);
    expect((await p.getHuman('en')).photos).toEqual(['beyond-portrait', 'beyond-candid-1', 'beyond-candid-2']);
    expect((await p.getContact('en')).cta).toBe("Let's Build Something Meaningful.");
    expect((await p.getMedia('en')).length).toBe(15);
    const ui = await p.getUiMessages('fa');
    expect(ui).toHaveProperty('nav');
  });

  it('memoizes per locale', async () => {
    const p = createYamlProvider(VALID_FIXTURE);
    expect(await p.getUiMessages('en')).toBe(await p.getUiMessages('en'));
  });

  it('changing `order` in shared/projects.yaml changes getProjects()', async () => {
    await withFixture(async (root, edit) => {
      const before = await createYamlProvider(root).getProjects('en');
      expect(before.map((x) => x.id)).toEqual(['legal-office', 'idicorp']);
      await edit('shared/projects.yaml', (l) => [
        { ...l[0], order: 5 },
        { ...l[1], order: 2 },
      ]);
      const after = await createYamlProvider(root).getProjects('en');
      expect(after.map((x) => x.id)).toEqual(['idicorp', 'legal-office']);
    });
  });

  it('throws readable errors from the provider', async () => {
    await withFixture(async (root, edit) => {
      await edit('fa/projects.yaml', (o) => {
        delete o.idicorp;
        return o;
      });
      await expect(createYamlProvider(root).getProjects('fa')).rejects.toThrow(
        'missing id "idicorp"',
      );
    });
  });
});

describe('getContentProvider', () => {
  it('defaults to yaml', () => {
    expect(getContentProvider()).toBeDefined();
  });
  it('wordpress is not implemented yet', () => {
    vi.stubEnv('CONTENT_SOURCE', 'wordpress');
    expect(() => getContentProvider()).toThrow(/not implemented/);
  });
  it('rejects unknown sources', () => {
    vi.stubEnv('CONTENT_SOURCE', 'nope');
    expect(() => getContentProvider()).toThrow(/Unknown CONTENT_SOURCE/);
  });
});
