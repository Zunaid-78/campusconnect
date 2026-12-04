import { vi } from "vitest";
import { Booking, Event, Registration, Venue } from "@/domain/types";

export const mockEventRepo = () => ({ findById: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn() });
export const mockVenueRepo = () => ({ findById: vi.fn(), list: vi.fn(), create: vi.fn() });
export const mockBookingRepo = () => ({ findById: vi.fn(), create: vi.fn(), update: vi.fn(), list: vi.fn(), findApprovedOverlapping: vi.fn() });
export const mockRegRepo = () => ({ find: vi.fn(), create: vi.fn(), update: vi.fn(), countActive: vi.fn(), listByEvent: vi.fn(), listByUser: vi.fn() });
export const mockUserRepo = () => ({ findByEmail: vi.fn(), findById: vi.fn(), create: vi.fn() });
export const mockNotificationRepo = () => ({ create: vi.fn(), listForUser: vi.fn() });
export const mockNotifier = () => ({ notify: vi.fn().mockResolvedValue(undefined) });

export const NOW = new Date("2026-06-01T10:00:00Z");
export const FUTURE = new Date("2026-06-10T10:00:00Z");
export const FUTURE_END = new Date("2026-06-10T12:00:00Z");

export const student = { id: "s1", role: "STUDENT" as const };
export const organizer = { id: "o1", role: "ORGANIZER" as const };
export const otherOrganizer = { id: "o2", role: "ORGANIZER" as const };
export const admin = { id: "a1", role: "ADMIN" as const };

export const makeEvent = (o: Partial<Event> = {}): Event => ({
  id: "e1", title: "Hackathon", description: "24h coding", startsAt: FUTURE, endsAt: FUTURE_END,
  capacity: 2, status: "PUBLISHED", organizerId: "o1", venueId: null, ...o,
});
export const makeVenue = (o: Partial<Venue> = {}): Venue => ({ id: "v1", name: "Room 301", type: "CLASSROOM", capacity: 60, location: "CSE", ...o });
export const makeBooking = (o: Partial<Booking> = {}): Booking => ({
  id: "b1", eventId: "e1", venueId: "v1", requestedById: "o1", startsAt: FUTURE, endsAt: FUTURE_END, status: "PENDING", ...o,
});
export const makeReg = (o: Partial<Registration> = {}): Registration => ({ id: "r1", eventId: "e1", userId: "s1", status: "REGISTERED", attended: false, ...o });
