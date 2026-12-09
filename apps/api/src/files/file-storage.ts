import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';

export interface StoredFile {
  bytes: Buffer;
  contentType: string;
}

/**
 * Private object storage for school files. Keys always start with the school id
 * (`<schoolId>/...`); callers read a key only from their own school's row.
 */
export abstract class FileStorage {
  abstract put(key: string, bytes: Buffer, contentType: string): Promise<void>;
  /** Null when the object does not exist. */
  abstract get(key: string): Promise<StoredFile | null>;
  abstract delete(key: string): Promise<void>;
}

const CONTENT_TYPE_OF: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

/** Development and tests: files under a local folder (gitignored). */
export class LocalFileStorage extends FileStorage {
  constructor(private readonly root: string) {
    super();
  }

  private path(key: string) {
    const path = resolve(this.root, key);
    if (!path.startsWith(resolve(this.root) + sep)) {
      throw new Error('file key outside the storage folder');
    }
    return path;
  }

  async put(key: string, bytes: Buffer) {
    const path = this.path(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }

  async get(key: string): Promise<StoredFile | null> {
    try {
      const bytes = await readFile(this.path(key));
      return {
        bytes,
        contentType: CONTENT_TYPE_OF[key.split('.').pop()!] ?? 'application/octet-stream',
      };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw e;
    }
  }

  async delete(key: string) {
    await rm(this.path(key), { force: true });
  }
}

/** Supabase Storage through its REST API (private bucket, service-role key; no SDK). */
export class SupabaseFileStorage extends FileStorage {
  constructor(
    private readonly url: string,
    private readonly serviceKey: string,
    private readonly bucket: string,
  ) {
    super();
  }

  private request(method: string, key: string, init: RequestInit = {}) {
    const path = key.split('/').map(encodeURIComponent).join('/');
    return fetch(`${this.url.replace(/\/$/, '')}/storage/v1/object/${this.bucket}/${path}`, {
      ...init,
      method,
      headers: {
        Authorization: `Bearer ${this.serviceKey}`,
        apikey: this.serviceKey,
        ...(init.headers as Record<string, string>),
      },
      signal: AbortSignal.timeout(15_000),
    });
  }

  async put(key: string, bytes: Buffer, contentType: string) {
    const res = await this.request('POST', key, {
      body: new Uint8Array(bytes),
      headers: { 'Content-Type': contentType, 'x-upsert': 'true' },
    });
    if (!res.ok) throw new Error(`storage upload failed: ${res.status}`);
  }

  async get(key: string): Promise<StoredFile | null> {
    const res = await this.request('GET', key);
    // Supabase answers a missing object with 400 or 404 depending on the version.
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error(`storage download failed: ${res.status}`);
    return {
      bytes: Buffer.from(await res.arrayBuffer()),
      contentType: res.headers.get('content-type') ?? 'application/octet-stream',
    };
  }

  async delete(key: string) {
    const res = await this.request('DELETE', key);
    if (!res.ok && res.status !== 404 && res.status !== 400) {
      throw new Error(`storage delete failed: ${res.status}`);
    }
  }
}

/** Supabase Storage when SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET are set. */
export function fileStorageFromEnv(env: NodeJS.ProcessEnv = process.env): FileStorage {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET } = env;
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && SUPABASE_STORAGE_BUCKET) {
    return new SupabaseFileStorage(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_STORAGE_BUCKET,
    );
  }
  return new LocalFileStorage(join(process.cwd(), 'storage'));
}
