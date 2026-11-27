import { requireEmployee } from "@/server/auth";
import { jsonError, jsonOk } from "@/server/http";
import { markAttendance } from "@/server/hr";

export async function POST(request: Request) {
  try {
    const actor = await requireEmployee();
    const row = await markAttendance(actor, await request.json());
    return jsonOk({ attendance: row }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
