"use client";

import { useCallback, useEffect, useState } from "react";
import { useViewer } from "@/components/app-shell";
import {
  addAllowedUser,
  listAllowedUsers,
  removeAllowedUser,
  setAdmin,
  type AllowedUser,
} from "@/lib/data";

// Only Admins see this screen; Row Level Security enforces the same rule.
export function AccessScreen() {
  const viewer = useViewer();
  const [users, setUsers] = useState<AllowedUser[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [admin, setAdminFlag] = useState(false);

  const reload = useCallback(
    () =>
      listAllowedUsers().then(setUsers, (e: Error) => setProblem(e.message)),
    [],
  );
  useEffect(() => {
    if (viewer.isAdmin) void reload();
  }, [reload, viewer.isAdmin]);

  if (!viewer.isAdmin) return <p>Doar Adminii pot vedea lista de acces.</p>;

  const run = async (action: () => Promise<void>) => {
    setProblem(null);
    try {
      await action();
      await reload();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setProblem(
        message.includes("duplicate key")
          ? "Adresa este deja pe listă."
          : message,
      );
    }
  };

  const self = viewer.email.toLowerCase();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Acces</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Doar adresele de pe această listă se pot conecta. Adminii pot modifica
          lista și pot deschide orice transcriere.
        </p>
      </div>

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await addAllowedUser(email, admin);
            setEmail("");
            setAdminFlag(false);
          });
        }}
      >
        <input
          className="input min-w-64 flex-1"
          type="email"
          required
          placeholder="adresa@osubb.ro"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={admin}
            onChange={(e) => setAdminFlag(e.target.checked)}
          />
          Admin
        </label>
        <button className="btn btn-primary" type="submit">
          Adaugă
        </button>
      </form>

      {problem && (
        <p className="text-sm text-red-700 dark:text-red-400">{problem}</p>
      )}
      {users === null && !problem && <p>Se încarcă…</p>}
      {users && (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            <tr>
              <th className="py-2 font-medium">Adresă</th>
              <th className="py-2 font-medium">Admin</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {users.map((u) => (
              <tr key={u.email}>
                <td className="py-2 pr-3">{u.email}</td>
                <td className="py-2 pr-3">
                  <input
                    type="checkbox"
                    aria-label={`${u.email} este Admin`}
                    checked={u.isAdmin}
                    // An Admin cannot remove their own Admin role, so the list always keeps one.
                    disabled={u.email === self}
                    onChange={(e) =>
                      void run(() => setAdmin(u.email, e.target.checked))
                    }
                  />
                </td>
                <td className="py-2 text-right">
                  {u.email !== self && (
                    <button
                      className="link"
                      onClick={() =>
                        confirm(
                          `Scoți ${u.email} de pe lista de acces? Persoana nu va mai putea folosi aplicația.`,
                        ) && void run(() => removeAllowedUser(u.email))
                      }
                    >
                      Scoate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
