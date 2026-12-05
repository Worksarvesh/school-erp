import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../common/errors.js';
import { PrismaService } from '../database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

export interface DirectoryEntry {
  udiseCode: string;
  name: string | null;
  state: string | null;
  district: string | null;
  block: string | null;
  pincode: number | null;
  category: string | null;
  management: string | null;
  classFrom: number | null;
  classTo: number | null;
  board: string | null;
  village: string | null;
  cluster: string | null;
}

export interface DirectoryState {
  stateCode: number;
  state: string | null;
}

export interface DirectorySearch {
  q?: string;
  stateCode?: number;
  district?: string;
  block?: string;
  limit: number;
  cursor?: string;
}

// A broad name ("school") matches lakhs of rows and takes 10+ s to rank; refuse it instead.
const SEARCH_TIMEOUT = '3s';

const TYPO_MIN_SIMILARITY = 0.4;
const TYPO_LIMIT = 20;

type RankedEntry = DirectoryEntry & { prefix: number; score: number };

/** The name_norm rule (lowercase letters and digits only), applied to text in JS. */
export function normalizeName(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Words split on spaces, each normalized; "J.D. patil" -> ["jd", "patil"]. */
export function queryWords(q: string): string[] {
  return q
    .split(/\s+/)
    .map(normalizeName)
    .filter((w) => w.length > 0);
}

const RANKED_CURSOR = /^([01])_(\d+(?:\.\d+)?(?:e-\d+)?)_([A-Za-z0-9]{1,32})$/;

function badCursor(): ApiException {
  return new ApiException(HttpStatus.BAD_REQUEST, 'validation_failed', 'Invalid cursor');
}

function plainCursor(cursor: string): string {
  if (RANKED_CURSOR.test(cursor)) {
    throw badCursor(); // a cursor from a name search, reused without q
  }
  return cursor;
}

/** Rows after the cursor in (prefix DESC, score DESC, udiseCode) order. */
function rankedAfter(cursor: string): Prisma.Sql {
  const m = RANKED_CURSOR.exec(cursor);
  if (!m) {
    throw badCursor();
  }
  return Prisma.sql`(-"prefix", -"score", "udiseCode") > (${-Number(m[1])}::int, -(${m[2]}::real), ${m[3]})`;
}

const COLUMNS = Prisma.sql`udise_code AS "udiseCode", name, state, district, block, pincode, category,
  management, class_from AS "classFrom", class_to AS "classTo", board, village, cluster`;

/**
 * Read-only national UDISE school directory (`school_directory`, global reference data, no
 * school_id). The app role may only SELECT it, so no school context is needed. Never writes.
 */
@Injectable()
export class SchoolDirectoryService {
  private states?: Promise<DirectoryState[]>;
  private readonly districts = new Map<number, Promise<string[]>>();
  private readonly blocks = new Map<string, Promise<string[]>>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Without q: keyset on udise_code. With q: best match first (name_norm starts with the query,
   * then trigram similarity, then udise_code), and the cursor carries all three.
   * The caller guarantees q or stateCode is set, and that q normalizes to 2+ characters.
   */
  async search(input: DirectorySearch) {
    const where: Prisma.Sql[] = [];
    const words = input.q === undefined ? [] : queryWords(input.q);
    for (const word of words) {
      // Words are letters and digits only, so LIKE has no wildcards to escape.
      where.push(Prisma.sql`name_norm LIKE ${`%${word}%`}`);
    }
    if (input.stateCode !== undefined) {
      where.push(Prisma.sql`state_code = ${input.stateCode}::smallint`);
    }
    if (input.district !== undefined) {
      where.push(Prisma.sql`district = ${input.district}`);
    }
    if (input.block !== undefined) {
      where.push(Prisma.sql`block = ${input.block}`);
    }
    if (words.length === 0) {
      if (input.cursor !== undefined) {
        where.push(Prisma.sql`udise_code > ${plainCursor(input.cursor)}`);
      }
      const rows = await this.withTimeout(
        (tx) =>
          tx.$queryRaw<DirectoryEntry[]>`
          SELECT ${COLUMNS} FROM school_directory
          WHERE ${Prisma.join(where, ' AND ')}
          ORDER BY udise_code
          LIMIT ${input.limit + 1}`,
      );
      const items = rows.slice(0, input.limit);
      return {
        items,
        nextCursor: rows.length > input.limit ? (items.at(-1)?.udiseCode ?? null) : null,
      };
    }

    // A match on every word also contains the whole query with spaces removed ("j d" -> "jd"),
    // so that needs no condition of its own: it only ranks.
    const whole = words.join('');
    const after = input.cursor === undefined ? Prisma.sql`true` : rankedAfter(input.cursor);
    const rows = await this.withTimeout(
      (tx) =>
        tx.$queryRaw<RankedEntry[]>`
        SELECT * FROM (
          SELECT ${COLUMNS}, (name_norm LIKE ${`${whole}%`})::int AS "prefix",
            extensions.similarity(name_norm, ${whole}) AS "score"
          FROM school_directory
          WHERE ${Prisma.join(where, ' AND ')}
        ) m
        WHERE ${after}
        ORDER BY "prefix" DESC, "score" DESC, "udiseCode"
        LIMIT ${input.limit + 1}`,
    );
    if (rows.length === 0 && input.cursor === undefined && input.district !== undefined) {
      return { items: await this.typoFallback(input, whole), nextCursor: null };
    }
    const page = rows.slice(0, input.limit);
    const last = page.at(-1);
    return {
      items: page.map(({ prefix: _p, score: _s, ...entry }) => entry),
      nextCursor:
        rows.length > input.limit && last ? `${last.prefix}_${last.score}_${last.udiseCode}` : null,
    };
  }

  /** Nothing contains the query: the district's schools closest to it ("gaytri" -> "GAYATRI"). */
  private typoFallback(input: DirectorySearch, whole: string) {
    const state =
      input.stateCode === undefined
        ? Prisma.sql`true`
        : Prisma.sql`state_code = ${input.stateCode}::smallint`;
    return this.withTimeout(
      (tx) =>
        tx.$queryRaw<DirectoryEntry[]>`
        SELECT ${COLUMNS} FROM school_directory
        WHERE ${state} AND district = ${input.district}
          AND extensions.word_similarity(${whole}, name_norm) >= ${TYPO_MIN_SIMILARITY}
        ORDER BY extensions.word_similarity(${whole}, name_norm) DESC, udise_code
        LIMIT ${TYPO_LIMIT}`,
    );
  }

  async findOne(udiseCode: string): Promise<DirectoryEntry> {
    const rows = await this.prisma.$queryRaw<DirectoryEntry[]>`
      SELECT ${COLUMNS} FROM school_directory WHERE udise_code = ${udiseCode}`;
    const row = rows[0];
    if (!row) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'not_found', 'School not found');
    }
    return row;
  }

  /** The directory never changes while the API runs, so the lists are cached in memory. */
  listStates(): Promise<DirectoryState[]> {
    this.states ??= this.cacheUnlessEmpty(
      this.prisma.$queryRaw<DirectoryState[]>`
        SELECT DISTINCT state_code::int AS "stateCode", state FROM school_directory
        WHERE state_code IS NOT NULL ORDER BY state, "stateCode"`,
      () => (this.states = undefined),
    );
    return this.states;
  }

  listDistricts(stateCode: number): Promise<string[]> {
    let cached = this.districts.get(stateCode);
    if (!cached) {
      cached = this.cacheUnlessEmpty(
        this.prisma.$queryRaw<{ district: string }[]>`
            SELECT DISTINCT district FROM school_directory
            WHERE state_code = ${stateCode}::smallint AND district IS NOT NULL ORDER BY district`.then(
          (rows) => rows.map((r) => r.district),
        ),
        () => this.districts.delete(stateCode),
      );
      this.districts.set(stateCode, cached);
    }
    return cached;
  }

  /** Blocks (roughly talukas) of one district. Some rows have no block: those are left out. */
  listBlocks(stateCode: number, district: string): Promise<string[]> {
    const key = JSON.stringify([stateCode, district]);
    let cached = this.blocks.get(key);
    if (!cached) {
      cached = this.cacheUnlessEmpty(
        this.prisma.$queryRaw<{ block: string }[]>`
            SELECT DISTINCT block FROM school_directory
            WHERE state_code = ${stateCode}::smallint AND district = ${district}
              AND block IS NOT NULL ORDER BY block`.then((rows) => rows.map((r) => r.block)),
        () => this.blocks.delete(key),
      );
      this.blocks.set(key, cached);
    }
    return cached;
  }

  /**
   * Drops the cache entry on failure or an empty answer: an empty table (data not loaded yet) or an
   * unknown state code must not be remembered, and unknown codes must not grow the cache.
   */
  private cacheUnlessEmpty<T>(query: Promise<T[]>, forget: () => void): Promise<T[]> {
    return query.then(
      (rows) => {
        if (rows.length === 0) {
          forget();
        }
        return rows;
      },
      (error: unknown) => {
        forget();
        throw error;
      },
    );
  }

  private async withTimeout<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Transaction-local, so it never leaks to the next user of the pooled connection.
        await tx.$executeRawUnsafe(`SET LOCAL statement_timeout = '${SEARCH_TIMEOUT}'`);
        return fn(tx);
      });
    } catch (error) {
      if (isStatementTimeout(error)) {
        throw new ApiException(
          HttpStatus.BAD_REQUEST,
          'query_too_broad',
          'Too many matches. Add a state or district, or type more of the name.',
        );
      }
      throw error;
    }
  }
}

/** Postgres 57014 (query_canceled), as the pg driver adapter reports it inside Prisma's P2010. */
function isStatementTimeout(error: unknown): boolean {
  const meta = (error as { meta?: { driverAdapterError?: { cause?: { code?: unknown } } } }).meta;
  return meta?.driverAdapterError?.cause?.code === '57014';
}
