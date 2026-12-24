import type { JobHandler, JobName, JobPayload, JobQueue, QueuedJob } from "../ports/job-queue";

export type JobHandlers = Partial<Record<JobName, JobHandler>>;

// In-process queue: enqueue records the job, drain runs the handlers in order and
// awaits each one. Good enough for the CLI and single-process uploads.
export const createInlineJobQueue = (handlers: JobHandlers): JobQueue => {
  const queue: QueuedJob[] = [];
  let counter = 0;

  return {
    enqueue: async (name: JobName, payload: JobPayload): Promise<{ id: string }> => {
      counter += 1;
      const job: QueuedJob = { id: `job-${counter}`, name, payload };
      queue.push(job);
      return { id: job.id };
    },

    drain: async (): Promise<number> => {
      let ran = 0;
      while (queue.length > 0) {
        const job = queue.shift();
        if (!job) break;
        const handler = handlers[job.name];
        if (!handler) throw new Error(`No handler registered for job ${job.name}`);
        await handler(job.payload);
        ran += 1;
      }
      return ran;
    },

    pending: (): number => queue.length,
  };
};
