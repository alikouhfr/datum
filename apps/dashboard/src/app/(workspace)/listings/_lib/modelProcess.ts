import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";

const run = promisify(execFile);

export type ModelProcessOutcome = {
  detail: string;
};

// Runs the Phase 4 model CLI (which drives the inline job queue) as a child process against
// the uploaded GLB on disk. Exit code 1 is a normal FAILED outcome (the CLI still wrote the
// row); the caller re-reads the model status to tell the difference from a crash.
export const runModelProcess = async (sourcePath: string, ref: string, replace: boolean): Promise<ModelProcessOutcome> => {
  const repoRoot = resolve(process.cwd(), "../..");
  const script = resolve(repoRoot, "scripts/model-process.ts");
  const args = [script, sourcePath, "--ref", ref, ...(replace ? ["--replace"] : [])];
  try {
    const result = await run("bun", args, { cwd: repoRoot, timeout: 150_000, maxBuffer: 8 * 1024 * 1024 });
    return { detail: result.stdout.trim().split("\n").slice(-1)[0] ?? "" };
  } catch (error) {
    const failure = error as { stdout?: string; stderr?: string; message?: string };
    return {
      detail: `${failure.stderr ?? ""} ${failure.stdout ?? ""} ${failure.message ?? ""}`.trim().slice(-400),
    };
  }
};
