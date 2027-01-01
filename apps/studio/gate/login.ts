import type { IncomingMessage } from "node:http";
import { createRemoteJWKSet, jwtVerify } from "jose";

export class NotOwner extends Error {}

export interface Login {
  readonly issuer: string;
  readonly audience: string;
  readonly owner: string;
}

export function ownerCheck({ issuer, audience, owner }: Login) {
  const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
  return async (request: IncomingMessage): Promise<number> => {
    const given = request.headersDistinct["cf-access-jwt-assertion"] ?? [];
    if (given.length !== 1) throw new NotOwner(`${given.length} login headers`);
    const { payload } = await jwtVerify(given[0]!, keys, {
      algorithms: ["RS256"],
      issuer,
      audience,
      clockTolerance: 10,
      requiredClaims: ["exp", "iat", "email"],
    });
    if (String(payload.email).toLowerCase() !== owner.toLowerCase())
      throw new NotOwner("the login is someone else's");
    return payload.exp! * 1000;
  };
}
