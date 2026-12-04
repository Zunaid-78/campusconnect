import { handle, getActor, readJson } from "@/lib/api";
import { bookingService } from "@/lib/container";

export const POST = (req: Request, { params }: { params: { id: string } }) =>
  handle(async () => {
    const b = await readJson<{ verdict: "APPROVED" | "REJECTED"; reason?: string }>(req);
    return bookingService.decide(await getActor(), params.id, b.verdict, b.reason);
  });
