import { Actor } from "@/domain/types";
import { assertRole } from "@/domain/permissions";
import { EventRepository, RegistrationRepository } from "@/repositories/interfaces";

export interface EventStat {
  eventId: string; title: string; status: string; capacity: number;
  registered: number; attended: number; fillRate: number; attendanceRate: number;
}
export interface Overview {
  totals: { events: number; registrations: number; attendances: number; averageAttendanceRate: number };
  events: EventStat[];
}

const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 1000) / 10);

export class AnalyticsService {
  constructor(private readonly events: EventRepository, private readonly regs: RegistrationRepository) {}

  async overview(actor: Actor): Promise<Overview> {
    assertRole(actor, "ADMIN");
    const events = await this.events.list();
    const stats: EventStat[] = [];
    for (const e of events) {
      const active = (await this.regs.listByEvent(e.id)).filter((r) => r.status === "REGISTERED");
      const attended = active.filter((r) => r.attended).length;
      stats.push({
        eventId: e.id, title: e.title, status: e.status, capacity: e.capacity,
        registered: active.length, attended,
        fillRate: pct(active.length, e.capacity), attendanceRate: pct(attended, active.length),
      });
    }
    const registrations = stats.reduce((s, x) => s + x.registered, 0);
    const attendances = stats.reduce((s, x) => s + x.attended, 0);
    return {
      totals: { events: stats.length, registrations, attendances, averageAttendanceRate: pct(attendances, registrations) },
      events: stats,
    };
  }
}
