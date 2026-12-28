import type { Account, AccountId } from "@/features/accounts/domain/account";
import type { DateRange } from "@/lib/dates/date-range";
import type { EnergyReading } from "../../domain/schemas/energy-reading";

/**
 * The only data access contract. Every method rejects with `DataProviderError`
 * when the source fails or returns data that does not match the domain schemas.
 */
export interface EnergyRepository {
  getAccounts(): Promise<readonly Account[]>;
  /** Null when no account has this id. */
  getAccount(accountId: AccountId): Promise<Account | null>;
  /**
   * Readings of this account only, with both ends of the range included, in
   * ascending date order and at most one per date. Days without a record may be
   * left out. An unknown account has no readings.
   */
  getReadings(
    accountId: AccountId,
    range: DateRange,
  ): Promise<readonly EnergyReading[]>;
}

export class DataProviderError extends Error {
  override readonly name = "DataProviderError";
}
