export type JobName = "model.process";

export type JobPayload = Record<string, string>;

export type JobHandler = (payload: JobPayload) => Promise<void>;

export type QueuedJob = {
  id: string;
  name: JobName;
  payload: JobPayload;
};

// The inline adapter runs handlers in the same process (CLI now, dashboard uploads in
// Phase 6); the Java service later swaps in a broker behind the same port.
export type JobQueue = {
  enqueue: (name: JobName, payload: JobPayload) => Promise<{ id: string }>;
  drain: () => Promise<number>;
  pending: () => number;
};
