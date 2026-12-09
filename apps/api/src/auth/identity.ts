import type { Request } from 'express';

/** Who is calling. The access token carries only these two ids; memberships are checked live. */
export interface Identity {
  userId: string;
  sessionId: string;
}

/** A caller on a live session, as checked for this request (never cached across requests). */
export interface SignedInIdentity extends Identity {
  /** Still on a temporary password: TemporaryPasswordGuard blocks all but a few routes. */
  mustChangePassword: boolean;
}

/** Works out who is calling from the request. */
export abstract class IdentityResolver {
  abstract resolve(request: Request): Promise<SignedInIdentity | null>;
}
