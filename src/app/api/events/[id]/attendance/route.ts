import { handle, getActor, readJson } from "@/lib/api";
import { registrationService } from "@/lib/container";

export const POST = (req: Request, { params }: { params: { id: string } }) =>
  handle(async () => {
    const { userId } = await readJson<{ userId: string }>(req);
    return registrationService.markAttendance(await getActor(), params.id, userId);
  });
