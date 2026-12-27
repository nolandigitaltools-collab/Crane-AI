"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { confirm, ...data } = Object.fromEntries(new FormData(e.currentTarget));
    if (signup && confirm !== data.password) { setError("The two passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      await api(`/auth/${mode}`, "POST", data);
      location.href = "/app";
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="font-display text-3xl">{signup ? "Create your account" : "Welcome back"}</h1>
      <form method="post" onSubmit={submit} className="mt-6 space-y-4">
        {signup && <label className="block text-sm font-bold">Name<input name="name" required maxLength={100} autoComplete="name" className="input mt-1" /></label>}
        <label className="block text-sm font-bold">Email<input name="email" type="email" required autoComplete="email" className="input mt-1" /></label>
        <label className="block text-sm font-bold">Password<input name="password" type={show ? "text" : "password"} required minLength={8} maxLength={128}
          autoComplete={signup ? "new-password" : "current-password"} className="input mt-1" /></label>
        {signup && <label className="block text-sm font-bold">Confirm password<input name="confirm" type={show ? "text" : "password"} required minLength={8} maxLength={128}
          autoComplete="new-password" className="input mt-1" /></label>}
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show password</label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button className="btn btn-gold w-full" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
      </form>
      {signup && <p className="mt-3 text-xs text-muted">By signing up you accept the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</p>}
      <p className="mt-5 text-sm">{signup ? "Already registered? " : "New here? "}
        <Link className="text-accent underline" href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link></p>
    </div>
  );
}
