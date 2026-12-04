import { handle, getActor } from "@/lib/api";
import { registrationService } from "@/lib/container";

export const dynamic = "force-dynamic";
export const GET = () => handle(async () => registrationService.listMine(await getActor()));
