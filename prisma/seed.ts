import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash("Password123!", 10);
  await prisma.user.upsert({ where: { email: "admin@ruet.ac.bd" }, update: {}, create: { name: "Admin", email: "admin@ruet.ac.bd", passwordHash: hash, role: "ADMIN" } });
  await prisma.user.upsert({ where: { email: "organizer@ruet.ac.bd" }, update: {}, create: { name: "Demo Organizer", email: "organizer@ruet.ac.bd", passwordHash: hash, role: "ORGANIZER" } });
  await prisma.user.upsert({ where: { email: "student@ruet.ac.bd" }, update: {}, create: { name: "Demo Student", email: "student@ruet.ac.bd", passwordHash: hash, role: "STUDENT" } });
  const venues = [
    { name: "Room 301", type: "CLASSROOM", capacity: 60, location: "CSE Building" },
    { name: "Central Auditorium", type: "AUDITORIUM", capacity: 500, location: "Main Campus" },
    { name: "Seminar Hall A", type: "SEMINAR_ROOM", capacity: 100, location: "Library" },
  ] as const;
  for (const v of venues) await prisma.venue.upsert({ where: { name: v.name }, update: {}, create: v });
  console.log("Seeded. Demo password for all users: Password123!");
}
main().finally(() => prisma.$disconnect());
