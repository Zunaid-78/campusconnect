import { handle, getActor, readJson } from "@/lib/api";
import { eventService } from "@/lib/container";

export const dynamic = "force-dynamic";

export const GET = (req: Request) =>
  handle(async () => {
    const actor = await getActor();
    const scope = (new URL(req.url).searchParams.get("scope") ?? "published") as "published" | "mine" | "all";
    return eventService.listFor(actor, scope);
  });

export const POST = (req: Request) =>
  handle(async () => {
    const actor = await getActor();
    const b = await readJson<any>(req);
    return eventService.create(actor, {
      title: b.title, description: b.description,
      startsAt: new Date(b.startsAt), endsAt: new Date(b.endsAt), capacity: Number(b.capacity),
    });
  }, 201);
