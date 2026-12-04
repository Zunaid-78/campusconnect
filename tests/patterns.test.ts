import { describe, it, expect, vi } from "vitest";
import { NotificationProviderFactory } from "@/patterns/notifications/factory";
import { EmailAdapter, SmsAdapter, InAppProvider } from "@/patterns/notifications/adapters";
import { AdminOverrideStrategy, ApprovalStrategyResolver, AutoApprovalStrategy, ManualApprovalStrategy } from "@/patterns/approval/strategies";
import { makeVenue, mockNotificationRepo } from "./helpers";

describe("Factory + Adapter (notifications)", () => {
  const smtp = { sendMail: vi.fn().mockResolvedValue(undefined) };
  const sms = { postSms: vi.fn().mockResolvedValue(undefined) };
  const repo = mockNotificationRepo();
  const factory = new NotificationProviderFactory({ notificationRepo: repo as any, smtp, sms });

  it("creates the right provider per channel", () => {
    expect(factory.create("EMAIL")).toBeInstanceOf(EmailAdapter);
    expect(factory.create("SMS")).toBeInstanceOf(SmsAdapter);
    expect(factory.create("IN_APP")).toBeInstanceOf(InAppProvider);
  });
  it("throws for unsupported channels", () => {
    expect(() => factory.create("PIGEON" as any)).toThrow(/Unsupported/);
  });
  it("EmailAdapter translates to the SMTP client interface", async () => {
    await factory.create("EMAIL").send({ to: "a@b.com", subject: "Hi", body: "Body" });
    expect(smtp.sendMail).toHaveBeenCalledWith({ from: "no-reply@campusconnect.local", to: "a@b.com", subject: "Hi", text: "Body" });
  });
  it("SmsAdapter translates to the SMS gateway interface", async () => {
    await factory.create("SMS").send({ to: "0171", subject: "Hi", body: "Body" });
    expect(sms.postSms).toHaveBeenCalledWith("0171", "Hi: Body");
  });
  it("InAppProvider persists a notification", async () => {
    await factory.create("IN_APP").send({ to: "u1", subject: "Hi", body: "Body" });
    expect(repo.create).toHaveBeenCalledWith({ userId: "u1", title: "Hi", message: "Body" });
  });
});

describe("Strategy (booking approval)", () => {
  const base = { venue: makeVenue(), expectedAttendees: 10, hasConflict: false, requesterRole: "ORGANIZER" as const };

  it("manual: pending when valid, rejected on conflict/capacity", () => {
    const s = new ManualApprovalStrategy();
    expect(s.decide(base).status).toBe("PENDING");
    expect(s.decide({ ...base, hasConflict: true }).status).toBe("REJECTED");
    expect(s.decide({ ...base, expectedAttendees: 999 }).status).toBe("REJECTED");
  });
  it("auto: approved when valid, rejected on conflict/capacity", () => {
    const s = new AutoApprovalStrategy();
    expect(s.decide(base).status).toBe("APPROVED");
    expect(s.decide({ ...base, hasConflict: true }).status).toBe("REJECTED");
    expect(s.decide({ ...base, expectedAttendees: 999 }).status).toBe("REJECTED");
  });
  it("admin override: approved unless conflict", () => {
    const s = new AdminOverrideStrategy();
    expect(s.decide({ ...base, expectedAttendees: 999 }).status).toBe("APPROVED");
    expect(s.decide({ ...base, hasConflict: true }).status).toBe("REJECTED");
  });
  it("resolver picks policy by requester role and venue type", () => {
    const r = new ApprovalStrategyResolver();
    expect(r.resolve({ ...base, requesterRole: "ADMIN" }).name).toBe("admin-override");
    expect(r.resolve({ ...base, venue: makeVenue({ type: "AUDITORIUM" }) }).name).toBe("manual");
    expect(r.resolve(base).name).toBe("auto");
  });
});
