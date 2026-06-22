import { useState, type FormEvent } from "react";
import { useAuth } from "../state/AuthContext";

type Mode = "login" | "signup";

/**
 * Bright, playful landing page. Handles email/password sign-in + sign-up and a
 * Google popup. When Firebase isn't configured it nudges the user toward the
 * offline "guest" mode so the rest of the app is still explorable.
 */
export function LoginView() {
  const { loginEmail, signupEmail, loginGoogle, loginGuest, firebaseEnabled } =
    useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const friendly = (err: unknown) => {
    const code = (err as { code?: string })?.code ?? "";
    const map: Record<string, string> = {
      "auth/invalid-credential": "Hmm, that email or password didn't match.",
      "auth/email-already-in-use": "That email already has an account!",
      "auth/weak-password": "Pick a password with at least 6 characters.",
      "auth/invalid-email": "That doesn't look like an email address.",
      "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    };
    return map[code] ?? (err instanceof Error ? err.message : "Something went wrong.");
  };

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void run(() =>
      mode === "login" ? loginEmail(email, password) : signupEmail(email, password),
    );
  };

  const inputClass =
    "w-full rounded-2xl border-2 border-ink/10 bg-white px-4 py-3 text-ink outline-none transition placeholder:text-ink/30 focus:border-brand-400 focus:ring-4 focus:ring-brand-200";

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10 text-ink">
      <div className="w-full max-w-md">
        {/* Hero */}
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-24 w-24 animate-float items-center justify-center rounded-4xl border-4 border-white bg-gradient-to-br from-brand-300 to-sky-400 text-5xl shadow-card">
            🤖
          </div>
          <h1 className="font-display text-5xl font-extrabold tracking-tight">
            Nestor
          </h1>
          <p className="mt-1 text-lg font-semibold text-ink/60">
            Learn Python by playing! 🎮
          </p>
        </div>

        <div className="rounded-4xl border-4 border-white bg-white/80 p-6 shadow-card backdrop-blur">
          {/* Mode toggle */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-brand-50 p-1 font-display font-bold">
            {(["login", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`rounded-full py-2 transition ${
                  mode === m
                    ? "bg-brand-500 text-white shadow-toy-sm"
                    : "text-ink/50 hover:text-ink"
                }`}
              >
                {m === "login" ? "Log in" : "Sign up"}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="space-y-3">
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
            <input
              type="password"
              required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="your secret password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />

            {error && (
              <p className="rounded-2xl bg-coral-300/30 px-4 py-2.5 text-sm font-semibold text-coral-600">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn-toy w-full bg-brand-500 text-lg">
              {busy ? "One sec…" : mode === "login" ? "Let's go! 🚀" : "Create account 🎉"}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-sm font-bold text-ink/30">
            <div className="h-0.5 flex-1 rounded-full bg-ink/10" />
            or
            <div className="h-0.5 flex-1 rounded-full bg-ink/10" />
          </div>

          <button
            onClick={() => void run(loginGoogle)}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink/10 bg-white py-3 font-display font-bold text-ink transition hover:border-ink/20 active:translate-y-0.5 disabled:opacity-50"
          >
            <GoogleIcon /> Continue with Google
          </button>

          <button
            onClick={loginGuest}
            className="mt-2 w-full rounded-full py-2.5 font-bold text-ink/40 transition hover:text-ink/70"
          >
            Play as guest{!firebaseEnabled && " (offline)"} 👋
          </button>
        </div>

        {!firebaseEnabled && (
          <p className="mt-4 text-center text-sm font-semibold text-ink/40">
            Firebase isn't set up — email &amp; Google are off. Hop in as a guest!
          </p>
        )}
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.4 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.4 6.1 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.3C41.9 35.8 44 30.4 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}
