export type ClientUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  locale: string;
};

export type ClientOtpRecord = {
  id: string;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
};

export type SavedSearchRow = {
  id: string;
  label: string;
  query: string;
  createdAt: Date;
};

export type ClientInquiryRow = {
  id: string;
  propertyRef: string;
  streetAddress: string;
  status: string;
  replyNote: string | null;
  repliedAt: Date | null;
  createdAt: Date;
};

export type ClientAccountRepository = {
  createOtp: (input: { phone: string; codeHash: string; expiresAt: Date }) => Promise<void>;
  latestOtp: (phone: string) => Promise<ClientOtpRecord | null>;
  incrementOtpAttempts: (id: string) => Promise<void>;
  consumeOtp: (id: string) => Promise<void>;
  findOrCreateClient: (phone: string) => Promise<ClientUser>;
  favoriteRefs: (userId: string, countryId: string) => Promise<string[]>;
  mergeFavorites: (userId: string, countryId: string, refs: string[]) => Promise<string[]>;
  removeFavorite: (userId: string, countryId: string, ref: string) => Promise<boolean>;
  savedSearches: (userId: string) => Promise<SavedSearchRow[]>;
  addSavedSearch: (userId: string, label: string, query: string) => Promise<{ id: string }>;
  removeSavedSearch: (userId: string, id: string) => Promise<boolean>;
  inquiryHistory: (phone: string) => Promise<ClientInquiryRow[]>;
};
