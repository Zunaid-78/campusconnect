import { handle, getActor, readJson } from "@/lib/api";
import { eventService } from "@/lib/container";
import { ValidationError } from "@/domain/errors";

export const POST = (req: Request, { params }: { params: { id: string } }) =>
  handle(async () => {
    const actor = await getActor();
    const { action } = await readJson<{ action?: string }>(req);
    if (action === "publish") return eventService.publish(actor, params.id);
    if (action === "cancel") return eventService.cancel(actor, params.id);
    throw new ValidationError("action must be 'publish' or 'cancel'");
  });
