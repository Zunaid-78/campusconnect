import { Actor, Event } from "@/domain/types";
import { assertRole, isOwnerOrAdmin } from "@/domain/permissions";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/domain/errors";
import { EventRepository, RegistrationRepository } from "@/repositories/interfaces";
import { Notifier } from "./notificationService";

export interface EventFields { title: string; description: string; startsAt: Date; endsAt: Date; capacity: number }

function validate(f: EventFields, now: Date) {
  if (!f.title?.trim()) throw new ValidationError("Title is required");
  if (!f.description?.trim()) throw new ValidationError("Description is required");
  if (!(f.startsAt instanceof Date) || isNaN(+f.startsAt) || !(f.endsAt instanceof Date) || isNaN(+f.endsAt))
    throw new ValidationError("Valid start and end times are required");
  if (f.endsAt <= f.startsAt) throw new ValidationError("End time must be after start time");
  if (f.startsAt <= now) throw new ValidationError("Event must start in the future");
  if (!Number.isInteger(f.capacity) || f.capacity <= 0) throw new ValidationError("Capacity must be a positive integer");
}

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly registrations: RegistrationRepository,
    private readonly notifier: Notifier,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async create(actor: Actor, input: EventFields): Promise<Event> {
    assertRole(actor, "ORGANIZER", "ADMIN");
    validate(input, this.now());
    return this.events.create({ ...input, title: input.title.trim(), description: input.description.trim(), organizerId: actor.id });
  }

  async update(actor: Actor, id: string, input: EventFields): Promise<Event> {
    const event = await this.mustFind(id);
    if (!isOwnerOrAdmin(actor, event.organizerId)) throw new ForbiddenError("Only the organizer or an admin can edit this event");
    if (event.status === "CANCELLED") throw new ConflictError("Cancelled events cannot be edited");
    validate(input, this.now());
    await this.assertCapacityNotBelowRegistrations(id, input.capacity);
    return this.events.update(id, input);
  }

  async publish(actor: Actor, id: string): Promise<Event> {
    const event = await this.mustFind(id);
    if (!isOwnerOrAdmin(actor, event.organizerId)) throw new ForbiddenError("Only the organizer or an admin can publish this event");
    if (event.status !== "DRAFT") throw new ConflictError("Only draft events can be published");
    return this.events.update(id, { status: "PUBLISHED" });
  }

  async cancel(actor: Actor, id: string): Promise<Event> {
    const event = await this.mustFind(id);
    if (!isOwnerOrAdmin(actor, event.organizerId)) throw new ForbiddenError("Only the organizer or an admin can cancel this event");
    if (event.status === "CANCELLED") throw new ConflictError("Event is already cancelled");
    const updated = await this.events.update(id, { status: "CANCELLED" });
    const regs = (await this.registrations.listByEvent(id)).filter((r) => r.status === "REGISTERED");
    await Promise.all(regs.map((r) =>
      this.notifier.notify(r.userId, "Event cancelled", `"${event.title}" has been cancelled.`, ["IN_APP", "EMAIL"])));
    return updated;
  }

  /** Students see published events; organizers see their own; admins see everything. */
  listFor(actor: Actor, scope: "published" | "mine" | "all"): Promise<Event[]> {
    if (scope === "all") { assertRole(actor, "ADMIN"); return this.events.list(); }
    if (scope === "mine") { assertRole(actor, "ORGANIZER", "ADMIN"); return this.events.list({ organizerId: actor.id }); }
    return this.events.list({ status: "PUBLISHED" });
  }

  private async mustFind(id: string): Promise<Event> {
    const e = await this.events.findById(id);
    if (!e) throw new NotFoundError("Event not found");
    return e;
  }

  private async assertCapacityNotBelowRegistrations(eventId: string, capacity: number): Promise<void> {
    const registered = await this.registrations.countActive(eventId);
    if (capacity < registered)
      throw new ConflictError("Capacity cannot be lower than current registrations ("+ registered+")");
  }
}
