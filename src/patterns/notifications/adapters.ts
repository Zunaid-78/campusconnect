import { NotificationMessage, NotificationProvider, SmsGateway, SmtpClient } from "./types";
import { NotificationRepository } from "@/repositories/interfaces";

/** ADAPTER: makes an SmtpClient look like a NotificationProvider. */
export class EmailAdapter implements NotificationProvider {
  readonly channel = "EMAIL" as const;
  constructor(private readonly client: SmtpClient, private readonly from = "no-reply@campusconnect.local") {}
  send(m: NotificationMessage): Promise<void> {
    return this.client.sendMail({ from: this.from, to: m.to, subject: m.subject, text: m.body });
  }
}

/** ADAPTER: makes an SmsGateway look like a NotificationProvider. */
export class SmsAdapter implements NotificationProvider {
  readonly channel = "SMS" as const;
  constructor(private readonly gateway: SmsGateway) {}
  send(m: NotificationMessage): Promise<void> {
    return this.gateway.postSms(m.to, `${m.subject}: ${m.body}`);
  }
}

/** In-app provider persists to the database. `to` is the user id. */
export class InAppProvider implements NotificationProvider {
  readonly channel = "IN_APP" as const;
  constructor(private readonly repo: NotificationRepository) {}
  async send(m: NotificationMessage): Promise<void> {
    await this.repo.create({ userId: m.to, title: m.subject, message: m.body });
  }
}

/** Development stand-ins for real SMTP / SMS vendors. */
export class ConsoleSmtpClient implements SmtpClient {
  async sendMail(o: { from: string; to: string; subject: string; text: string }) {
    console.log(`[EMAIL] ${o.from} -> ${o.to} | ${o.subject} | ${o.text}`);
  }
}
export class ConsoleSmsGateway implements SmsGateway {
  async postSms(n: string, t: string) { console.log(`[SMS] ${n} | ${t}`); }
}
