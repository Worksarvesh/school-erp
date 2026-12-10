import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  type FileStorage,
  LocalFileStorage,
  SupabaseFileStorage,
  fileStorageFromEnv,
} from './file-storage.js';

describe('file storage', () => {
  it('local: put, get with the type from the extension, delete; refuses keys outside its folder', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'files-'));
    const s: FileStorage = new LocalFileStorage(dir);
    await s.put('school/logo/a.png', Buffer.from('x'), 'image/png');
    expect(await s.get('school/logo/a.png')).toEqual({
      bytes: Buffer.from('x'),
      contentType: 'image/png',
    });
    await s.delete('school/logo/a.png');
    expect(await s.get('school/logo/a.png')).toBeNull();
    await expect(s.get('../outside.png')).rejects.toThrow(/outside/);
    await rm(dir, { recursive: true, force: true });
  });

  it('uses Supabase only when URL, service key and bucket are all set', () => {
    const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' };
    expect(fileStorageFromEnv(env)).toBeInstanceOf(LocalFileStorage);
    expect(fileStorageFromEnv({ ...env, SUPABASE_STORAGE_BUCKET: 'b' })).toBeInstanceOf(
      SupabaseFileStorage,
    );
  });

  it('supabase: sends the service key and upsert to the object path', async () => {
    const calls: [string, RequestInit][] = [];
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      return new Response(null, { status: 200 });
    });
    const real = globalThis.fetch;
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    try {
      await new SupabaseFileStorage('https://x.supabase.co/', 'key', 'logos').put(
        's1/logo/a.png',
        Buffer.from('x'),
        'image/png',
      );
    } finally {
      globalThis.fetch = real;
    }
    expect(calls[0]![0]).toBe('https://x.supabase.co/storage/v1/object/logos/s1/logo/a.png');
    expect(calls[0]![1].headers).toMatchObject({
      Authorization: 'Bearer key',
      apikey: 'key',
      'Content-Type': 'image/png',
      'x-upsert': 'true',
    });
  });
});
