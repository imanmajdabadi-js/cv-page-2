import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parse, stringify } from 'yaml';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = any;

export const VALID_FIXTURE = path.join(process.cwd(), 'src/content/__fixtures__/valid');

/** Copies the valid fixture to a temp dir, lets the test mutate files, and cleans up after. */
export async function withFixture<T>(
  run: (
    root: string,
    edit: (file: string, fn: (data: Data) => Data) => Promise<void>,
  ) => Promise<T>,
): Promise<T> {
  const root = await mkdtemp(path.join(tmpdir(), 'content-'));
  try {
    await cp(VALID_FIXTURE, root, { recursive: true });
    const edit = async (file: string, fn: (data: Data) => Data) => {
      const p = path.join(root, file);
      const next = fn(parse(await readFile(p, 'utf8')));
      await writeFile(p, stringify(next));
    };
    return await run(root, edit);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
