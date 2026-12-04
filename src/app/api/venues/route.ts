import { handle, getActor, readJson } from "@/lib/api";
import { venueService } from "@/lib/container";

export const dynamic = "force-dynamic";
export const GET = () => handle(async () => { await getActor(); return venueService.list(); });
export const POST = (req: Request) =>
  handle(async () => {
    const actor = await getActor();
    const b = await readJson<any>(req);
    return venueService.create(actor, { name: b.name, type: b.type, capacity: Number(b.capacity), location: b.location });
  }, 201);
