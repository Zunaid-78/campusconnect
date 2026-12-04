import { Actor, Booking } from "@/domain/types";
import { assertRole, isOwnerOrAdmin } from "@/domain/permissions";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/domain/errors";
import { BookingRepository, EventRepository, VenueRepository } from "@/repositories/interfaces";
import { ApprovalStrategyResolver } from "@/patterns/approval/strategies";
import { Notifier } from "./notificationService";

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly venues: VenueRepository,
    private readonly resolver: ApprovalStrategyResolver,
    private readonly notifier: Notifier,
  ) {}

  async request(actor: Actor, input: { eventId: string; venueId: string }): Promise<Booking> {
    assertRole(actor, "ORGANIZER", "ADMIN");
    const event = await this.events.findById(input.eventId);
    if (!event) throw new NotFoundError("Event not found");
    if (!isOwnerOrAdmin(actor, event.organizerId)) throw new ForbiddenError("You can only book venues for your own events");
    if (event.status === "CANCELLED") throw new ConflictError("Cannot book a venue for a cancelled event");
    const venue = await this.venues.findById(input.venueId);
    if (!venue) throw new NotFoundError("Venue not found");

    const overlapping = await this.bookings.findApprovedOverlapping(venue.id, event.startsAt, event.endsAt, event.id);
    const strategy = this.resolver.resolve({
      venue, expectedAttendees: event.capacity, hasConflict: overlapping.length > 0, requesterRole: actor.role,
    });
    const decision = strategy.decide({
      venue, expectedAttendees: event.capacity, hasConflict: overlapping.length > 0, requesterRole: actor.role,
    });

    const booking = await this.bookings.create({
      eventId: event.id, venueId: venue.id, requestedById: actor.id,
      startsAt: event.startsAt, endsAt: event.endsAt, status: decision.status, reason: decision.reason,
    });
    if (decision.status === "APPROVED") await this.events.update(event.id, { venueId: venue.id });
    await this.notifier.notify(actor.id, `Booking ${decision.status.toLowerCase()}`, `${venue.name} for "${event.title}": ${decision.reason}`);
    return booking;
  }

  async decide(actor: Actor, bookingId: string, verdict: "APPROVED" | "REJECTED", reason?: string): Promise<Booking> {
    assertRole(actor, "ADMIN");
    if (verdict !== "APPROVED" && verdict !== "REJECTED") throw new ValidationError("Verdict must be APPROVED or REJECTED");
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError("Booking not found");
    if (booking.status !== "PENDING") throw new ConflictError("Only pending bookings can be decided");

    if (verdict === "APPROVED") {
      const overlapping = await this.bookings.findApprovedOverlapping(booking.venueId, booking.startsAt, booking.endsAt, booking.eventId);
      if (overlapping.length > 0) throw new ConflictError("Venue was booked by another event in the meantime");
    }
    const finalReason = reason?.trim() || (verdict === "APPROVED" ? "Approved by admin" : "Rejected by admin");
    const updated = await this.bookings.update(bookingId, { status: verdict, reason: finalReason });
    if (verdict === "APPROVED") await this.events.update(booking.eventId, { venueId: booking.venueId });
    await this.notifier.notify(booking.requestedById, `Booking ${verdict.toLowerCase()}`, finalReason, ["IN_APP", "EMAIL"]);
    return updated;
  }

  list(actor: Actor): Promise<Booking[]> {
    assertRole(actor, "ORGANIZER", "ADMIN");
    return actor.role === "ADMIN" ? this.bookings.list() : this.bookings.list({ requestedById: actor.id });
  }
}
