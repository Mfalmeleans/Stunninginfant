"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

const initial: LoginState = { status: "idle", message: "" };

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, initial);

  return (
    <form action={action} className="mt-8 max-w-sm rounded-2xl border border-hairline p-6">
      <input type="hidden" name="next" value={next} />
      <label
        htmlFor="password"
        className="block text-[12px] uppercase tracking-[0.18em] text-ink-dim"
      >
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        aria-invalid={state.status === "error"}
        aria-describedby={state.message ? "login-error" : undefined}
        className="mt-2 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[14px] outline-none focus-visible:border-ink/40"
      />
      {state.message ? (
        <p id="login-error" role="alert" className="mt-2 text-[12px] text-[#ff8a8a]">
          {state.message}
        </p>
      ) : null}
      <button type="submit" className="btn btn-primary mt-5" disabled={pending}>
        {pending ? "Checking…" : "Unlock"}
      </button>
    </form>
  );
}
