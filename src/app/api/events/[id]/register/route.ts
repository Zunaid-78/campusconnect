import { handle, getActor } from "@/lib/api";
import { registrationService } from "@/lib/container";

type Ctx = { params: { id: string } };
export const POST = (_: Request, { params }: Ctx) => handle(async () => registrationService.register(await getActor(), params.id), 201);
export const DELETE = (_: Request, { params }: Ctx) => handle(async () => registrationService.cancel(await getActor(), params.id));
