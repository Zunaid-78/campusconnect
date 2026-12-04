import { handle, readJson } from "@/lib/api";
import { authService } from "@/lib/container";

export const POST = (req: Request) =>
  handle(async () => authService.register(await readJson(req)), 201);
