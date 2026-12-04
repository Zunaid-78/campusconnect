import { Actor, Registration } from "@/domain/types";
import { assertRole, isOwnerOrAdmin } from "@/domain/permissions";
import { ConflictError, ForbiddenError, NotFoundError } from "@/domain/errors";
import { EventRepository, RegistrationRepository } from "@/repositories/interfaces";
import { Notifier } from "./notificationService";

export class RegistrationService {
  constructor(
    private readonly regs: RegistrationRepository,
    private readonly events: EventRepository,
    private readonly notifier: Notifier,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async register(actor: Actor, eventId: string): Promise<Registration> {
    assertRole(actor, "STUDENT");
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    if (event.status !== "PUBLISHED") throw new ConflictError("Event is not open for registration");
    if (event.startsAt <= this.now()) throw new ConflictError("Event has already started");

    const existing = await this.regs.find(eventId, actor.id);
    if (existing?.status === "REGISTERED") throw new ConflictError("You are already registered");
    if ((await this.regs.countActive(eventId)) >= event.capacity) throw new ConflictError("Event is full");

    const reg = existing
      ? await this.regs.update(existing.id, { status: "REGISTERED", attended: false })
      : await this.regs.create({ eventId, userId: actor.id });
    await this.notifier.notify(actor.id, "Registration confirmed", `You are registered for "${event.title}".`, ["IN_APP", "EMAIL"]);
    return reg;
  }

  async cancel(actor: Actor, eventId: string): Promise<Registration> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    const reg = await this.regs.find(eventId, actor.id);
    if (!reg || reg.status !== "REGISTERED") throw new NotFoundError("You are not registered for this event");
    if (event.startsAt <= this.now()) throw new ConflictError("Cannot cancel after the event has started");
    return this.regs.update(reg.id, { status: "CANCELLED" });
  }

  async markAttendance(actor: Actor, eventId: string, userId: string): Promise<Registration> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    if (!isOwnerOrAdmin(actor, event.organizerId) || actor.role === "STUDENT")
      throw new ForbiddenError("Only the organizer or an admin can mark attendance");
    if (event.startsAt > this.now()) throw new ConflictError("Attendance can only be marked once the event has started");
    const reg = await this.regs.find(eventId, userId);
    if (!reg || reg.status !== "REGISTERED") throw new NotFoundError("Student has no active registration");
    return this.regs.update(reg.id, { attended: true });
  }

  async listForEvent(actor: Actor, eventId: string): Promise<Registration[]> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    if (!isOwnerOrAdmin(actor, event.organizerId) || actor.role === "STUDENT")
      throw new ForbiddenError("Only the organizer or an admin can view registrations");
    return this.regs.listByEvent(eventId);
  }

  listMine(actor: Actor): Promise<Registration[]> { return this.regs.listByUser(actor.id); }
}
