import { z } from "zod";
import {
  accountIdSchema,
  type AccountId,
} from "@/features/accounts/domain/account";
import { dateRangeSchema, type DateRange } from "@/lib/dates/date-range";
import { err, ok, type Result } from "@/lib/result";

export type ParamIssue = { parameter: string; message: string };

const accountParamsSchema = z.object({ accountId: accountIdSchema });

const usageParamsSchema = z.object({
  accountId: accountIdSchema,
  range: dateRangeSchema,
});

function toParamIssues(error: z.ZodError): ParamIssue[] {
  return error.issues.map(({ path, message }) => ({
    parameter: String(path.at(-1)),
    message,
  }));
}

export function parseAccountParams(params: {
  accountId: string;
}): Result<{ accountId: AccountId }, ParamIssue[]> {
  const parsed = accountParamsSchema.safeParse(params);
  return parsed.success ? ok(parsed.data) : err(toParamIssues(parsed.error));
}

export function parseUsageParams(
  query: URLSearchParams,
): Result<{ accountId: AccountId; range: DateRange }, ParamIssue[]> {
  // A repeated parameter stays a list, which no schema accepts.
  const read = (name: string) => {
    const values = query.getAll(name);
    return values.length > 1 ? values : (values[0] ?? null);
  };
  const parsed = usageParamsSchema.safeParse({
    accountId: read("accountId"),
    range: { from: read("from"), to: read("to") },
  });
  return parsed.success ? ok(parsed.data) : err(toParamIssues(parsed.error));
}
