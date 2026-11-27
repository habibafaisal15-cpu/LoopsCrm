import { requireEmployee } from "@/server/auth";
import { jsonError, jsonOk } from "@/server/http";
import { requestLeave } from "@/server/hr";

export async function POST(request: Request) {
  try {
    const actor = await requireEmployee();
    const row = await requestLeave(actor, await request.json());
    return jsonOk({ leave: row }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
