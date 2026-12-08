"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

export type ActionState = { ok?: string; error?: string; at?: number } | null;
type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  id,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  id?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className} id={id}>
      {children}
      <FormMessage state={state} />
    </form>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    setVisible(true);
    if (state?.ok) {
      const t = setTimeout(() => setVisible(false), 4000);
      return () => clearTimeout(t);
    }
  }, [state]);
  if (!state || !visible || (!state.ok && !state.error)) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={cn("mt-4 px-4 py-3 text-[13px]", state.error ? "bg-red-50 text-red-800" : "bg-[#eef7f0] text-[#245c30]")}
    >
      {state.error ?? state.ok}
    </p>
  );
}

export function Submit({ children, className, variant = "primary", name, value }: { children: React.ReactNode; className?: string; variant?: "primary" | "dark" | "outline" | "danger"; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  const v = {
    primary: "btn-primary",
    dark: "btn-dark",
    outline: "btn-outline",
    danger: "btn bg-red-700 text-white hover:bg-red-800",
  }[variant];
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={cn(v, "h-11 px-6 text-[11px]", className)}>
      {pending ? "Saving…" : children}
    </button>
  );
}

/** Two-step destructive action: the admin must type the confirmation word. */
export function ConfirmDelete({
  action,
  hidden,
  label = "Delete",
  title,
  description,
  confirmWord = "DELETE",
}: {
  action: Action;
  hidden: Record<string, string | number>;
  label?: string;
  title: string;
  description: string;
  confirmWord?: string;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [state, formAction] = useActionState(action, null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn h-10 px-4 text-[11px] border border-red-300 text-red-700 hover:bg-red-50">
        {label}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <form action={formAction} className="relative w-full max-w-md bg-white p-7" role="alertdialog" aria-labelledby="cd-title">
            {Object.entries(hidden).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <h2 id="cd-title" className="font-serif text-2xl">{title}</h2>
            <p className="mt-3 text-[14px] text-muted">{description}</p>
            <label className="label mt-6" htmlFor="confirm-word">
              Type <strong className="text-ink">{confirmWord}</strong> to confirm
            </label>
            <input id="confirm-word" name="confirm" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            <FormMessage state={state} />
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="btn-outline h-11 px-5 text-[11px]" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button disabled={typed !== confirmWord} className="btn h-11 px-5 text-[11px] bg-red-700 text-white hover:bg-red-800">
                Permanently delete
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[12px] text-muted">{hint}</span> : null}
    </label>
  );
}
