import { tmpdir } from "node:os";
import { join } from "node:path";

export const FAILURE_FLAG = join(tmpdir(), "wattline-failure-mode");
