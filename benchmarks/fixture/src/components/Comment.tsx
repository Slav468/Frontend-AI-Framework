import type { FC } from "react";

// Seeded defect (task B8): the comment body reaches the page as raw markup.
export const Comment: FC<{ author: string; html: string }> = ({ author, html }) => {
  return (
    <div className="comment">
      <strong>{author}</strong>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
};
