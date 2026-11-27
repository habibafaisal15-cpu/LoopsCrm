import { requireEmployee } from "@/server/auth";
import { jsonError, jsonOk } from "@/server/http";
import { reviewLeave } from "@/server/hr";
import type { LeaveStatus } from "@/data/types";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireEmployee();
    const { id } = await params;
    const body = (await request.json()) as { status: Exclude<LeaveStatus, "pending">; reviewNote?: string };
    const row = await reviewLeave(actor, id, body);
    return jsonOk({ leave: row });
  } catch (error) {
    return jsonError(error);
  }
}
