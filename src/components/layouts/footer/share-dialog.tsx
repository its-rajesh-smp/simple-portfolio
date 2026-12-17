"use client";

import { defaultLinkTemplate, defaultTemplate, renderReferral } from "@/data/portfolio";
import { track } from "@/lib/analytics";
import { Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const linkKey = "portfolio.referralLink.v1";
const templateKey = "portfolio.referralTemplate.v1";

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * Hidden referral-email dialog (no visible trigger, nothing in the SSR HTML beyond an empty <dialog>):
 * Press Ctrl+Shift+K or hold Shift+S+D to open it and copy the link and cover email.
 */
export function ShareDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [inputs, setInputs] = useState(new Map<string, string>());
  const [link, setLink] = useState(defaultLinkTemplate);
  // Hand edits to the email win over the template until "Reset to template".
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [template, setTemplate] = useState(defaultTemplate);
  const [status, setStatus] = useState("");
  const { fields, portfolioUrl, utmSource, email: preview } = renderReferral(template, link, inputs);
  const email = emailDraft ?? preview;

  function updateTemplate(value: string, url = link) {
    setTemplate(value);
    setLink(url);
    try {
      localStorage.setItem(templateKey, value);
      localStorage.setItem(linkKey, url);
      setStatus("Saved in this browser");
    } catch {
      setStatus("Storage unavailable. Changes are temporary.");
    }
  }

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
        if (dialogRef.current?.open) return;
        try {
          setLink(localStorage.getItem(linkKey) ?? defaultLinkTemplate);
          setTemplate(localStorage.getItem(templateKey) ?? defaultTemplate);
          setStatus("");
        } catch {
          setStatus("Storage unavailable. Changes are temporary.");
        }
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
            {fields.map((key, index) => (
              <Field
                key={key}
                label={key}
                value={inputs.get(key) ?? ""}
                onChange={(value) => setInputs((previous) => new Map(previous).set(key, value))}
                autoFocus={index === 0}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <code className="bg-surface-subtle border-line text-content-secondary min-w-0 flex-1 truncate rounded-md border px-2.5 py-2 text-xs">{portfolioUrl}</code>
            <CopyButton text={portfolioUrl} onCopy={() => track("Share Link Copied", { utm_source: utmSource })}>
              Copy link
            </CopyButton>
          </div>

          <details className="border-line rounded-lg border p-3 text-xs">
            <summary className="cursor-pointer font-medium">Edit reusable template</summary>
            <p className="text-content-muted my-2 leading-5">
              Type {"{{role}}"} or any variable using letters, numbers, underscores or hyphens in either template to create a field. Both templates save automatically in this browser.
            </p>
            <Field label="Portfolio link template" value={link} onChange={(value) => updateTemplate(template, value)} />
            <p className="mt-3 leading-5">Email template ? automatic values</p>
            <code className="block leading-5">{"{{years}} {{resumeUrl}} {{portfolioUrl}} {{utmSource}}"}</code>
            <textarea
              aria-label="Reusable referral template"
              value={template}
              onChange={(event) => updateTemplate(event.target.value)}
              rows={10}
              className="bg-surface-subtle border-line-strong my-2 w-full resize-y rounded-md border p-3 leading-relaxed"
            />
            <div className="flex items-center justify-between gap-2">
              <span role="status">{status}</span>
              <button
                type="button"
                className="shrink-0 underline"
                onClick={() => {
                  if (window.confirm("Restore both default templates?")) updateTemplate(defaultTemplate, defaultLinkTemplate);
                }}
              >
                Restore default
              </button>
            </div>
          </details>

          <span className="text-xs font-medium">Email preview (edits here apply only to this draft)</span>
          <textarea
            value={email}
            onChange={(event) => setEmailDraft(event.target.value)}
            rows={13}
            aria-label="Email"
            className="bg-surface-subtle border-line-strong text-content focus:border-line-bold w-full resize-y rounded-md border p-3 text-xs leading-relaxed outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-content-muted text-xs">
              {emailDraft !== null && "Edited — reset to see template and field changes."}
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
    <label className="flex min-w-0 flex-col gap-1.5 text-xs wrap-anywhere">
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
