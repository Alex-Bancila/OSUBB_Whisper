"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addGlossaryTerm,
  listGlossary,
  removeGlossaryTerm,
  updateGlossaryTerm,
  type GlossaryTerm,
} from "@/lib/data";
import { buildSonioxStartMessage } from "@/speech/soniox/config";

export function GlossaryScreen() {
  const [terms, setTerms] = useState<GlossaryTerm[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [term, setTerm] = useState("");
  const [note, setNote] = useState("");
  const [important, setImportant] = useState(false);

  const reload = useCallback(
    () => listGlossary().then(setTerms, (e: Error) => setProblem(e.message)),
    [],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const run = async (action: () => Promise<void>) => {
    setProblem(null);
    try {
      await action();
      await reload();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setProblem(
        message.includes("glossary_terms_term_key")
          ? "Termenul există deja în glosar."
          : message,
      );
    }
  };

  const omitted = terms
    ? buildSonioxStartMessage({ glossary: terms.map((t) => t.term) })
        .omittedTerms
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Glosar</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Nume și termeni specifici OSUBB pe care transcrierea trebuie să-i
          scrie corect. Modificările se aplică de la următoarea pornire a
          ascultării.
        </p>
      </div>

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await addGlossaryTerm(
              term,
              note.trim() || null,
              important ? 10 : 100,
            );
            setTerm("");
            setNote("");
            setImportant(false);
          });
        }}
      >
        <input
          className="input min-w-48 flex-1"
          required
          maxLength={200}
          placeholder="Termen, de exemplu: Consiliul Director"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <input
          className="input min-w-48 flex-1"
          placeholder="Notă (opțional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={important}
            onChange={(e) => setImportant(e.target.checked)}
          />
          Important
        </label>
        <button
          className="btn btn-primary"
          type="submit"
          disabled={term.trim() === ""}
        >
          Adaugă
        </button>
      </form>

      {problem && (
        <p className="text-sm text-red-700 dark:text-red-400">{problem}</p>
      )}
      {omitted.length > 0 && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Glosarul depășește spațiul acceptat de motorul de transcriere. Nu vor
          fi trimiși: {omitted.join(", ")}. Marchează termenii importanți ca să
          aibă prioritate.
        </p>
      )}

      {terms === null && !problem && <p>Se încarcă…</p>}
      {terms && terms.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Glosarul este gol.
        </p>
      )}
      {terms && terms.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            <tr>
              <th className="py-2 font-medium">Termen</th>
              <th className="py-2 font-medium">Notă</th>
              <th className="py-2 font-medium">Important</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {terms.map((t) => (
              <tr key={t.id}>
                <td className="py-2 pr-3 font-medium">{t.term}</td>
                <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">
                  {t.note}
                </td>
                <td className="py-2 pr-3">
                  <input
                    type="checkbox"
                    aria-label={`${t.term} este important`}
                    checked={t.priority < 100}
                    onChange={(e) =>
                      void run(() =>
                        updateGlossaryTerm(t.id, {
                          priority: e.target.checked ? 10 : 100,
                        }),
                      )
                    }
                  />
                </td>
                <td className="py-2 text-right">
                  <button
                    className="link"
                    onClick={() =>
                      confirm(`Ștergi „${t.term}” din glosar?`) &&
                      void run(() => removeGlossaryTerm(t.id))
                    }
                  >
                    Șterge
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
