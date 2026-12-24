import { describe, expect, it } from "vitest";
import { createInlineJobQueue } from "./inline-job-queue";

describe("inline job queue", () => {
  it("queues jobs and drains them in order through the registered handlers", async () => {
    const ran: string[] = [];
    const queue = createInlineJobQueue({
      "model.process": async (payload) => {
        ran.push(payload["ref"] ?? "missing");
      },
    });

    const first = await queue.enqueue("model.process", { ref: "D-1042" });
    await queue.enqueue("model.process", { ref: "D-1039" });
    expect(first.id).toBe("job-1");
    expect(queue.pending()).toBe(2);

    expect(await queue.drain()).toBe(2);
    expect(ran).toEqual(["D-1042", "D-1039"]);
    expect(queue.pending()).toBe(0);
    expect(await queue.drain()).toBe(0);
  });

  it("fails loudly when a job has no handler instead of dropping it", async () => {
    const queue = createInlineJobQueue({});
    await queue.enqueue("model.process", { ref: "D-1042" });
    await expect(queue.drain()).rejects.toThrow(/No handler registered for job model.process/);
  });
});
