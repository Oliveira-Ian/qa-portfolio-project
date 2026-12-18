import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PhotoContentType } from '@oliveira/schemas';
import { requireCompanyId } from '../shared/request-context.js';
import { env } from './env.js';

/**
 * Where uploaded files live: a folder on this machine, behind three functions so
 * an object storage can replace it without the modules noticing. A key is
 * `<companyId>/<uuid>.<ext>`, made here and kept on the row that owns the file —
 * never taken from a request. Who may read a file is decided by finding that row
 * first, under the company's row-level security.
 */
const ROOT =
  env.STORAGE_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../../storage');

const EXTENSION: Record<PhotoContentType, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' };

function pathOf(key: string): string {
  if (!/^[\w-]+\/[\w-]+\.(jpg|png)$/.test(key)) {
    throw new Error('Invalid storage key');
  }

  return path.join(ROOT, key);
}

export const storage = {
  /** Writes the file under a new key of the active company. */
  async put(bytes: Buffer, contentType: PhotoContentType): Promise<string> {
    const key = `${requireCompanyId()}/${randomUUID()}.${EXTENSION[contentType]}`;
    const file = pathOf(key);

    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);

    return key;
  },

  /** The file's bytes, or `null` when it is gone. */
  async get(key: string): Promise<Buffer | null> {
    try {
      return await readFile(pathOf(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  },

  async remove(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => rm(pathOf(key), { force: true })));
  },
};

/**
 * Stores a file and runs `work` with its key; the file goes away if `work`
 * fails, so a refused upload leaves nothing behind.
 */
export async function withStoredFile<T>(
  bytes: Buffer,
  contentType: PhotoContentType,
  work: (key: string) => Promise<T>,
): Promise<T> {
  const key = await storage.put(bytes, contentType);

  try {
    return await work(key);
  } catch (error) {
    await storage.remove([key]);
    throw error;
  }
}
