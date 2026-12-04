import { handle, getActor, readJson } from "@/lib/api";
import { eventService } from "@/lib/container";

export const PATCH = (req: Request, { params }: { params: { id: string } }) =>
  handle(async () => {
    const actor = await getActor();
    const b = await readJson<any>(req);
    return eventService.update(actor, params.id, {
      title: b.title,
      description: b.description,
      startsAt: new Date(b.startsAt),
      endsAt: new Date(b.endsAt),
      capacity: Number(b.capacity),
    });
  });