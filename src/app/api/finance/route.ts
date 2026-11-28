import { requireEmployee } from "@/server/auth";
import { addFinanceEntry } from "@/server/finance";
import { jsonError, jsonOk } from "@/server/http";

export async function POST(request: Request) {
  try {
    const actor = await requireEmployee();
    const row = await addFinanceEntry(actor, await request.json());
    return jsonOk({ finance: row }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
