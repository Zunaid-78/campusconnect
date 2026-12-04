import { Role, Venue } from "@/domain/types";

export interface BookingRequest {
  venue: Venue;
  expectedAttendees: number;
  hasConflict: boolean;
  requesterRole: Role;
}
export interface Decision { status: "APPROVED" | "PENDING" | "REJECTED"; reason: string }

/** STRATEGY interface: each policy is a swappable algorithm. */
export interface ApprovalStrategy {
  readonly name: string;
  decide(req: BookingRequest): Decision;
}

const reject = (reason: string): Decision => ({ status: "REJECTED", reason });

/** Large/sensitive venues: an admin must review every request. */
export class ManualApprovalStrategy implements ApprovalStrategy {
  readonly name = "manual";
  decide(req: BookingRequest): Decision {
    if (req.hasConflict) return reject("Venue already booked for this time");
    if (req.expectedAttendees > req.venue.capacity) return reject("Event capacity exceeds venue capacity");
    return { status: "PENDING", reason: "Awaiting admin review" };
  }
}

/** Small rooms: approve automatically when valid. */
export class AutoApprovalStrategy implements ApprovalStrategy {
  readonly name = "auto";
  decide(req: BookingRequest): Decision {
    if (req.hasConflict) return reject("Venue already booked for this time");
    if (req.expectedAttendees > req.venue.capacity) return reject("Event capacity exceeds venue capacity");
    return { status: "APPROVED", reason: "Auto-approved" };
  }
}

/** Admins book for themselves without review (still cannot double-book). */
export class AdminOverrideStrategy implements ApprovalStrategy {
  readonly name = "admin-override";
  decide(req: BookingRequest): Decision {
    if (req.hasConflict) return reject("Venue already booked for this time");
    return { status: "APPROVED", reason: "Booked by administrator" };
  }
}

/** Context that picks the strategy. Adding a policy = add a class + one line here. */
export class ApprovalStrategyResolver {
  constructor(
    private readonly manual: ApprovalStrategy = new ManualApprovalStrategy(),
    private readonly auto: ApprovalStrategy = new AutoApprovalStrategy(),
    private readonly admin: ApprovalStrategy = new AdminOverrideStrategy(),
  ) {}

  resolve(req: BookingRequest): ApprovalStrategy {
    if (req.requesterRole === "ADMIN") return this.admin;
    if (req.venue.type === "AUDITORIUM") return this.manual;
    return this.auto;
  }
}
