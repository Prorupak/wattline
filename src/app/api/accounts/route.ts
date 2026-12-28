import { connection } from "next/server";
import { energyApi } from "@/server/composition";

export async function GET() {
  await connection();
  return energyApi.listAccounts();
}
