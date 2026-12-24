export type SignedReadUrl = {
  key: string;
  url: string;
  expiresAt: number;
};

export type StoredFile = {
  key: string;
  sizeBytes: number;
  contentType: string;
};

export type StoredFileContent = {
  data: Uint8Array;
  contentType: string;
};

// Private object store for model files and stills. Keys are paths ("models/D-1042/r3/model.glb");
// reads always go through a signed token so no bucket URL ever reaches the browser.
export type FileStorage = {
  put: (key: string, data: Uint8Array, contentType: string) => Promise<StoredFile>;
  get: (key: string) => Promise<StoredFileContent | null>;
  size: (key: string) => Promise<number | null>;
  remove: (key: string) => Promise<void>;
  signRead: (key: string, ttlSeconds?: number) => SignedReadUrl;
  verifyRead: (key: string, exp: string | null, sig: string | null) => boolean;
};
