import { fork } from "node:child_process";

type Limits = { timeMs: number; memoryMb: number };

/** The process used too much. What it was working on is not worth another try. */
export class ProcessLimitError extends Error {
  override name = "ProcessLimitError";
}

/** How V8 ends a process without memory, as a signal or as an exit code. */
const isOutOfMemory = (code: number | null, signal: string | null): boolean =>
  signal === "SIGABRT" || code === 134;

/**
 * Runs a file in a process of its own, sends it the input and returns its first
 * message. JavaScript that never pauses can only be stopped from outside. A thread
 * would not do: one that runs out of memory can take the whole process with it.
 */
export function runInProcess(
  file: URL,
  input: string,
  { timeMs, memoryMb }: Limits,
): Promise<unknown> {
  // Production runs what was built. Development and tests run the source.
  const loader = file.pathname.endsWith(".ts") ? ["--import", "tsx"] : [];
  const child = fork(file, {
    execArgv: [`--max-old-space-size=${memoryMb}`, ...loader],
    serialization: "advanced",
  });

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new ProcessLimitError(`Stopped after ${timeMs} ms`));
      child.kill("SIGKILL");
    }, timeMs);

    child.once("message", (message) => {
      resolve(message);
      child.kill("SIGKILL");
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      // Without any effect if there is a result already.
      reject(
        isOutOfMemory(code, signal)
          ? new ProcessLimitError(`Needed more than ${memoryMb} MB`)
          : new Error(`The process ended with ${signal ?? code}`),
      );
    });
    child.send(input, (error) => {
      if (error) reject(error);
    });
  });
}
