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

/** The last path segment of an issue is always the parameter's public name. */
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
  const parsed = usageParamsSchema.safeParse({
    accountId: query.get("accountId"),
    range: { from: query.get("from"), to: query.get("to") },
  });
  return parsed.success ? ok(parsed.data) : err(toParamIssues(parsed.error));
}
