"use client";
import { useState } from "react";

export function NewsletterForm({ dark }: { dark?: boolean }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  return (
    <form
      className="flex flex-col sm:flex-row gap-3 w-full max-w-lg"
      onSubmit={async (e) => {
        e.preventDefault();
        const email = new FormData(e.currentTarget).get("email");
        setState("loading");
        try {
          const res = await fetch("/api/newsletter", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Something went wrong");
          setState("done");
          setMsg(data.message);
        } catch (err) {
          setState("error");
          setMsg((err as Error).message);
        }
      }}
    >
      {state === "done" ? (
        <p className="text-[15px] py-3" role="status">{msg}</p>
      ) : (
        <>
          <label htmlFor="nl-email" className="sr-only">Email address</label>
          <input
            id="nl-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="Your email address"
            className={dark ? "input bg-transparent border-white/40 text-white placeholder:text-white/60" : "input"}
          />
          <button className="btn-primary shrink-0" disabled={state === "loading"}>
            {state === "loading" ? "Subscribing…" : "Subscribe"}
          </button>
        </>
      )}
      {state === "error" ? <p className="text-sm text-red-700 sm:basis-full" role="alert">{msg}</p> : null}
    </form>
  );
}
