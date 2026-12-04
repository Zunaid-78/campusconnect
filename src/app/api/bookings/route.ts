import { handle, getActor, readJson } from "@/lib/api";
import { bookingService } from "@/lib/container";

export const dynamic = "force-dynamic";
export const GET = () => handle(async () => bookingService.list(await getActor()));
export const POST = (req: Request) =>
  handle(async () => bookingService.request(await getActor(), await readJson(req)), 201);
