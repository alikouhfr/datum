export type SmsProvider = {
  send: (phone: string, message: string) => Promise<void>;
};
