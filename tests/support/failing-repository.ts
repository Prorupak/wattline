import type { EnergyRepository } from "@/features/energy-usage/data/repositories/energy-repository";

/** Rejects every call with `error`. */
export function failingRepository(error: Error): EnergyRepository {
  const fail = () => Promise.reject(error);
  return { getAccounts: fail, getAccount: fail, getReadings: fail };
}
