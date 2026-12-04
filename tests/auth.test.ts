import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthService } from "@/services/authService";
import { mockUserRepo } from "./helpers";

const hasher = { hash: vi.fn(async (p: string) => `hashed:${p}`), compare: vi.fn(async (p: string, h: string) => h === `hashed:${p}`) };

describe("AuthService", () => {
  let repo: ReturnType<typeof mockUserRepo>;
  let svc: AuthService;
  beforeEach(() => { repo = mockUserRepo(); svc = new AuthService(repo as any, hasher); vi.clearAllMocks(); });

  it("registers a student with a hashed password and no password in the result", async () => {
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (d) => ({ id: "u1", ...d }));
    const user = await svc.register({ name: " Rafi ", email: "RAFI@ruet.ac.bd", password: "secret123" });
    expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ email: "rafi@ruet.ac.bd", name: "Rafi", passwordHash: "hashed:secret123", role: "STUDENT" }));
    expect(user).not.toHaveProperty("passwordHash");
  });

  it("allows ORGANIZER self-registration", async () => {
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (d) => ({ id: "u1", ...d }));
    expect((await svc.register({ name: "O", email: "o@x.com", password: "secret123", role: "ORGANIZER" })).role).toBe("ORGANIZER");
  });

  it("never allows public sign-up as ADMIN", async () => {
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (d) => ({ id: "u1", ...d }));
    expect((await svc.register({ name: "X", email: "x@x.com", password: "secret123", role: "ADMIN" })).role).toBe("STUDENT");
  });

  it.each([
    [{ name: "", email: "a@b.com", password: "secret123" }, /Name/],
    [{ name: "A", email: "not-an-email", password: "secret123" }, /email/],
    [{ name: "A", email: "a@b.com", password: "short" }, /8 characters/],
  ])("rejects invalid input %#", async (input, msg) => {
    await expect(svc.register(input)).rejects.toThrow(msg);
  });

  it("rejects duplicate emails", async () => {
    repo.findByEmail.mockResolvedValue({ id: "u" });
    await expect(svc.register({ name: "A", email: "a@b.com", password: "secret123" })).rejects.toThrow(/already registered/);
  });

  it("authenticates with correct password only", async () => {
    repo.findByEmail.mockResolvedValue({ id: "u1", name: "A", email: "a@b.com", passwordHash: "hashed:pw123456", role: "STUDENT" });
    expect(await svc.authenticate("A@b.com", "pw123456")).toMatchObject({ id: "u1" });
    expect(await svc.authenticate("a@b.com", "wrong")).toBeNull();
  });

  it("returns null for unknown users", async () => {
    repo.findByEmail.mockResolvedValue(null);
    expect(await svc.authenticate("no@one.com", "x")).toBeNull();
  });
});
