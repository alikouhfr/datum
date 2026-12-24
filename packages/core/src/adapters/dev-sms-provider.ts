import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { SmsProvider } from "../ports/sms-provider";

export type DevSmsProviderOptions = {
  logPath?: string;
  now?: () => Date;
  logger?: (line: string) => void;
};

// Development SMS provider: prints the message (with the OTP code) and appends it to a log
// file so local QA and e2e can read the code. Replace with a real gateway behind the same port.
export const createDevSmsProvider = ({ logPath, now = () => new Date(), logger = console.log }: DevSmsProviderOptions = {}): SmsProvider => ({
  send: async (phone, message) => {
    const line = `${now().toISOString()} ${phone} ${message}`;
    logger(`[sms:dev] ${line}`);
    if (logPath) {
      await mkdir(dirname(logPath), { recursive: true });
      await appendFile(logPath, `${line}\n`, "utf8");
    }
  },
});
