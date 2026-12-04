import { describe, it, expect, vi, beforeEach } from "vitest";
import { EventService } from "@/services/eventService";
import { admin, FUTURE, FUTURE_END, makeEvent, makeReg, mockEventRepo, mockNotifier, mockRegRepo, NOW, organizer, otherOrganizer, student } from "./helpers";

const input = { title: "Hackathon", description: "Code", startsAt: FUTURE, endsAt: FUTURE_END, capacity: 50 };

describe("EventService", () => {
  let events: ReturnType<typeof mockEventRepo>, regs: ReturnType<typeof mockRegRepo>, notifier: ReturnType<typeof mockNotifier>, svc: EventService;
  beforeEach(() => {
    events = mockEventRepo(); regs = mockRegRepo(); notifier = mockNotifier();
    svc = new EventService(events as any, regs as any, notifier, () => NOW);
  });

  describe("create", () => {
    it("lets organizers create a draft owned by them", async () => {
      events.create.mockImplementation(async (d) => makeEvent({ ...d, status: "DRAFT" }));
      const e = await svc.create(organizer, input);
      expect(events.create).toHaveBeenCalledWith(expect.objectContaining({ organizerId: "o1" }));
      expect(e.status).toBe("DRAFT");
    });
    it("forbids students", async () => { await expect(svc.create(student, input)).rejects.toThrow(/Requires role/); });
    it.each([
      [{ ...input, title: " " }, /Title/],
      [{ ...input, description: "" }, /Description/],
      [{ ...input, endsAt: FUTURE }, /after start/],
      [{ ...input, startsAt: new Date("2026-05-01"), endsAt: new Date("2026-05-02") }, /future/],
      [{ ...input, capacity: 0 }, /Capacity/],
      [{ ...input, startsAt: new Date("nope") }, /Valid start/],
    ])("validates input %#", async (bad, msg) => { await expect(svc.create(organizer, bad as any)).rejects.toThrow(msg); });
  });

  describe("update", () => {
    it("lets the owner edit", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "DRAFT" }));
      events.update.mockResolvedValue(makeEvent({ title: "New" }));
      await svc.update(organizer, "e1", { ...input, title: "New" });
      expect(events.update).toHaveBeenCalled();
    });
    it("blocks other organizers", async () => {
      events.findById.mockResolvedValue(makeEvent());
      await expect(svc.update(otherOrganizer, "e1", input)).rejects.toThrow(/Only the organizer/);
    });
    it("blocks editing cancelled events", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "CANCELLED" }));
      await expect(svc.update(organizer, "e1", input)).rejects.toThrow(/Cancelled/);
    });
    it("404s for unknown event", async () => {
      events.findById.mockResolvedValue(null);
      await expect(svc.update(organizer, "x", input)).rejects.toThrow(/not found/);
    });
    it("rejects lowering capacity below current registrations", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "PUBLISHED" }));
      regs.countActive.mockResolvedValue(10);
      await expect(svc.update(organizer, "e1", { ...input, capacity: 5 })).rejects.toThrow(/lower than current registrations/);
      expect(events.update).not.toHaveBeenCalled();
    });
    it("allows capacity equal to current registrations", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "PUBLISHED" }));
      regs.countActive.mockResolvedValue(5);
      events.update.mockResolvedValue(makeEvent({ capacity: 5 }));
      await svc.update(organizer, "e1", { ...input, capacity: 5 });
      expect(events.update).toHaveBeenCalled();
    });
  });

  describe("publish / cancel", () => {
    it("publishes a draft", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "DRAFT" }));
      events.update.mockResolvedValue(makeEvent());
      await svc.publish(organizer, "e1");
      expect(events.update).toHaveBeenCalledWith("e1", { status: "PUBLISHED" });
    });
    it("refuses to publish non-drafts", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "PUBLISHED" }));
      await expect(svc.publish(organizer, "e1")).rejects.toThrow(/draft/);
    });
    it("only owner/admin may publish", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "DRAFT" }));
      await expect(svc.publish(otherOrganizer, "e1")).rejects.toThrow();
      events.update.mockResolvedValue(makeEvent());
      await expect(svc.publish(admin, "e1")).resolves.toBeDefined();
    });
    it("cancelling notifies every active registrant and skips cancelled ones", async () => {
      events.findById.mockResolvedValue(makeEvent());
      events.update.mockResolvedValue(makeEvent({ status: "CANCELLED" }));
      regs.listByEvent.mockResolvedValue([makeReg({ userId: "s1" }), makeReg({ id: "r2", userId: "s2" }), makeReg({ id: "r3", userId: "s3", status: "CANCELLED" })]);
      await svc.cancel(organizer, "e1");
      expect(notifier.notify).toHaveBeenCalledTimes(2);
      expect(notifier.notify).toHaveBeenCalledWith("s1", "Event cancelled", expect.stringContaining("Hackathon"), ["IN_APP", "EMAIL"]);
    });
    it("cannot cancel twice or by strangers", async () => {
      events.findById.mockResolvedValue(makeEvent({ status: "CANCELLED" }));
      await expect(svc.cancel(organizer, "e1")).rejects.toThrow(/already cancelled/);
      events.findById.mockResolvedValue(makeEvent());
      await expect(svc.cancel(otherOrganizer, "e1")).rejects.toThrow(/Only the organizer/);
    });
  });

  describe("listFor", () => {
    it("published scope for everyone", async () => {
      events.list.mockResolvedValue([]);
      await svc.listFor(student, "published");
      expect(events.list).toHaveBeenCalledWith({ status: "PUBLISHED" });
    });
    it("mine scope is organizer-only and filters by owner", async () => {
      events.list.mockResolvedValue([]);
      await svc.listFor(organizer, "mine");
      expect(events.list).toHaveBeenCalledWith({ organizerId: "o1" });
      expect(() => svc.listFor(student, "mine")).toThrow();
    });
    it("all scope is admin-only", async () => {
      events.list.mockResolvedValue([]);
      await svc.listFor(admin, "all");
      expect(() => svc.listFor(organizer, "all")).toThrow();
    });
  });
});
