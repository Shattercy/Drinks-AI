import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// The trace includes internal ranking details. Keep it out of public previews.
export default function PlaygroundLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return children;
}
