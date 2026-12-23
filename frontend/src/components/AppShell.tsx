"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useSyncExternalStore } from "react";
import { clearTokens, loadUser } from "@/lib/api";

type Props = {
  children: ReactNode;
  mode: "ops" | "partner";
};

function subscribe() {
  return () => undefined;
}

function getClientUser() {
  return loadUser();
}

function getServerUser() {
  return null;
}

export function AppShell({ children, mode }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useSyncExternalStore(subscribe, getClientUser, getServerUser);

  useEffect(() => {
    if (!user) {
      router.replace("/");
      return;
    }
    if (mode === "ops" && user.role === "partner") {
      router.replace("/partner");
      return;
    }
    if (mode === "partner" && user.role !== "partner") {
      router.replace("/ops");
    }
  }, [mode, router, user]);

  if (!user) {
    return (
      <main className="min-h-screen grid place-items-center text-[var(--muted)]">
        Loading…
      </main>
    );
  }

  const links =
    mode === "ops"
      ? [
          { href: "/ops", label: "Overview" },
          { href: "/ops/products", label: "Products" },
          { href: "/ops/orders", label: "Orders" },
          { href: "/ops/invoices", label: "Invoices" },
        ]
      : [
          { href: "/partner", label: "Dashboard" },
          { href: "/partner/orders", label: "My Orders" },
          { href: "/partner/invoices", label: "My Invoices" },
        ];

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[var(--bg-elevated)]/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href={mode === "ops" ? "/ops" : "/partner"} className="font-semibold tracking-wide">
              PartnerBridge
            </Link>
            <nav className="hidden sm:flex gap-3 text-sm">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    pathname === link.href
                      ? "text-[var(--accent)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-[var(--muted)]">
              {user.username} · {user.role}
              {user.organization ? ` · ${user.organization.name}` : ""}
            </span>
            <button
              type="button"
              className="rounded-md border border-[var(--line)] px-3 py-1.5 hover:bg-[var(--bg-soft)]"
              onClick={() => {
                clearTokens();
                router.replace("/");
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
