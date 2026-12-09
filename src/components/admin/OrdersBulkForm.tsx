"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { FormMessage, type ActionState } from "./forms";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

function Apply() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary h-9 px-4 text-[10px]">
      {pending ? "Updating…" : "Apply"}
    </button>
  );
}

/**
 * Wraps the orders table: ticking rows (checkboxes named "ids") shows a bar to
 * move them all to the next status at once. The "all" checkbox ticks every row.
 */
export function OrdersBulkForm({ action, children }: { action: Action; children: React.ReactNode }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const [count, setCount] = useState(0);

  const boxes = () => [...(ref.current?.querySelectorAll<HTMLInputElement>('input[name="ids"]') ?? [])];
  const recount = () => {
    const all = boxes();
    const n = all.filter((b) => b.checked).length;
    setCount(n);
    const master = ref.current?.querySelector<HTMLInputElement>('input[name="all"]');
    if (master) {
      master.checked = n > 0 && n === all.length;
      master.indeterminate = n > 0 && n < all.length;
    }
  };

  useEffect(() => {
    if (state?.ok) {
      boxes().forEach((b) => (b.checked = false));
      recount();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form
      ref={ref}
      action={formAction}
      onChange={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        if (t.name === "all") boxes().forEach((b) => (b.checked = t.checked));
        recount();
      }}
    >
      <FormMessage state={state} />
      <div className={`sticky top-0 z-20 mb-3 flex flex-wrap items-center gap-3 border border-ink bg-white px-4 py-2.5 text-[13px] ${count ? "" : "hidden"}`} role="region" aria-label="Bulk actions">
        <span className="font-medium">{count} selected</span>
        <label className="flex items-center gap-2">
          <span className="text-muted">Mark as</span>
          <select name="to" className="input h-9 w-auto text-[13px]" defaultValue="processing">
            <option value="processing">Processing</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
          </select>
        </label>
        <Apply />
        <button
          type="button"
          className="text-[12px] underline text-muted"
          onClick={() => {
            boxes().forEach((b) => (b.checked = false));
            recount();
          }}
        >
          Clear
        </button>
        <span className="text-[12px] text-muted">Orders that can&apos;t make that step yet (e.g. unpaid) are skipped.</span>
      </div>
      {children}
    </form>
  );
}
