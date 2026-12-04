import { Channel } from "@/domain/types";
import { NotificationProvider, SmsGateway, SmtpClient } from "./types";
import { EmailAdapter, InAppProvider, SmsAdapter } from "./adapters";
import { NotificationRepository } from "@/repositories/interfaces";

export interface ProviderDeps {
  notificationRepo: NotificationRepository;
  smtp: SmtpClient;
  sms: SmsGateway;
}

/** FACTORY: callers ask for a channel, never `new` a concrete provider. */
export class NotificationProviderFactory {
  constructor(private readonly deps: ProviderDeps) {}

  create(channel: Channel): NotificationProvider {
    switch (channel) {
      case "IN_APP": return new InAppProvider(this.deps.notificationRepo);
      case "EMAIL": return new EmailAdapter(this.deps.smtp);
      case "SMS": return new SmsAdapter(this.deps.sms);
      default: {
        const never: never = channel;
        throw new Error(`Unsupported channel: ${never}`);
      }
    }
  }
}
