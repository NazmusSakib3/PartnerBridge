"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

type Product = {
  id: number;
  organization: number;
  sku: string;
  name: string;
  unit_price: string;
  is_active: boolean;
  stock?: {
    quantity_on_hand: number;
    quantity_reserved: number;
    quantity_available: number;
  };
};

type Org = { id: number; name: string; org_type: string };

type CatalogData = {
  products: Product[];
  orgs: Org[];
};

export default function ProductsPage() {
  const [data, setData] = useState<CatalogData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("10.00");
  const [orgId, setOrgId] = useState<number | "">("");

  async function loadCatalog(): Promise<CatalogData> {
    const [p, o] = await Promise.all([
      apiFetch<{ results: Product[] }>("/api/catalog/products/"),
      apiFetch<{ results: Org[] }>("/api/accounts/organizations/?org_type=internal"),
    ]);
    return { products: p.results, orgs: o.results };
  }

  useEffect(() => {
    let cancelled = false;
    loadCatalog()
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setOrgId((current) => current || next.orgs[0]?.id || "");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!orgId) return;
    setError(null);
    try {
      await apiFetch("/api/catalog/products/", {
        method: "POST",
        body: JSON.stringify({
          organization: orgId,
          sku,
          name,
          unit_price: price,
          description: name,
          is_active: true,
        }),
      });
      setSku("");
      setName("");
      const next = await loadCatalog();
      setData(next);
      setOrgId((current) => current || next.orgs[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    }
  }

  async function adjust(productId: number, delta: number) {
    try {
      await apiFetch(`/api/catalog/products/${productId}/adjust-stock/`, {
        method: "POST",
        body: JSON.stringify({
          delta,
          reason: delta >= 0 ? "receipt" : "adjustment",
          note: "UI adjustment",
        }),
      });
      const next = await loadCatalog();
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Adjust failed");
    }
  }

  const products = data?.products ?? [];
  const orgs = data?.orgs ?? [];

  return (
    <AppShell mode="ops">
      <h1 className="text-2xl font-semibold mb-6">Products & stock</h1>
      {error && <p className="text-[var(--danger)] mb-4">{error}</p>}

      <form
        onSubmit={onCreate}
        className="mb-8 grid sm:grid-cols-5 gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4"
      >
        <select
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={orgId}
          onChange={(e) => setOrgId(Number(e.target.value))}
        >
          {orgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <input
          placeholder="SKU"
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          required
        />
        <input
          placeholder="Name"
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          placeholder="Price"
          className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
        <button
          type="submit"
          className="rounded-lg bg-[var(--accent)] px-3 py-2 font-medium hover:bg-[var(--accent-strong)]"
        >
          Add product
        </button>
      </form>

      <div className="rounded-xl border border-[var(--line)] overflow-hidden bg-[var(--bg-elevated)]">
        <table className="w-full text-sm">
          <thead className="text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-2">SKU</th>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Price</th>
              <th className="px-4 py-2">On hand</th>
              <th className="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-[var(--line)]">
                <td className="px-4 py-2">{p.sku}</td>
                <td className="px-4 py-2">{p.name}</td>
                <td className="px-4 py-2">{p.unit_price}</td>
                <td className="px-4 py-2">{p.stock?.quantity_on_hand ?? 0}</td>
                <td className="px-4 py-2 space-x-2">
                  <button
                    className="rounded border border-[var(--line)] px-2 py-1 hover:bg-[var(--bg-soft)]"
                    onClick={() => adjust(p.id, 10)}
                  >
                    +10
                  </button>
                  <button
                    className="rounded border border-[var(--line)] px-2 py-1 hover:bg-[var(--bg-soft)]"
                    onClick={() => adjust(p.id, -1)}
                  >
                    −1
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
