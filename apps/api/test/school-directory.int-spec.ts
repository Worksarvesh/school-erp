/**
 * GET /v1/school-directory: read-only national UDISE directory (global reference table, no
 * school_id). Fixture rows use state code 99 so they never mix with real data.
 */
import type { NestExpressApplication } from '@nestjs/platform-express';
import pg from 'pg';
import request from 'supertest';
import type { PrismaClient } from '../src/generated/prisma/client.js';
import { DIRECTORY_SEARCH_LIMIT_PER_MINUTE } from '../src/school-directory/school-directory.controller.js';
import { bearer, createTestApp } from './support/test-app.js';
import { appPrisma, testDbUrl, truncateTenantData } from './support/test-db.js';

const USER = '0192f0a9-0000-7000-8000-000000000001';
const BASE = '/v1/school-directory';
// TEST0000001 is the isolation suite's fixture row; it stays. The others are removed afterwards.
const EXTRA = [
  'TEST0000002',
  'TEST0000003',
  'TEST0000004',
  'TEST0000005',
  'TEST0000006',
  'TEST0000007',
  'TEST0000008',
];

let owner: pg.Client;
let prisma: PrismaClient;
let app: NestExpressApplication;
let token: string;
const get = (path: string) => request(app.getHttpServer()).get(path).set('Authorization', token);

const fixture = {
  udiseCode: 'TEST0000001',
  name: 'Directory School',
  state: 'Test State',
  district: 'North',
  block: 'Block A',
  pincode: 560001,
  category: 'Primary with Upper Primary',
  management: 'Department of Education',
  classFrom: 1,
  classTo: 8,
  board: 'State Board',
  village: 'Wardhaman Nagar',
  cluster: 'Cluster 7',
};

beforeAll(async () => {
  owner = new pg.Client({ connectionString: testDbUrl('MIGRATION_DATABASE_URL') });
  await owner.connect();
  await truncateTenantData(owner);
  await owner.query(`
    INSERT INTO users (id, full_name, updated_at) VALUES ('${USER}', 'Directory User', now());
    INSERT INTO school_directory (udise_code, name, state_code, state, district, block, pincode,
        category, management, class_from, class_to, board, village, cluster) VALUES
      ('TEST0000001', 'Directory School', 99, 'Test State', 'North', 'Block A', 560001,
       'Primary with Upper Primary', 'Department of Education', 1, 8, 'State Board',
       'Wardhaman Nagar', 'Cluster 7')
    ON CONFLICT (udise_code) DO UPDATE SET name = EXCLUDED.name, state_code = EXCLUDED.state_code,
      state = EXCLUDED.state, district = EXCLUDED.district, block = EXCLUDED.block,
      pincode = EXCLUDED.pincode, category = EXCLUDED.category, management = EXCLUDED.management,
      class_from = EXCLUDED.class_from, class_to = EXCLUDED.class_to, board = EXCLUDED.board,
      village = EXCLUDED.village, cluster = EXCLUDED.cluster;
    INSERT INTO school_directory (udise_code, name, state_code, state, district, block) VALUES
      ('TEST0000002', 'GOVT DIRECTORY SCHOOL NORTH', 99, 'Test State', 'North', NULL),
      ('TEST0000003', 'Directory School South', 99, 'Test State', 'South', 'Block B'),
      ('TEST0000004', 'Model 100% Vidyalaya', 99, 'Test State', 'South', 'Block B'),
      ('TEST0000005', 'Model 1000 Vidyalaya', 99, 'Test State', 'South', 'Block C'),
      ('TEST0000006', 'J.D. PATIL SCHOOL', 99, 'Test State', 'East', NULL),
      ('TEST0000007', 'GAYATRI CONVENT', 99, 'Test State', 'East', NULL),
      ('TEST0000008', 'PATIL VIDYALAYA', 99, 'Test State', 'East', NULL)
    ON CONFLICT (udise_code) DO UPDATE SET name = EXCLUDED.name, district = EXCLUDED.district,
      block = EXCLUDED.block;
  `);
  prisma = appPrisma(4);
  app = await createTestApp(prisma);
  token = await bearer(app, USER);
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
  await owner.query(`DELETE FROM school_directory WHERE udise_code = ANY($1)`, [EXTRA]);
  await truncateTenantData(owner);
  await owner.end();
});

describe('GET /v1/school-directory', () => {
  it('needs a signed-in user on every route', async () => {
    for (const path of [
      `${BASE}?q=directory`,
      `${BASE}/states`,
      `${BASE}/states/99/districts`,
      `${BASE}/states/99/districts/North/blocks`,
      `${BASE}/TEST0000001`,
    ]) {
      await request(app.getHttpServer()).get(path).expect(401);
    }
  });

  it('finds schools by case-insensitive part of the name, with the public fields', async () => {
    const res = await get(`${BASE}?q=dIrEcToRy%20sch&stateCode=99`).expect(200);
    // Names starting with the query first, the closer one before the longer one; then the rest.
    expect(res.body.items.map((s: { udiseCode: string }) => s.udiseCode)).toEqual([
      'TEST0000001',
      'TEST0000003',
      'TEST0000002',
    ]);
    expect(res.body.items[0]).toEqual(fixture);
    expect(res.body.nextCursor).toBeNull();
  });

  it('filters by state code and exact district', async () => {
    const res = await get(`${BASE}?stateCode=99&district=South`).expect(200);
    expect(res.body.items.map((s: { udiseCode: string }) => s.udiseCode)).toEqual([
      'TEST0000003',
      'TEST0000004',
      'TEST0000005',
    ]);
    const none = await get(`${BASE}?stateCode=99&district=south`).expect(200);
    expect(none.body.items).toEqual([]);
  });

  it('filters by exact block too, alone or with a name', async () => {
    const codes = (res: request.Response) =>
      res.body.items.map((s: { udiseCode: string }) => s.udiseCode);
    const byBlock = await get(`${BASE}?stateCode=99&district=South&block=Block%20B`).expect(200);
    expect(codes(byBlock)).toEqual(['TEST0000003', 'TEST0000004']);
    const withName = await get(`${BASE}?q=model&stateCode=99&block=Block%20C`).expect(200);
    expect(codes(withName)).toEqual(['TEST0000005']);
    const wrongCase = await get(`${BASE}?stateCode=99&block=block%20b`).expect(200);
    expect(wrongCase.body.items).toEqual([]);
    await get(`${BASE}?block=Block%20B`).expect(400); // a block alone is not enough
    await get(`${BASE}?stateCode=99&block=`).expect(400);
  });

  it('ignores case, punctuation, spacing inside a word, and word order', async () => {
    const east = (q: string) =>
      get(`${BASE}?q=${encodeURIComponent(q)}&stateCode=99&district=East`).expect(200);
    for (const q of ['jd', 'j.d', 'J.D.', 'j d patil', 'patil jd', 'JD']) {
      const res = await east(q);
      expect(res.body.items.map((s: { udiseCode: string }) => s.udiseCode)).toContain(
        'TEST0000006',
      );
    }
    // A name starting with the query ranks first.
    const patil = await east('patil');
    expect(patil.body.items.map((s: { udiseCode: string }) => s.udiseCode)).toEqual([
      'TEST0000008',
      'TEST0000006',
    ]);
  });

  it('treats % and _ as punctuation, never as wildcards', async () => {
    const pct = await get(`${BASE}?q=${encodeURIComponent('100%')}`).expect(200);
    expect(pct.body.items.map((s: { udiseCode: string }) => s.udiseCode)).toEqual([
      'TEST0000004',
      'TEST0000005',
    ]);
    await get(`${BASE}?q=${encodeURIComponent('%%%')}`).expect(400); // nothing left to search
    await get(`${BASE}?q=___&stateCode=99`).expect(400);
  });

  it('falls back to the closest names in the district when nothing contains the query', async () => {
    const res = await get(`${BASE}?q=gaytri&stateCode=99&district=East`).expect(200);
    expect(res.body.items.map((s: { udiseCode: string }) => s.udiseCode)).toEqual(['TEST0000007']);
    expect(res.body.nextCursor).toBeNull();
    // Only inside a district.
    const national = await get(`${BASE}?q=gaytri&stateCode=99`).expect(200);
    expect(national.body.items).toEqual([]);
  });

  it('needs 2 letters or digits inside a district, 3 otherwise', async () => {
    await get(`${BASE}?q=j&stateCode=99&district=East`).expect(400);
    await get(`${BASE}?q=${encodeURIComponent('j.')}&stateCode=99&district=East`).expect(400);
    await get(`${BASE}?q=jd&stateCode=99&district=East`).expect(200);
    await get(`${BASE}?q=jd&stateCode=99`).expect(400);
    await get(`${BASE}?q=jdp&stateCode=99`).expect(200);
  });

  it('pages with a keyset cursor on udise_code until nextCursor is null', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const res: request.Response = await get(
        `${BASE}?stateCode=99&limit=2${cursor ? `&cursor=${cursor}` : ''}`,
      ).expect(200);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
      seen.push(...res.body.items.map((s: { udiseCode: string }) => s.udiseCode));
      cursor = res.body.nextCursor;
    } while (cursor);
    expect(seen).toEqual(['TEST0000001', ...EXTRA]);
  });

  it('pages a name search in ranked order with its own cursor', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const res: request.Response = await get(
        `${BASE}?q=directory&stateCode=99&limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
      ).expect(200);
      seen.push(...res.body.items.map((s: { udiseCode: string }) => s.udiseCode));
      cursor = res.body.nextCursor;
    } while (cursor);
    const all = await get(`${BASE}?q=directory&stateCode=99`).expect(200);
    expect(seen).toEqual(all.body.items.map((s: { udiseCode: string }) => s.udiseCode));
    expect(seen).toHaveLength(3);
    // A ranked cursor is refused on a browse, and a plain one on a name search.
    await get(`${BASE}?stateCode=99&cursor=1_0.5_TEST0000001`).expect(400);
    await get(`${BASE}?q=directory&stateCode=99&cursor=TEST0000001`).expect(400);
  });

  it('refuses an unfiltered search and invalid input', async () => {
    await get(BASE).expect(400);
    await get(`${BASE}?district=North`).expect(400); // district alone is not enough
    await get(`${BASE}?q=di`).expect(400); // under 3 characters
    await get(`${BASE}?q=${encodeURIComponent('   di  ')}`).expect(400); // trimmed first
    await get(`${BASE}?stateCode=99&limit=51`).expect(400);
    await get(`${BASE}?stateCode=99&limit=0`).expect(400);
    await get(`${BASE}?stateCode=abc`).expect(400);
    await get(`${BASE}?stateCode=99&cursor=${encodeURIComponent("x' OR 1=1")}`).expect(400);
    await get(`${BASE}?stateCode=99&schoolId=x`).expect(400); // unknown parameter
  });
});

describe('GET /v1/school-directory/:udiseCode', () => {
  it('returns one school, or 404', async () => {
    const res = await get(`${BASE}/TEST0000001`).expect(200);
    expect(res.body).toEqual(fixture);
    const missing = await get(`${BASE}/NOPE0000000`).expect(404);
    expect(missing.body.error.code).toBe('not_found');
  });
});

describe('GET /v1/school-directory/states and districts', () => {
  it('lists distinct states and the districts of one state', async () => {
    const states = await get(`${BASE}/states`).expect(200);
    expect(states.body.items).toContainEqual({ stateCode: 99, state: 'Test State' });
    expect(states.body.items.filter((s: { stateCode: number }) => s.stateCode === 99)).toHaveLength(
      1,
    );
    const districts = await get(`${BASE}/states/99/districts`).expect(200);
    expect(districts.body.items).toEqual(['East', 'North', 'South']);
    const unknown = await get(`${BASE}/states/98/districts`).expect(200);
    expect(unknown.body.items).toEqual([]);
    await get(`${BASE}/states/abc/districts`).expect(400);
  });

  it('lists the distinct non-empty blocks of one district', async () => {
    const north = await get(`${BASE}/states/99/districts/North/blocks`).expect(200);
    expect(north.body.items).toEqual(['Block A']); // TEST0000002 has no block
    const south = await get(`${BASE}/states/99/districts/South/blocks`).expect(200);
    expect(south.body.items).toEqual(['Block B', 'Block C']);
    const unknown = await get(`${BASE}/states/99/districts/Nowhere/blocks`).expect(200);
    expect(unknown.body.items).toEqual([]);
    await get(`${BASE}/states/abc/districts/North/blocks`).expect(400);
  });
});

describe('database', () => {
  it('the name search can use the trigram index on name_norm (not only a seq scan)', async () => {
    // A tiny test table always favours a seq scan, so turn plain scans off: what is left is a
    // bitmap scan, and only school_directory_name_norm_idx can serve LIKE '%...%'.
    const plan = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL enable_seqscan = off');
      await tx.$executeRawUnsafe('SET LOCAL enable_indexscan = off');
      return tx.$queryRawUnsafe<{ 'QUERY PLAN': string }[]>(
        `EXPLAIN SELECT udise_code FROM school_directory WHERE name_norm LIKE $1
         ORDER BY udise_code LIMIT 21`,
        '%directory%',
      );
    });
    expect(plan.map((r) => r['QUERY PLAN']).join('\n')).toMatch(
      /Bitmap Index Scan on school_directory_name_norm_idx/,
    );
  });

  it('the app role cannot write the directory', async () => {
    await expect(
      prisma.$executeRawUnsafe(
        `UPDATE school_directory SET name = 'x' WHERE udise_code = 'TEST0000001'`,
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('rate limit', () => {
  it(`allows ${DIRECTORY_SEARCH_LIMIT_PER_MINUTE} searches a minute per IP, then 429`, async () => {
    let limited: request.Response | undefined;
    for (let i = 0; i <= DIRECTORY_SEARCH_LIMIT_PER_MINUTE && !limited; i++) {
      const res = await get(`${BASE}?stateCode=99&limit=1`);
      if (res.status === 429) {
        limited = res;
      } else {
        expect(res.status).toBe(200);
      }
    }
    expect(limited?.body.error.code).toBe('too_many_requests');
    // Only the search is limited.
    await get(`${BASE}/TEST0000001`).expect(200);
  });
});
