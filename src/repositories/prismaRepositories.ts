import { PrismaClient } from "@prisma/client";
import {
  BookingRepository, EventRepository, NotificationRepository, RegistrationRepository, UserRepository, VenueRepository,
} from "./interfaces";

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}
  findByEmail(email: string) { return this.db.user.findUnique({ where: { email } }); }
  findById(id: string) { return this.db.user.findUnique({ where: { id } }); }
  create(data: Parameters<UserRepository["create"]>[0]) { return this.db.user.create({ data }); }
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}
  findById(id: string) { return this.db.event.findUnique({ where: { id } }); }
  list(filter: Parameters<EventRepository["list"]>[0] = {}) {
    return this.db.event.findMany({ where: filter, orderBy: { startsAt: "asc" } });
  }
  create(data: Parameters<EventRepository["create"]>[0]) { return this.db.event.create({ data }); }
  update(id: string, data: Parameters<EventRepository["update"]>[1]) { return this.db.event.update({ where: { id }, data }); }
}

export class PrismaVenueRepository implements VenueRepository {
  constructor(private readonly db: PrismaClient) {}
  findById(id: string) { return this.db.venue.findUnique({ where: { id } }); }
  list() { return this.db.venue.findMany({ orderBy: { name: "asc" } }); }
  create(data: Parameters<VenueRepository["create"]>[0]) { return this.db.venue.create({ data }); }
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}
  findById(id: string) { return this.db.booking.findUnique({ where: { id } }); }
  create(data: Parameters<BookingRepository["create"]>[0]) { return this.db.booking.create({ data }); }
  update(id: string, data: Parameters<BookingRepository["update"]>[1]) { return this.db.booking.update({ where: { id }, data }); }
  list(filter: Parameters<BookingRepository["list"]>[0] = {}) {
    return this.db.booking.findMany({ where: filter, orderBy: { createdAt: "desc" } });
  }
  findApprovedOverlapping(venueId: string, start: Date, end: Date, excludeEventId?: string) {
    return this.db.booking.findMany({
      where: {
        venueId, status: "APPROVED",
        startsAt: { lt: end }, endsAt: { gt: start }, // standard interval-overlap test
        ...(excludeEventId ? { eventId: { not: excludeEventId } } : {}),
      },
    });
  }
}

export class PrismaRegistrationRepository implements RegistrationRepository {
  constructor(private readonly db: PrismaClient) {}
  find(eventId: string, userId: string) { return this.db.registration.findUnique({ where: { eventId_userId: { eventId, userId } } }); }
  create(data: { eventId: string; userId: string }) { return this.db.registration.create({ data }); }
  update(id: string, data: Parameters<RegistrationRepository["update"]>[1]) { return this.db.registration.update({ where: { id }, data }); }
  countActive(eventId: string) { return this.db.registration.count({ where: { eventId, status: "REGISTERED" } }); }
  listByEvent(eventId: string) {
    return this.db.registration.findMany({ where: { eventId }, include: { user: { select: { id: true, name: true, email: true } } } });
  }
  listByUser(userId: string) { return this.db.registration.findMany({ where: { userId } }); }
}

export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly db: PrismaClient) {}
  create(data: { userId: string; title: string; message: string }) { return this.db.notification.create({ data }); }
  listForUser(userId: string) { return this.db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }); }
}
