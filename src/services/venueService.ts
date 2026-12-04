import { Actor, Venue, VenueType } from "@/domain/types";
import { assertRole } from "@/domain/permissions";
import { ConflictError, ValidationError } from "@/domain/errors";
import { VenueRepository } from "@/repositories/interfaces";

const TYPES: VenueType[] = ["CLASSROOM", "AUDITORIUM", "SEMINAR_ROOM"];

export class VenueService {
  constructor(private readonly venues: VenueRepository) {}

  list(): Promise<Venue[]> { return this.venues.list(); }

  async create(actor: Actor, input: { name: string; type: VenueType; capacity: number; location: string }): Promise<Venue> {
    assertRole(actor, "ADMIN");
    if (!input.name?.trim()) throw new ValidationError("Venue name is required");
    if (!TYPES.includes(input.type)) throw new ValidationError("Invalid venue type");
    if (!Number.isInteger(input.capacity) || input.capacity <= 0) throw new ValidationError("Capacity must be a positive integer");
    if (!input.location?.trim()) throw new ValidationError("Location is required");
    const existing = (await this.venues.list()).find((v) => v.name.toLowerCase() === input.name.trim().toLowerCase());
    if (existing) throw new ConflictError("A venue with this name already exists");
    return this.venues.create({ ...input, name: input.name.trim(), location: input.location.trim() });
  }
}
