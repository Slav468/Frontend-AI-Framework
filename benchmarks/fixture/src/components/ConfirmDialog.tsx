import type { FC } from "react";

// Seeded defect (task B6): the dialog is announced as ordinary page content —
// no role, no modal state, no link between the container and its heading.
export const ConfirmDialog: FC<{ title: string; body: string }> = ({ title, body }) => {
  return (
    <div className="dialog">
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
};
