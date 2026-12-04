import { Role, User } from "@/domain/types";
import { ConflictError, ValidationError } from "@/domain/errors";
import { UserRepository } from "@/repositories/interfaces";

export interface Hasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

export interface RegisterInput { name: string; email: string; password: string; role?: Role; phone?: string }
export type PublicUser = Omit<User, "passwordHash">;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthService {
  constructor(private readonly users: UserRepository, private readonly hasher: Hasher) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    if (!name) throw new ValidationError("Name is required");
    if (!email || !EMAIL_RE.test(email)) throw new ValidationError("A valid email is required");
    if (!input.password || input.password.length < 8) throw new ValidationError("Password must be at least 8 characters");
    // Public sign-up can never create an ADMIN.
    const role: Role = input.role === "ORGANIZER" ? "ORGANIZER" : "STUDENT";
    if (await this.users.findByEmail(email)) throw new ConflictError("Email is already registered");
    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.users.create({ name, email, phone: input.phone, passwordHash, role });
    return AuthService.toPublic(user);
  }

  async authenticate(email: string, password: string): Promise<PublicUser | null> {
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    if (!user) return null;
    const ok = await this.hasher.compare(password, user.passwordHash);
    return ok ? AuthService.toPublic(user) : null;
  }

  static toPublic(user: User): PublicUser {
    const { passwordHash: _omit, ...rest } = user;
    return rest;
  }
}
