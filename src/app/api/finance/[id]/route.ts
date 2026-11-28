import { requireEmployee } from "@/server/auth";
import { deleteFinanceEntry } from "@/server/finance";
import { jsonError, jsonOk } from "@/server/http";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireEmployee();
    const { id } = await params;
    const row = await deleteFinanceEntry(actor, id);
    return jsonOk(row);
  } catch (error) {
    return jsonError(error);
  }
}
