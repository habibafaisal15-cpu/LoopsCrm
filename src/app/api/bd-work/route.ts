import { requireEmployee } from "@/server/auth";
import { logBdWork } from "@/server/bdwork";
import { jsonError, jsonOk } from "@/server/http";

export async function POST(request: Request) {
  try {
    const actor = await requireEmployee();
    const item = await logBdWork(actor, await request.json());
    return jsonOk({ work: item }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
