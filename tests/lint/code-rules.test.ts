import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();
const EXISTING_FILE = "src/app/layout.tsx";

async function violations(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(
    (message) => message.ruleId ?? message.message,
  );
}

// The first case loads the type checker, which can outlast the default timeout.
describe("type-safety lint rules", { timeout: 30_000 }, () => {
  it.each([
    [
      "explicit any",
      "export const x: any = 1;\n",
      "@typescript-eslint/no-explicit-any",
    ],
    [
      "type assertions",
      "export const x = JSON.stringify(1) as unknown;\n",
      "@typescript-eslint/consistent-type-assertions",
    ],
    [
      "non-null assertions",
      "export const f = (a: string | null) => a!;\n",
      "@typescript-eslint/no-non-null-assertion",
    ],
    [
      "ts comments",
      "// @ts-expect-error reason given\nexport const x: number = '';\n",
      "@typescript-eslint/ban-ts-comment",
    ],
  ])("rejects %s", async (_name, code, rule) => {
    expect(await violations(code, EXISTING_FILE)).toContain(rule);
  });

  it("allows const assertions", async () => {
    expect(
      await violations("export const x = [1] as const;\n", EXISTING_FILE),
    ).toEqual([]);
  });
});

describe("domain import boundaries", () => {
  const DOMAIN_FILE = "src/features/energy-usage/domain/calculations/cost.ts";

  it.each(["react", "next/server", "recharts", "@/mocks/fixtures/accounts"])(
    "keeps %s out of domain code",
    async (specifier) => {
      const code = `export * from "${specifier}";\n`;
      expect(await violations(code, DOMAIN_FILE)).toContain(
        "no-restricted-imports",
      );
      expect(await violations(code, EXISTING_FILE)).not.toContain(
        "no-restricted-imports",
      );
    },
  );
});
