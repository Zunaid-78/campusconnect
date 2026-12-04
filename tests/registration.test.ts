import { describe, it, expect, beforeEach } from "vitest";
import { RegistrationService } from "@/services/registrationService";
import { admin, FUTURE, makeEvent, makeReg, mockEventRepo, mockNotifier, mockRegRepo, organizer, otherOrganizer, student } from "./helpers";

const BEFORE = new Date("2026-06-01T00:00:00Z");
const AFTER_START = new Date("2026-06-10T10:30:00Z");

describe("RegistrationService", () => {
  let regs: ReturnType<typeof mockRegRepo>, events: ReturnType<typeof mockEventRepo>, notifier: ReturnType<typeof mockNotifier>;
  let now: Date;
  let svc: RegistrationService;
  beforeEach(() => {
    regs = mockRegRepo(); events = mockEventRepo(); notifier = mockNotifier(); now = BEFORE;
    svc = new RegistrationService(regs as any, events as any, notifier, () => now);
    events.findById.mockResolvedValue(makeEvent());
    regs.find.mockResolvedValue(null);
    regs.countActive.mockResolvedValue(0);
    regs.create.mockImplementation(async (d) => makeReg(d));
    regs.update.mockImplementation(async (_i, d) => makeReg(d));
  });

  describe("register", () => {
    it("registers a student and sends confirmation", async () => {
      await svc.register(student, "e1");
      expect(regs.create).toHaveBeenCalledWith({ eventId: "e1", userId: "s1" });
      expect(notifier.notify).toHaveBeenCalledWith("s1", "Registration confirmed", expect.any(String), ["IN_APP", "EMAIL"]);
    });
    it("only students register", async () => { await expect(svc.register(organizer, "e1")).rejects.toThrow(/Requires role/); });
    it("rejects unpublished, started, duplicate and full events", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "DRAFT" }));
      await expect(svc.register(student, "e1")).rejects.toThrow(/not open/);
      events.findById.mockResolvedValue(makeEvent());
      now = AFTER_START;
      await expect(svc.register(student, "e1")).rejects.toThrow(/already started/);
      now = BEFORE;
      regs.find.mockResolvedValue(makeReg());
      await expect(svc.register(student, "e1")).rejects.toThrow(/already registered/);
      regs.find.mockResolvedValue(null);
      regs.countActive.mockResolvedValue(2);
      await expect(svc.register(student, "e1")).rejects.toThrow(/full/);
    });
    it("re-activates a previously cancelled registration", async () => {
      regs.find.mockResolvedValue(makeReg({ status: "CANCELLED" }));
      await svc.register(student, "e1");
      expect(regs.update).toHaveBeenCalledWith("r1", { status: "REGISTERED", attended: false });
      expect(regs.create).not.toHaveBeenCalled();
    });
    it("404 for unknown event", async () => {
      events.findById.mockResolvedValue(null);
      await expect(svc.register(student, "x")).rejects.toThrow(/not found/);
    });
  });

  describe("cancel", () => {
    it("cancels an active registration before start", async () => {
      regs.find.mockResolvedValue(makeReg());
      await svc.cancel(student, "e1");
      expect(regs.update).toHaveBeenCalledWith("r1", { status: "CANCELLED" });
    });
    it("errors when not registered, event missing, or already started", async () => {
      await expect(svc.cancel(student, "e1")).rejects.toThrow(/not registered/);
      regs.find.mockResolvedValue(makeReg());
      now = AFTER_START;
      await expect(svc.cancel(student, "e1")).rejects.toThrow(/started/);
      events.findById.mockResolvedValue(null);
      await expect(svc.cancel(student, "e1")).rejects.toThrow(/Event not found/);
    });
  });

  describe("markAttendance", () => {
    beforeEach(() => { now = AFTER_START; regs.find.mockResolvedValue(makeReg()); });
    it("organizer marks attendance after start", async () => {
      await svc.markAttendance(organizer, "e1", "s1");
      expect(regs.update).toHaveBeenCalledWith("r1", { attended: true });
    });
    it("admin may mark too", async () => { await svc.markAttendance(admin, "e1", "s1"); expect(regs.update).toHaveBeenCalled(); });
    it("students and other organizers are forbidden", async () => {
      await expect(svc.markAttendance(student, "e1", "s1")).rejects.toThrow(/Only the organizer/);
      await expect(svc.markAttendance(otherOrganizer, "e1", "s1")).rejects.toThrow(/Only the organizer/);
    });
    it("not before the event starts", async () => {
      now = BEFORE;
      await expect(svc.markAttendance(organizer, "e1", "s1")).rejects.toThrow(/started/);
    });
    it("requires an active registration and an existing event", async () => {
      regs.find.mockResolvedValue(makeReg({ status: "CANCELLED" }));
      await expect(svc.markAttendance(organizer, "e1", "s1")).rejects.toThrow(/no active registration/);
      events.findById.mockResolvedValue(null);
      await expect(svc.markAttendance(organizer, "x", "s1")).rejects.toThrow(/Event not found/);
    });
  });

  describe("listings", () => {
    it("organizer lists event registrations; students cannot", async () => {
      regs.listByEvent.mockResolvedValue([makeReg()]);
      expect(await svc.listForEvent(organizer, "e1")).toHaveLength(1);
      await expect(svc.listForEvent(student, "e1")).rejects.toThrow();
      events.findById.mockResolvedValue(null);
      await expect(svc.listForEvent(organizer, "x")).rejects.toThrow(/not found/);
    });
    it("lists my registrations", async () => {
      regs.listByUser.mockResolvedValue([makeReg()]);
      expect(await svc.listMine(student)).toHaveLength(1);
      expect(regs.listByUser).toHaveBeenCalledWith("s1");
    });
  });
  void FUTURE;
});
