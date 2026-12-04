import { Channel } from "@/domain/types";
import { NotificationProviderFactory } from "@/patterns/notifications/factory";
import { UserRepository } from "@/repositories/interfaces";

export interface Notifier {
  notify(userId: string, title: string, message: string, channels?: Channel[]): Promise<void>;
}

export class NotificationService implements Notifier {
  constructor(private readonly users: UserRepository, private readonly factory: NotificationProviderFactory) {}

  async notify(userId: string, title: string, message: string, channels: Channel[] = ["IN_APP"]): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user) return;
    for (const channel of channels) {
      const to = channel === "IN_APP" ? user.id : channel === "EMAIL" ? user.email : user.phone;
      if (!to) continue; // e.g. no phone number on file
      try {
        await this.factory.create(channel).send({ to, subject: title, body: message });
      } catch (err) {
        // A failing channel must never break the business operation.
        console.error(`Notification via ${channel} failed`, err);
      }
    }
  }
}
