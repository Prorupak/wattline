import { z } from "zod";
import {
  accountSchema,
  type Account,
  type AccountId,
} from "@/features/accounts/domain/account";
import {
  DataProviderError,
  type EnergyRepository,
} from "@/features/energy-usage/data/repositories/energy-repository";
import {
  energyReadingSchema,
  type EnergyReading,
} from "@/features/energy-usage/domain/schemas/energy-reading";
import { includesDate, type DateRange } from "@/lib/dates/date-range";

const documentSchema = z.array(
  z.object({ account: accountSchema, readings: z.array(energyReadingSchema) }),
);

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new DataProviderError("The provider returned malformed JSON.", {
      cause,
    });
  }
}

/** Stands in for a remote provider: untrusted text in, domain models out. */
export class JsonEnergyRepository implements EnergyRepository {
  constructor(private readonly loadText: () => Promise<string>) {}

  async getAccounts(): Promise<readonly Account[]> {
    return (await this.load()).map(({ account }) => account);
  }

  async getAccount(accountId: AccountId): Promise<Account | null> {
    const accounts = await this.getAccounts();
    return accounts.find(({ id }) => id === accountId) ?? null;
  }

  async getReadings(
    accountId: AccountId,
    range: DateRange,
  ): Promise<readonly EnergyReading[]> {
    const document = await this.load();
    return document
      .flatMap(({ readings }) => readings)
      .filter(
        (reading) =>
          reading.accountId === accountId && includesDate(range, reading.date),
      )
      .sort((a, b) => (a.date < b.date ? -1 : 1));
  }

  private async load(): Promise<z.infer<typeof documentSchema>> {
    const parsed = documentSchema.safeParse(parseJson(await this.loadText()));
    if (!parsed.success) {
      throw new DataProviderError("The provider returned invalid data.", {
        cause: parsed.error,
      });
    }
    return parsed.data;
  }
}
