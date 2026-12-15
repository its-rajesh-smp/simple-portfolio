"use client";

import { referralEmail, sharePortfolioUrl } from "@/data/portfolio";
import { track } from "@/lib/analytics";
import { Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * Hidden referral-email dialog (no visible trigger, nothing in the SSR HTML beyond an empty <dialog>):
 * Press Ctrl+Shift+K or hold Shift+S+D to open it and copy the link and cover email.
 */
export function ShareDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [utmSource, setUtmSource] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");

  const portfolioUrl = sharePortfolioUrl(utmSource);
  // Hand edits to the email win over the template until "Reset to template".
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const email = emailDraft ?? referralEmail({ name, company, portfolioUrl });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Also support a shortcut that only needs one letter key at a time.
  useEffect(() => {
    const pressed = new Set<string>();
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.repeat || event.altKey || event.metaKey) return;
      pressed.add(event.code);
      const shortcut = event.ctrlKey ? event.code === "KeyK" : pressed.has("KeyS") && pressed.has("KeyD");
      if (event.shiftKey && shortcut) {
        event.preventDefault();
        pressed.clear();
        setOpen(true);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => pressed.delete(event.code);
    const reset = () => pressed.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", reset);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={() => setOpen(false)}
      // Clicking the backdrop (the dialog element itself, outside the panel) closes it.
      onClick={(event) => event.target === event.currentTarget && setOpen(false)}
      className="bg-surface text-content border-line m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border p-0 shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Referral email</h2>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="text-content-muted hover:text-content p-1">
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Recipient name" value={name} onChange={setName} placeholder="Shreeya" autoFocus />
            <Field label="Company (optional)" value={company} onChange={setCompany} placeholder="your company" />
          </div>
          <Field label="UTM source" value={utmSource} onChange={setUtmSource} placeholder="e.g. linkedin, Swayam-Yadav" />

          <div className="flex items-center gap-2">
            <code className="bg-surface-subtle border-line text-content-secondary min-w-0 flex-1 truncate rounded-md border px-2.5 py-2 text-xs">{portfolioUrl}</code>
            <CopyButton text={portfolioUrl} onCopy={() => track("Share Link Copied", { utm_source: utmSource })}>
              Copy link
            </CopyButton>
          </div>

          <textarea
            value={email}
            onChange={(event) => setEmailDraft(event.target.value)}
            rows={13}
            aria-label="Email"
            className="bg-surface-subtle border-line-strong text-content focus:border-line-bold w-full resize-y rounded-md border p-3 text-xs leading-relaxed outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-content-muted text-xs">
              {emailDraft !== null && "Edited — name, company and UTM changes no longer update the email."}
            </span>
            <div className="flex gap-2">
              {emailDraft !== null && (
                <button
                  type="button"
                  onClick={() => setEmailDraft(null)}
                  className="btn-chunky border-line-strong shrink-0 rounded-md border px-2.5 py-1.5 text-xs whitespace-nowrap"
                >
                  Reset to template
                </button>
              )}
              <CopyButton text={email}>Copy email</CopyButton>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs">
      <span className="text-content-secondary">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="bg-surface border-line-strong placeholder:text-content-subtle focus:border-line-bold rounded-md border px-2.5 py-2 text-sm outline-none"
      />
    </label>
  );
}

function CopyButton({ text, children, className, onCopy }: { text: string; children: ReactNode; className?: string; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    onCopy?.();
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`btn-chunky border-line-strong flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs whitespace-nowrap ${className ?? ""}`}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : children}
    </button>
  );
}
