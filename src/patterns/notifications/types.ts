import { Channel } from "@/domain/types";

/** Target interface that the application depends on (Adapter pattern: Target). */
export interface NotificationMessage { to: string; subject: string; body: string }
export interface NotificationProvider {
  readonly channel: Channel;
  send(message: NotificationMessage): Promise<void>;
}

/** Third-party style clients with INCOMPATIBLE interfaces (Adapter pattern: Adaptees). */
export interface SmtpClient {
  sendMail(options: { from: string; to: string; subject: string; text: string }): Promise<void>;
}
export interface SmsGateway {
  postSms(phoneNumber: string, text: string): Promise<void>;
}
