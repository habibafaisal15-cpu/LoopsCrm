import { db } from "./db";
import { logActivity } from "./crm";
import { nextId } from "./seed";
import { asBdWork } from "./serialize";
import { BD_PLATFORMS, type BdPlatform, type Employee } from "@/data/types";

export async function logBdWork(
  actor: Employee,
  input: {
    platform: BdPlatform;
    title: string;
    details?: string;
    workedAt?: string;
  },
) {
  if (actor.role !== "sales" && actor.role !== "admin") {
    throw new Error("Only a BD or admin can log Upwork and LinkedIn work");
  }
  const platform = BD_PLATFORMS.find((item) => item.id === input.platform)?.id;
  if (!platform) throw new Error("Pick Upwork or LinkedIn");
  if (!input.title?.trim()) throw new Error("Enter what you did");

  const row = await db.bdWork.create({
    data: {
      id: nextId("bd"),
      platform,
      title: input.title.trim(),
      details: input.details?.trim() || "",
      workedAt: input.workedAt ? new Date(input.workedAt) : new Date(),
      ownerId: actor.id,
    },
  });

  await logActivity({
    type: "work",
    text: `${actor.greetingName} logged ${platform} work — ${input.title.trim()}`,
    detail: input.details?.trim() || undefined,
    ownerId: actor.id,
  });

  return asBdWork(row);
}
