import {
  AppNotification, Booking, BookingStatus, Event, EventStatus, Registration, Role, User, Venue, VenueType,
} from "@/domain/types";

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: { name: string; email: string; phone?: string; passwordHash: string; role: Role }): Promise<User>;
}

export interface EventInput {
  title: string; description: string; startsAt: Date; endsAt: Date; capacity: number; organizerId: string;
}
export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  list(filter?: { status?: EventStatus; organizerId?: string }): Promise<Event[]>;
  create(data: EventInput): Promise<Event>;
  update(id: string, data: Partial<Pick<Event, "title" | "description" | "startsAt" | "endsAt" | "capacity" | "status" | "venueId">>): Promise<Event>;
}

export interface VenueRepository {
  findById(id: string): Promise<Venue | null>;
  list(): Promise<Venue[]>;
  create(data: { name: string; type: VenueType; capacity: number; location: string }): Promise<Venue>;
}

export interface BookingRepository {
  findById(id: string): Promise<Booking | null>;
  create(data: Omit<Booking, "id">): Promise<Booking>;
  update(id: string, data: { status: BookingStatus; reason?: string }): Promise<Booking>;
  list(filter?: { requestedById?: string; status?: BookingStatus }): Promise<Booking[]>;
  findApprovedOverlapping(venueId: string, start: Date, end: Date, excludeEventId?: string): Promise<Booking[]>;
}

export interface RegistrationRepository {
  find(eventId: string, userId: string): Promise<Registration | null>;
  create(data: { eventId: string; userId: string }): Promise<Registration>;
  update(id: string, data: { status?: Registration["status"]; attended?: boolean }): Promise<Registration>;
  countActive(eventId: string): Promise<number>;
  listByEvent(eventId: string): Promise<Registration[]>;
  listByUser(userId: string): Promise<Registration[]>;
}

export interface NotificationRepository {
  create(data: { userId: string; title: string; message: string }): Promise<AppNotification>;
  listForUser(userId: string): Promise<AppNotification[]>;
}
