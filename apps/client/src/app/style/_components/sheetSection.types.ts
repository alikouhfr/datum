import type { PropsWithChildren } from "react";

export type SheetSectionProps = PropsWithChildren<{
  id: string;
  title: string;
  note: string;
}>;
