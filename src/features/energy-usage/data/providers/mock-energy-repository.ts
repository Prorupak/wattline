import type { Account, AccountId } from "@/features/accounts/domain/account";
import { includesDate, type DateRange } from "@/lib/dates/date-range";
import type { EnergyDataset } from "@/mocks/fixtures/demo-dataset";
import type { EnergyReading } from "../../domain/schemas/energy-reading";
import type { EnergyRepository } from "../repositories/energy-repository";

export class MockEnergyRepository implements EnergyRepository {
  constructor(private readonly dataset: EnergyDataset) {}

  getAccounts(): Promise<readonly Account[]> {
    return Promise.resolve(this.dataset.map(({ account }) => account));
  }

  getAccount(accountId: AccountId): Promise<Account | null> {
    return Promise.resolve(this.find(accountId)?.account ?? null);
  }

  getReadings(
    accountId: AccountId,
    range: DateRange,
  ): Promise<readonly EnergyReading[]> {
    const readings = this.find(accountId)?.readings ?? [];
    return Promise.resolve(
      readings.filter((reading) => includesDate(range, reading.date)),
    );
  }

  private find(accountId: AccountId): EnergyDataset[number] | undefined {
    return this.dataset.find(({ account }) => account.id === accountId);
  }
}
