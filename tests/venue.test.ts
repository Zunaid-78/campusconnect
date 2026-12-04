import { describe, it, expect, beforeEach } from "vitest";
import { VenueService } from "@/services/venueService";
import { admin, makeVenue, mockVenueRepo, organizer } from "./helpers";

describe("VenueService", () => {
  let repo: ReturnType<typeof mockVenueRepo>, svc: VenueService;
  const valid = { name: "Lab 2", type: "CLASSROOM" as const, capacity: 40, location: "CSE" };
  beforeEach(() => { repo = mockVenueRepo(); svc = new VenueService(repo as any); repo.list.mockResolvedValue([makeVenue()]); });

  it("admin creates a venue", async () => {
    repo.create.mockResolvedValue(makeVenue({ name: "Lab 2" }));
    await svc.create(admin, valid);
    expect(repo.create).toHaveBeenCalledWith(valid);
  });
  it("non-admins are forbidden", async () => { await expect(svc.create(organizer, valid)).rejects.toThrow(/Requires role/); });
  it("rejects duplicates (case-insensitive)", async () => { await expect(svc.create(admin, { ...valid, name: "room 301" })).rejects.toThrow(/already exists/); });
  it.each([
    [{ ...valid, name: "" }, /name/],
    [{ ...valid, type: "GARAGE" }, /type/],
    [{ ...valid, capacity: -5 }, /Capacity/],
    [{ ...valid, location: " " }, /Location/],
  ])("validates %#", async (bad, msg) => { await expect(svc.create(admin, bad as any)).rejects.toThrow(msg); });
  it("lists venues", async () => { expect(await svc.list()).toHaveLength(1); });
});
