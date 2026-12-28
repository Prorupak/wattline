import { connection } from "next/server";
import { energyApi } from "@/server/composition";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ accountId: string }> },
) {
  await connection();
  return energyApi.getAccount(await params);
}
