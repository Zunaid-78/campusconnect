import { Actor, Role } from "./types";
import { ForbiddenError } from "./errors";

export function assertRole(actor: Actor, ...allowed: Role[]): void {
  if (!allowed.includes(actor.role)) throw new ForbiddenError(`Requires role: ${allowed.join(" or ")}`);
}

export function isOwnerOrAdmin(actor: Actor, ownerId: string): boolean {
  return actor.role === "ADMIN" || actor.id === ownerId;
}
