"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const LABELS = { idle: "Copy address", copied: "Copied", failed: "Copying is blocked" };

export default function CopyAddress({ address }: { address: string }) {
  const [state, setState] = useState<keyof typeof LABELS>("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2500);
  };

  return (
    <button type="button" className="btn btn-line" onClick={copy}>
      {state === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
      <span aria-live="polite">{LABELS[state]}</span>
    </button>
  );
}
