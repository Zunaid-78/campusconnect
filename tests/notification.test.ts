import { describe, it, expect, vi, beforeEach } from "vitest";
import { NotificationService } from "@/services/notificationService";
import { mockUserRepo } from "./helpers";

describe("NotificationService", () => {
  const send = vi.fn();
  const factory = { create: vi.fn(() => ({ send })) };
  let users: ReturnType<typeof mockUserRepo>;
  let svc: NotificationService;
  beforeEach(() => { vi.clearAllMocks(); users = mockUserRepo(); svc = new NotificationService(users as any, factory as any); send.mockResolvedValue(undefined); });

  it("sends to each requested channel with the right address", async () => {
    users.findById.mockResolvedValue({ id: "u1", email: "u@x.com", phone: "0171" });
    await svc.notify("u1", "T", "M", ["IN_APP", "EMAIL", "SMS"]);
    expect(send).toHaveBeenNthCalledWith(1, { to: "u1", subject: "T", body: "M" });
    expect(send).toHaveBeenNthCalledWith(2, { to: "u@x.com", subject: "T", body: "M" });
    expect(send).toHaveBeenNthCalledWith(3, { to: "0171", subject: "T", body: "M" });
  });
  it("skips SMS when the user has no phone", async () => {
    users.findById.mockResolvedValue({ id: "u1", email: "u@x.com", phone: null });
    await svc.notify("u1", "T", "M", ["SMS"]);
    expect(send).not.toHaveBeenCalled();
  });
  it("does nothing for unknown users", async () => {
    users.findById.mockResolvedValue(null);
    await svc.notify("zzz", "T", "M");
    expect(factory.create).not.toHaveBeenCalled();
  });
  it("swallows provider failures so business flow continues", async () => {
    users.findById.mockResolvedValue({ id: "u1", email: "u@x.com" });
    send.mockRejectedValue(new Error("SMTP down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(svc.notify("u1", "T", "M", ["EMAIL"])).resolves.toBeUndefined();
  });
});
