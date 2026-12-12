"use client";

import { useId, useState } from "react";

/** Phone-only (< 640 px) disclosure. At >= 640 px it renders as display:contents with its button hidden;
    folded content stays in the DOM for SEO and progressive enhancement. */
export default function PhoneFold({
  moreLabel,
  lessLabel = "Show fewer",
  children,
}: {
  moreLabel: string;
  lessLabel?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="phone-fold" data-open={open || undefined}>
      <div id={id} className="phone-fold-region">
        {children}
      </div>
      <button
        type="button"
        className="phone-fold-btn"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{open ? lessLabel : moreLabel}</span>
        <span className="phone-fold-sign" aria-hidden="true">{open ? "\u2212" : "+"}</span>
      </button>
    </div>
  );
}
