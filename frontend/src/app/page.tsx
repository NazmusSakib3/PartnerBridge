"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthUser, clearTokens, loadUser, login } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("Passw0rd!");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const existing = loadUser();
    if (existing) routeFor(existing, router);
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      clearTokens();
      const user = await login(username, password);
      routeFor(user, router);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <section className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)]/90 p-8 shadow-2xl backdrop-blur">
        <p className="text-sm tracking-[0.2em] uppercase text-[var(--accent)] mb-2">
          PartnerBridge
        </p>
        <h1 className="text-3xl font-semibold mb-2" style={{ fontFamily: "var(--font-display)" }}>
          ERP + Partner Portal
        </h1>
        <p className="text-[var(--muted)] mb-6 text-sm leading-relaxed">
          Sign in to the internal ops console or partner-facing workspace.
          Demo users: admin, staff, partner — password Passw0rd!
        </p>
        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block text-sm">
            <span className="text-[var(--muted)]">Username</span>
            <input
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 outline-none focus:border-[var(--accent)]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="block text-sm">
            <span className="text-[var(--muted)]">Password</span>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 outline-none focus:border-[var(--accent)]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && (
            <p className="text-sm text-[var(--danger)]" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-strong)] transition px-4 py-2.5 font-medium disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

function routeFor(user: AuthUser, router: ReturnType<typeof useRouter>) {
  if (user.role === "partner") router.replace("/partner");
  else router.replace("/ops");
}
