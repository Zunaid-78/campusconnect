import { describe, it, expect, beforeEach } from "vitest";
import { BookingService } from "@/services/bookingService";
import { ApprovalStrategyResolver } from "@/patterns/approval/strategies";
import { admin, makeBooking, makeEvent, makeVenue, mockBookingRepo, mockEventRepo, mockNotifier, mockVenueRepo, organizer, otherOrganizer, student } from "./helpers";

describe("BookingService", () => {
  let bookings: ReturnType<typeof mockBookingRepo>, events: ReturnType<typeof mockEventRepo>, venues: ReturnType<typeof mockVenueRepo>, notifier: ReturnType<typeof mockNotifier>, svc: BookingService;
  beforeEach(() => {
    bookings = mockBookingRepo(); events = mockEventRepo(); venues = mockVenueRepo(); notifier = mockNotifier();
    svc = new BookingService(bookings as any, events as any, venues as any, new ApprovalStrategyResolver(), notifier);
    events.findById.mockResolvedValue(makeEvent());
    venues.findById.mockResolvedValue(makeVenue());
    bookings.findApprovedOverlapping.mockResolvedValue([]);
    bookings.create.mockImplementation(async (d) => makeBooking(d));
  });

  describe("request", () => {
    it("auto-approves a classroom and assigns the venue to the event", async () => {
      const b = await svc.request(organizer, { eventId: "e1", venueId: "v1" });
      expect(b.status).toBe("APPROVED");
      expect(events.update).toHaveBeenCalledWith("e1", { venueId: "v1" });
      expect(notifier.notify).toHaveBeenCalled();
    });
    it("leaves auditorium requests pending for admin review", async () => {
      venues.findById.mockResolvedValue(makeVenue({ type: "AUDITORIUM", capacity: 500 }));
      const b = await svc.request(organizer, { eventId: "e1", venueId: "v1" });
      expect(b.status).toBe("PENDING");
      expect(events.update).not.toHaveBeenCalled();
    });
    it("rejects on time conflict", async () => {
      bookings.findApprovedOverlapping.mockResolvedValue([makeBooking({ status: "APPROVED" })]);
      expect((await svc.request(organizer, { eventId: "e1", venueId: "v1" })).status).toBe("REJECTED");
    });
    it("rejects when event is larger than the venue", async () => {
      events.findById.mockResolvedValue(makeEvent({ capacity: 500 }));
      expect((await svc.request(organizer, { eventId: "e1", venueId: "v1" })).status).toBe("REJECTED");
    });
    it("admin bookings are approved directly", async () => {
      venues.findById.mockResolvedValue(makeVenue({ type: "AUDITORIUM" }));
      expect((await svc.request(admin, { eventId: "e1", venueId: "v1" })).status).toBe("APPROVED");
    });
    it("students cannot request", async () => { await expect(svc.request(student, { eventId: "e1", venueId: "v1" })).rejects.toThrow(/Requires role/); });
    it("others' events cannot be booked", async () => { await expect(svc.request(otherOrganizer, { eventId: "e1", venueId: "v1" })).rejects.toThrow(/own events/); });
    it("cancelled events cannot be booked", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "CANCELLED" }));
      await expect(svc.request(organizer, { eventId: "e1", venueId: "v1" })).rejects.toThrow(/cancelled/);
    });
    it("404 for missing event or venue", async () => {
      events.findById.mockResolvedValue(null);
      await expect(svc.request(organizer, { eventId: "x", venueId: "v1" })).rejects.toThrow(/Event not found/);
      events.findById.mockResolvedValue(makeEvent());
      venues.findById.mockResolvedValue(null);
      await expect(svc.request(organizer, { eventId: "e1", venueId: "x" })).rejects.toThrow(/Venue not found/);
    });
  });

  describe("decide", () => {
    beforeEach(() => {
      bookings.findById.mockResolvedValue(makeBooking());
      bookings.update.mockImplementation(async (_id, d) => makeBooking(d));
    });
    it("admin approves: venue assigned and requester notified", async () => {
      const b = await svc.decide(admin, "b1", "APPROVED");
      expect(b.status).toBe("APPROVED");
      expect(events.update).toHaveBeenCalledWith("e1", { venueId: "v1" });
      expect(notifier.notify).toHaveBeenCalledWith("o1", "Booking approved", "Approved by admin", ["IN_APP", "EMAIL"]);
    });
    it("admin rejects with a custom reason", async () => {
      const b = await svc.decide(admin, "b1", "REJECTED", "Maintenance");
      expect(b).toMatchObject({ status: "REJECTED", reason: "Maintenance" });
      expect(events.update).not.toHaveBeenCalled();
    });
    it("only admins decide", async () => { await expect(svc.decide(organizer, "b1", "APPROVED")).rejects.toThrow(/Requires role/); });
    it("only pending bookings can be decided", async () => {
      bookings.findById.mockResolvedValue(makeBooking({ status: "APPROVED" }));
      await expect(svc.decide(admin, "b1", "REJECTED")).rejects.toThrow(/pending/);
    });
    it("re-checks conflicts on approval", async () => {
      bookings.findApprovedOverlapping.mockResolvedValue([makeBooking({ id: "other", status: "APPROVED" })]);
      await expect(svc.decide(admin, "b1", "APPROVED")).rejects.toThrow(/another event/);
    });
    it("validates verdict and existence", async () => {
      await expect(svc.decide(admin, "b1", "MAYBE" as any)).rejects.toThrow(/Verdict/);
      bookings.findById.mockResolvedValue(null);
      await expect(svc.decide(admin, "zzz", "APPROVED")).rejects.toThrow(/not found/);
    });
  });

  describe("list", () => {
    it("admin sees all, organizer only own, student forbidden", async () => {
      bookings.list.mockResolvedValue([]);
      await svc.list(admin); expect(bookings.list).toHaveBeenLastCalledWith();
      await svc.list(organizer); expect(bookings.list).toHaveBeenLastCalledWith({ requestedById: "o1" });
      expect(() => svc.list(student)).toThrow();
    });
  });
});
