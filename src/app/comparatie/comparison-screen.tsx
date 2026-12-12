"use client";

import { useEffect, useState } from "react";
import { listGlossary } from "@/lib/data";
import {
  compareTranscripts,
  errorSegments,
  stripTranscriptMarkup,
  type Comparison,
} from "@/pilot/compare";

type Engine = { key: number; name: string; text: string };
type Result = { name: string; comparison: Comparison };

const percent = (x: number) =>
  `${(x * 100).toLocaleString("ro-RO", { maximumFractionDigits: 1 })}%`;

/**
 * The pilot comparison: a hand-checked reference text against each engine's
 * text for the same clip. Everything stays in this page; nothing is saved.
 */
export function ComparisonScreen() {
  const [reference, setReference] = useState("");
  const [engines, setEngines] = useState<Engine[]>([
    { key: 1, name: "Soniox", text: "" },
    { key: 2, name: "Vatis Tech", text: "" },
    { key: 3, name: "Deepgram", text: "" },
  ]);
  const [glossary, setGlossary] = useState<string[] | null>(null);
  const [useGlossary, setUseGlossary] = useState(true);
  const [extraNames, setExtraNames] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    listGlossary().then(
      (terms) => setGlossary(terms.map((t) => t.term)),
      () => setGlossary([]),
    );
  }, []);

  const names = () => [
    ...(useGlossary ? (glossary ?? []) : []),
    ...extraNames
      .split("\n")
      .map((n) => n.trim())
      .filter(Boolean),
  ];

  const compare = () => {
    setProblem(null);
    const ref = stripTranscriptMarkup(reference, { dropHeader: true });
    if (ref.trim() === "") {
      setProblem("Lipsește textul de referință.");
      return;
    }
    const filled = engines.filter((e) => e.text.trim() !== "");
    if (filled.length === 0) {
      setProblem("Adaugă textul a cel puțin unui motor.");
      return;
    }
    const nameList = names();
    setResults(
      filled.map((e) => ({
        name: e.name.trim() || "Fără nume",
        comparison: compareTranscripts({
          reference: ref,
          hypothesis: stripTranscriptMarkup(e.text, { dropHeader: true }),
          names: nameList,
        }),
      })),
    );
  };

  const update = (key: number, change: Partial<Engine>) =>
    setEngines((list) =>
      list.map((e) => (e.key === key ? { ...e, ...change } : e)),
    );

  const best =
    results && results.length > 1
      ? Math.min(...results.map((r) => r.comparison.wer))
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Comparație între motoare</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Pentru clipul pilot: lipește textul verificat de mână și textul dat de
          fiecare motor pentru același clip. Rata de eroare numără cuvintele
          înlocuite, omise și adăugate față de referință. Totul rămâne în
          această pagină; nimic nu se salvează.
        </p>
      </div>

      <TextBox
        label="Textul de referință (verificat de mână)"
        value={reference}
        onChange={setReference}
      />

      {engines.map((e) => (
        <div key={e.key} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <input
              className="input w-48"
              value={e.name}
              aria-label="Numele motorului"
              onChange={(ev) => update(e.key, { name: ev.target.value })}
            />
            {engines.length > 1 && (
              <button
                className="link text-sm"
                onClick={() =>
                  setEngines((list) => list.filter((x) => x.key !== e.key))
                }
              >
                Elimină
              </button>
            )}
          </div>
          <TextBox
            label={`Textul dat de ${e.name || "motor"}`}
            value={e.text}
            onChange={(text) => update(e.key, { text })}
          />
        </div>
      ))}
      <div>
        <button
          className="btn"
          onClick={() =>
            setEngines((list) => [
              ...list,
              {
                key: Math.max(0, ...list.map((e) => e.key)) + 1,
                name: "",
                text: "",
              },
            ])
          }
        >
          Adaugă un motor
        </button>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">Nume urmărite</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={useGlossary}
            onChange={(e) => setUseGlossary(e.target.checked)}
          />
          Termenii din Glosar (
          {glossary === null ? "se încarcă…" : glossary.length})
        </label>
        <textarea
          className="input min-h-20 w-full"
          placeholder="Alte nume, câte unul pe rând"
          value={extraNames}
          onChange={(e) => setExtraNames(e.target.value)}
        />
      </fieldset>

      <div>
        <button className="btn btn-primary" onClick={compare}>
          Compară
        </button>
      </div>
      {problem && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-300">
          {problem}
        </p>
      )}

      {results && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Rezultate</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-300 dark:border-zinc-700">
                <tr>
                  <th className="py-1 pr-4">Motor</th>
                  <th className="py-1 pr-4">Rata de eroare</th>
                  <th className="py-1 pr-4">Fără diacritice</th>
                  <th className="py-1 pr-4">Înlocuite</th>
                  <th className="py-1 pr-4">Omise</th>
                  <th className="py-1 pr-4">Adăugate</th>
                  <th className="py-1 pr-4">Nume corecte</th>
                </tr>
              </thead>
              <tbody>
                {results.map(({ name, comparison: c }, i) => (
                  <tr
                    key={i}
                    className="border-b border-zinc-200 dark:border-zinc-800"
                  >
                    <td className="py-1 pr-4 font-medium">{name}</td>
                    <td
                      className={`py-1 pr-4 ${best !== null && c.wer === best ? "font-semibold" : ""}`}
                    >
                      {percent(c.wer)}
                    </td>
                    <td className="py-1 pr-4">
                      {percent(c.werIgnoringDiacritics)}
                    </td>
                    <td className="py-1 pr-4">{c.substitutions}</td>
                    <td className="py-1 pr-4">{c.deletions}</td>
                    <td className="py-1 pr-4">{c.insertions}</td>
                    <td className="py-1 pr-4">
                      {c.names.total === 0
                        ? "–"
                        : `${c.names.correct} din ${c.names.total}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs text-zinc-500">
              Referința are {results[0].comparison.referenceWords} cuvinte.
              Majusculele și punctuația nu contează.
            </p>
          </div>
          {results.map((r, i) => (
            <Mistakes key={i} result={r} />
          ))}
        </section>
      )}
    </div>
  );
}

function TextBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center justify-between font-medium">
        {label}
        <span className="text-sm font-normal">
          <input
            type="file"
            accept=".txt,text/plain"
            className="text-xs"
            aria-label={`${label}: din fișier`}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) onChange(await file.text());
            }}
          />
        </span>
      </span>
      <textarea
        className="input min-h-32 w-full"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Mistakes({ result: { name, comparison } }: { result: Result }) {
  const segments = errorSegments(comparison.ops, comparison.occurrences);
  const nameErrors = segments.filter((s) => s.inName);
  const others = segments.filter((s) => !s.inName);
  return (
    <details className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
      <summary className="cursor-pointer font-medium">
        Greșelile lui {name} ({segments.length}, dintre care {nameErrors.length}{" "}
        în nume)
      </summary>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {[...nameErrors, ...others].map((s, i) => (
          <li
            key={i}
            className={
              s.inName ? "rounded bg-amber-50 px-2 dark:bg-amber-950" : "px-2"
            }
          >
            {s.inName && (
              <span className="mr-2 font-medium">Nume „{s.inName}”:</span>
            )}
            {s.reference ? (
              <span className="line-through decoration-red-500">
                {s.reference}
              </span>
            ) : (
              <em>(nimic)</em>
            )}
            {" → "}
            {s.hypothesis ? (
              <span className="font-medium">{s.hypothesis}</span>
            ) : (
              <em>(omis)</em>
            )}
          </li>
        ))}
        {segments.length === 0 && <li className="px-2">Nicio greșeală.</li>}
      </ul>
    </details>
  );
}
