import { handle, getActor } from "@/lib/api";
import { registrationService } from "@/lib/container";

export const dynamic = "force-dynamic";
export const GET = (_: Request, { params }: { params: { id: string } }) =>
  handle(async () => registrationService.listForEvent(await getActor(), params.id));
