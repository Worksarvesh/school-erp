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
}

export interface DirectoryState {
  stateCode: number;
  state: string | null;
}

export interface DirectorySearch {
  q?: string;
  stateCode?: number;
  district?: string;
  limit: number;
  cursor?: string;
}

// A broad name ("school") matches lakhs of rows and takes 10+ s to sort; refuse it instead.
const SEARCH_TIMEOUT = '3s';

const COLUMNS = Prisma.sql`udise_code AS "udiseCode", name, state, district, block, pincode, category,
  management, class_from AS "classFrom", class_to AS "classTo", board`;

/**
 * Read-only national UDISE school directory (`school_directory`, global reference data, no
 * school_id). The app role may only SELECT it, so no school context is needed. Never writes.
 */
@Injectable()
export class SchoolDirectoryService {
  private states?: Promise<DirectoryState[]>;
  private readonly districts = new Map<number, Promise<string[]>>();

  constructor(private readonly prisma: PrismaService) {}

  /** Keyset pagination on udise_code. The caller guarantees q or stateCode is set. */
  async search(input: DirectorySearch) {
    const where: Prisma.Sql[] = [];
    if (input.q !== undefined) {
      // ILIKE treats % and _ as wildcards (and \ as their escape): match the text literally.
      const literal = input.q.replace(/[\\%_]/g, (c) => `\\${c}`);
      where.push(Prisma.sql`name ILIKE ${`%${literal}%`}`);
    }
    if (input.stateCode !== undefined) {
      where.push(Prisma.sql`state_code = ${input.stateCode}::smallint`);
    }
    if (input.district !== undefined) {
      where.push(Prisma.sql`district = ${input.district}`);
    }
    if (input.cursor !== undefined) {
      where.push(Prisma.sql`udise_code > ${input.cursor}`);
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
