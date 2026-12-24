import type { PropsWithChildren } from "react";

export type SwatchProps = PropsWithChildren<{
  label: string;
  hex: string;
  role: string;
  bg: string;
  fg: string;
  border?: string;
}>;
