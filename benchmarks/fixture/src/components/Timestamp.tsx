import type { FC } from "react";

// Seeded defect (task B10): the clock is read during render, so the string the
// server prints and the string the browser prints differ.
export const Timestamp: FC = () => {
  return <time>{new Date().toISOString()}</time>;
};
