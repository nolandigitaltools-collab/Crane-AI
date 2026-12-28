"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [view, setView] = useState<"main" | "forgot" | "reset">("main");
  const [token, setToken] = useState("");
  const signup = mode === "signup";

  // The emailed link is /login#reset=TOKEN. The part after # is never sent to the server.
  useEffect(() => {
    const read = () => {
      const found = location.hash.match(/^#reset=(.+)$/);
      if (mode === "login" && found) { setToken(found[1]); setView("reset"); }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [mode]);

  const choose = signup || view === "reset";

  function go(next: "main" | "forgot") {
    setError(""); setNotice(""); setView(next);
    if (location.hash) history.replaceState(null, "", location.pathname);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { confirm, termsAccepted, ...data } = Object.fromEntries(new FormData(e.currentTarget));
    if (signup && termsAccepted !== "true") {
      setError("Please accept the terms and privacy notice to create an account.");
      return;
    }
    if (choose && confirm !== data.password) { setError("The two passwords do not match."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      if (view === "forgot") {
        await api("/auth/forgot", "POST", data);
        setNotice("If that email has an account, a reset link is on its way. Check your spam folder too.");
      } else if (view === "reset") {
        await api("/auth/reset", "POST", { token, password: data.password });
        go("main");
        setNotice("Password changed. You can log in now.");
      } else {
        await api(`/auth/${mode}`, "POST", signup ? { ...data, terms_accepted: termsAccepted === "true" } : data);
        location.href = "/app";
        return;
      }
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  const title = view === "forgot" ? "Reset your password" : view === "reset" ? "Choose a new password"
    : signup ? "Create your account" : "Welcome back";
  const action = view === "forgot" ? "Send reset link" : view === "reset" ? "Save new password"
    : signup ? "Create account" : "Log in";

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="font-display text-3xl">{title}</h1>
      <form key={view} method="post" onSubmit={submit} className="mt-6 space-y-4">
        {signup && <label className="block text-sm font-bold">Name<input name="name" required maxLength={100} autoComplete="name" className="input mt-1" /></label>}
        {view !== "reset" && <label className="block text-sm font-bold">Email<input name="email" type="email" required autoComplete="email" className="input mt-1" /></label>}
        {view !== "forgot" && <label className="block text-sm font-bold">{view === "reset" ? "New password" : "Password"}<input name="password" type={show ? "text" : "password"} required minLength={8} maxLength={128}
          autoComplete={choose ? "new-password" : "current-password"} className="input mt-1" /></label>}
        {choose && <label className="block text-sm font-bold">Confirm password<input name="confirm" type={show ? "text" : "password"} required minLength={8} maxLength={128}
          autoComplete="new-password" className="input mt-1" /></label>}
        {view !== "forgot" && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show password</label>}
        {signup && <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input name="termsAccepted" type="checkbox" value="true" required className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent-text)]" />
          <span>I accept the <Link href="/terms" className="text-accent underline">terms</Link> and <Link href="/privacy" className="text-accent underline">privacy notice</Link>. I am 18 or older, or my parent or guardian agrees to me using Crane AI.</span>
        </label>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {notice && <p role="status" className="text-sm text-accent">{notice}</p>}
        <button className="btn btn-gold w-full" disabled={busy}>{busy ? "Please wait…" : action}</button>
      </form>
      {!signup && view === "main" && <button type="button" className="mt-3 min-h-11 text-sm text-accent underline" onClick={() => go("forgot")}>Forgot password?</button>}
      {view !== "main" && <button type="button" className="mt-3 min-h-11 text-sm text-accent underline" onClick={() => go("main")}>Back to log in</button>}
      {view === "main" && <p className="mt-5 text-sm">{signup ? "Already registered? " : "New here? "}
        <Link className="text-accent underline" href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link></p>}
    </div>
  );
}
