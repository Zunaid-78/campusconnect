import { handle, getActor } from "@/lib/api";
import { analyticsService } from "@/lib/container";

export const dynamic = "force-dynamic";
export const GET = () => handle(async () => analyticsService.overview(await getActor()));
