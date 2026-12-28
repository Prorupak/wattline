import type {
  EnergyUsageService,
  UsageError,
} from "@/features/energy-usage/services/energy-usage-service";
import { failure, success } from "./envelope";
import {
  parseAccountParams,
  parseUsageParams,
  type ParamIssue,
} from "./params";

function invalidParams(issues: ParamIssue[]): Response {
  return failure({
    code: "VALIDATION_ERROR",
    message: "One or more request parameters are invalid.",
    details: issues,
  });
}

function usageFailure(error: UsageError): Response {
  switch (error.kind) {
    case "account-not-found":
      return failure({
        code: "ACCOUNT_NOT_FOUND",
        message: `No account has the id "${error.accountId}".`,
      });
    case "out-of-coverage":
      return failure({
        code: "RANGE_OUT_OF_COVERAGE",
        message: `Data is available from ${error.coverage.from} to ${error.coverage.to}.`,
        details: { requested: error.requested, coverage: error.coverage },
      });
    case "provider-failure":
      console.error("Energy data provider failed", error.cause);
      return failure({
        code: "PROVIDER_FAILURE",
        message: "The energy data provider is unavailable. Try again later.",
      });
  }
}

/** The client gets a generic message. The error goes to the server log. */
async function guard(handle: () => Promise<Response>): Promise<Response> {
  try {
    return await handle();
  } catch (error) {
    console.error("Unexpected API error", error);
    return failure({
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    });
  }
}

export function createEnergyApi(service: EnergyUsageService) {
  return {
    listAccounts: () =>
      guard(async () => {
        const result = await service.listAccounts();
        return result.ok ? success(result.value) : usageFailure(result.error);
      }),

    getAccount: (params: { accountId: string }) =>
      guard(async () => {
        const parsed = parseAccountParams(params);
        if (!parsed.ok) return invalidParams(parsed.error);
        const result = await service.getAccount(parsed.value.accountId);
        return result.ok ? success(result.value) : usageFailure(result.error);
      }),

    getUsage: (query: URLSearchParams) =>
      guard(async () => {
        const parsed = parseUsageParams(query);
        if (!parsed.ok) return invalidParams(parsed.error);
        const { accountId, range } = parsed.value;
        const result = await service.getUsage(accountId, {
          kind: "custom",
          range,
        });
        return result.ok ? success(result.value) : usageFailure(result.error);
      }),
  };
}
