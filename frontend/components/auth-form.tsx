"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [view, setView] = useState<"main" | "forgot" | "reset" | "verify">("main");
  const [token, setToken] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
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

  const choose = (signup && view === "main") || view === "reset";

  function go(next: "main" | "forgot") {
    setError(""); setNotice(""); setView(next);
    if (location.hash) history.replaceState(null, "", location.pathname);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { confirm, ...data } = Object.fromEntries(new FormData(e.currentTarget));
    if (choose && confirm !== data.password) { setError("The two passwords do not match."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      if (view === "verify") {
        await api("/auth/verify-email", "POST", { email: verificationEmail, code: data.code });
        location.href = "/app";
        return;
      } else if (view === "forgot") {
        await api("/auth/forgot", "POST", data);
        setNotice("If that email has an account, a reset link is on its way. Check your spam folder too.");
      } else if (view === "reset") {
        await api("/auth/reset", "POST", { token, password: data.password });
        go("main");
        setNotice("Password changed. You can log in now.");
      } else {
        const result = await api<{ verification_required?: boolean; email?: string }>(`/auth/${mode}`, "POST", data);
        if (result.verification_required && result.email) {
          setVerificationEmail(result.email);
          setView("verify");
          setNotice("We sent a six-digit verification code to your email address. Enter it below to finish creating your account.");
          setBusy(false);
          return;
        }
        location.href = "/app";
        return;
      }
    } catch (err) {
      const message = (err as Error).message;
      setError(message);
      if (mode === "login" && message.toLowerCase().includes("verify")) {
        setVerificationEmail(String(data.email || ""));
        setView("verify");
      }
    }
    setBusy(false);
  }

  async function resendCode() {
    setBusy(true); setError(""); setNotice("");
    try {
      await api("/auth/resend-verification", "POST", { email: verificationEmail });
      setNotice("If this address has an unverified account, a new code has been sent. Check your inbox and spam folder.");
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  const title = view === "verify" ? "Verify your email" : view === "forgot" ? "Reset your password" : view === "reset" ? "Choose a new password"
    : signup ? "Create your account" : "Welcome back";
  const action = view === "verify" ? "Verify email" : view === "forgot" ? "Send reset link" : view === "reset" ? "Save new password"
    : signup ? "Create account" : "Log in";

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="font-display text-3xl">{title}</h1>
      <form key={view} method="post" onSubmit={submit} className="mt-6 space-y-4">
        {signup && view === "main" && <label className="block text-sm font-bold">Name<input name="name" required maxLength={100} autoComplete="name" className="input mt-1" /></label>}
        {view === "main" || view === "forgot" ? <label className="block text-sm font-bold">Email<input name="email" type="email" required autoComplete="email" className="input mt-1" /></label> : null}
        {view === "verify" && <><p className="text-sm text-muted">Enter the six-digit code sent to <strong>{verificationEmail}</strong>.</p><label className="block text-sm font-bold">Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="input mt-1 tracking-[0.3em]" /></label></>}
        {view !== "forgot" && view !== "verify" && <label className="block text-sm font-bold">{view === "reset" ? "New password" : "Password"}<input name="password" type={show ? "text" : "password"} required minLength={8} maxLength={128}
          autoComplete={choose ? "new-password" : "current-password"} className="input mt-1" /></label>}
        {choose && <label className="block text-sm font-bold">Confirm password<input name="confirm" type={show ? "text" : "password"} required minLength={8} maxLength={128}
          autoComplete="new-password" className="input mt-1" /></label>}
        {view !== "forgot" && view !== "verify" && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show password</label>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {notice && <p role="status" className="text-sm text-accent">{notice}</p>}
        <button className="btn btn-gold w-full" disabled={busy}>{busy ? "Please wait…" : action}</button>
      </form>
      {!signup && view === "main" && <button type="button" className="mt-3 min-h-11 text-sm text-accent underline" onClick={() => go("forgot")}>Forgot password?</button>}
      {view === "verify" && <button type="button" disabled={busy} className="mt-3 min-h-11 text-sm text-accent underline" onClick={resendCode}>Resend verification code</button>}
      {view !== "main" && view !== "verify" && <button type="button" className="mt-3 min-h-11 text-sm text-accent underline" onClick={() => go("main")}>Back to log in</button>}
      {signup && <p className="mt-3 text-xs text-muted">By signing up you accept the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>.</p>}
      {view === "main" && <p className="mt-5 text-sm">{signup ? "Already registered? " : "New here? "}
        <Link className="text-accent underline" href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link></p>}
    </div>
  );
}
