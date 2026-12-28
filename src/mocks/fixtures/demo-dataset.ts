import type { Account } from "@/features/accounts/domain/account";
import type { EnergyReading } from "@/features/energy-usage/domain/schemas/energy-reading";
import { generateReadings } from "../generators/readings";
import { commercialAccount, residentialAccount } from "./accounts";
import {
  commercialEvents,
  commercialProfile,
  residentialEvents,
  residentialProfile,
} from "./usage-profiles";

export type EnergyDataset = readonly {
  account: Account;
  readings: readonly EnergyReading[];
}[];

export function createDemoDataset(): EnergyDataset {
  return [
    {
      account: residentialAccount,
      readings: generateReadings(
        residentialAccount,
        residentialProfile,
        residentialEvents,
      ),
    },
    {
      account: commercialAccount,
      readings: generateReadings(
        commercialAccount,
        commercialProfile,
        commercialEvents,
      ),
    },
  ];
}
