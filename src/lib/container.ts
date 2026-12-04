// Composition root: the only place where concrete classes are wired together.
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import {
  PrismaBookingRepository, PrismaEventRepository, PrismaNotificationRepository,
  PrismaRegistrationRepository, PrismaUserRepository, PrismaVenueRepository,
} from "@/repositories/prismaRepositories";
import { NotificationProviderFactory } from "@/patterns/notifications/factory";
import { ConsoleSmsGateway, ConsoleSmtpClient } from "@/patterns/notifications/adapters";
import { ApprovalStrategyResolver } from "@/patterns/approval/strategies";
import { AuthService } from "@/services/authService";
import { NotificationService } from "@/services/notificationService";
import { EventService } from "@/services/eventService";
import { VenueService } from "@/services/venueService";
import { BookingService } from "@/services/bookingService";
import { RegistrationService } from "@/services/registrationService";
import { AnalyticsService } from "@/services/analyticsService";

const users = new PrismaUserRepository(prisma);
const events = new PrismaEventRepository(prisma);
const venues = new PrismaVenueRepository(prisma);
const bookings = new PrismaBookingRepository(prisma);
const regs = new PrismaRegistrationRepository(prisma);
export const notificationRepo = new PrismaNotificationRepository(prisma);

const factory = new NotificationProviderFactory({ notificationRepo, smtp: new ConsoleSmtpClient(), sms: new ConsoleSmsGateway() });
const notifier = new NotificationService(users, factory);

export const authService = new AuthService(users, {
  hash: (p) => bcrypt.hash(p, 10),
  compare: (p, h) => bcrypt.compare(p, h),
});
export const eventService = new EventService(events, regs, notifier);
export const venueService = new VenueService(venues);
export const bookingService = new BookingService(bookings, events, venues, new ApprovalStrategyResolver(), notifier);
export const registrationService = new RegistrationService(regs, events, notifier);
export const analyticsService = new AnalyticsService(events, regs);
