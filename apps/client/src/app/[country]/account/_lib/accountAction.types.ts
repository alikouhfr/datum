export type AccountFormState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

export type MergeFavoritesResult = {
  refs: string[];
};
