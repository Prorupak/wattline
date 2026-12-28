import type { OutOfCoverage } from "@/lib/dates/range-selection";
import type { Result } from "@/lib/result";
import type {
  AccountNotFound,
  UsageError,
  UsageReport,
} from "./energy-usage-service";

export type ResolvedUsageViewState =
  | { status: "success"; report: UsageReport }
  | { status: "partial"; report: UsageReport }
  | { status: "empty"; report: UsageReport }
  | ({ status: "not-found" } & Pick<AccountNotFound, "accountId">)
  | ({ status: "out-of-coverage" } & Pick<
      OutOfCoverage,
      "requested" | "coverage"
    >)
  | { status: "provider-failure" };

export type UsageViewState =
  | ResolvedUsageViewState
  | { status: "loading" }
  | { status: "validation-failure"; messages: readonly string[] };

export function toUsageViewState(
  result: Result<UsageReport, UsageError>,
): ResolvedUsageViewState {
  if (!result.ok) {
    const { error } = result;
    switch (error.kind) {
      case "account-not-found":
        return { status: "not-found", accountId: error.accountId };
      case "out-of-coverage":
        return {
          status: "out-of-coverage",
          requested: error.requested,
          coverage: error.coverage,
        };
      case "provider-failure":
        return { status: "provider-failure" };
    }
  }
  const report = result.value;
  if (report.summary.usage.kind === "no-data") {
    return { status: "empty", report };
  }
  return {
    status: report.summary.missingDays > 0 ? "partial" : "success",
    report,
  };
}
