import { handle, getActor } from "@/lib/api";
import { notificationRepo } from "@/lib/container";

export const dynamic = "force-dynamic";
export const GET = () => handle(async () => notificationRepo.listForUser((await getActor()).id));
