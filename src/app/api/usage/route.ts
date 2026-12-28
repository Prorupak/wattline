import { connection } from "next/server";
import { energyApi } from "@/server/composition";

export async function GET(request: Request) {
  await connection();
  return energyApi.getUsage(new URL(request.url).searchParams);
}
