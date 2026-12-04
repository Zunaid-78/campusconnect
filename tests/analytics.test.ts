import { describe, it, expect } from "vitest";
import { AnalyticsService } from "@/services/analyticsService";
import { admin, makeEvent, makeReg, mockEventRepo, mockRegRepo, organizer } from "./helpers";

describe("AnalyticsService", () => {
  it("computes fill and attendance rates and totals", async () => {
    const events = mockEventRepo(), regs = mockRegRepo();
    events.list.mockResolvedValue([makeEvent({ id: "e1", capacity: 4 }), makeEvent({ id: "e2", title: "Empty", capacity: 10 })]);
    regs.listByEvent.mockImplementation(async (id: string) => id === "e1"
      ? [makeReg({ userId: "a", attended: true }), makeReg({ id: "r2", userId: "b" }), makeReg({ id: "r3", userId: "c", status: "CANCELLED", attended: true })]
      : []);
    const o = await new AnalyticsService(events as any, regs as any).overview(admin);
    expect(o.events[0]).toMatchObject({ registered: 2, attended: 1, fillRate: 50, attendanceRate: 50 });
    expect(o.events[1]).toMatchObject({ registered: 0, fillRate: 0, attendanceRate: 0 });
    expect(o.totals).toEqual({ events: 2, registrations: 2, attendances: 1, averageAttendanceRate: 50 });
  });
  it("is admin-only", async () => {
    await expect(new AnalyticsService(mockEventRepo() as any, mockRegRepo() as any).overview(organizer)).rejects.toThrow(/Requires role/);
  });
});
