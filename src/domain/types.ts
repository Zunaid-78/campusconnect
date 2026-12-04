export type Role = "STUDENT" | "ORGANIZER" | "ADMIN";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type VenueType = "CLASSROOM" | "AUDITORIUM" | "SEMINAR_ROOM";
export type BookingStatus = "PENDING" | "APPROVED" | "REJECTED";
export type RegistrationStatus = "REGISTERED" | "CANCELLED";
export type Channel = "IN_APP" | "EMAIL" | "SMS";

export interface Actor { id: string; role: Role }

export interface User { id: string; name: string; email: string; phone?: string | null; passwordHash: string; role: Role }
export interface Venue { id: string; name: string; type: VenueType; capacity: number; location: string }
export interface Event {
  id: string; title: string; description: string; startsAt: Date; endsAt: Date;
  capacity: number; status: EventStatus; organizerId: string; venueId: string | null;
}
export interface Booking {
  id: string; eventId: string; venueId: string; requestedById: string;
  startsAt: Date; endsAt: Date; status: BookingStatus; reason?: string | null;
}
export interface Registration {
  id: string; eventId: string; userId: string; status: RegistrationStatus; attended: boolean;
  user?: { id: string; name: string; email: string };
}
export interface AppNotification { id: string; userId: string; title: string; message: string; read: boolean; createdAt: Date }
