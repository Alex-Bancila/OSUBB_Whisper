"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatTranscriptTxt, speakerName } from "@/domain/export-txt";
import { formatClock } from "@/domain/time";
import type { Paragraph, TranscriptEntry } from "@/domain/transcript";
import { correctParagraph, deleteMeeting, type Meeting } from "@/lib/data";
import { GoogleDocExport } from "./google-doc-export";
import { Notice } from "./live-meeting";
import { EntryLine } from "./transcript-view";

export function EndedMeeting({
  meeting,
  initialEntries,
}: {
  meeting: Meeting;
  initialEntries: TranscriptEntry[];
}) {
  const router = useRouter();
  const [entries, setEntries] = useState(initialEntries);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const transcriptText = () =>
    formatTranscriptTxt({
      title: meeting.title,
      startedAt: meeting.startedAt,
      entries,
    });

  const exportTxt = () => {
    const text = transcriptText();
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName(meeting.title)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  };

  const remove = async () => {
    try {
      await deleteMeeting(meeting.id);
      router.push("/");
    } catch (e) {
      setProblem(`Ștergerea a eșuat: ${e instanceof Error ? e.message : e}`);
    }
  };

  const saved = (p: Paragraph) =>
    setEntries((list) => list.map((e) => (e.id === p.id ? p : e)));

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-zinc-200 bg-[var(--background)] py-3 dark:border-zinc-800">
        <button className="btn btn-primary" onClick={exportTxt}>
          Exportă .txt
        </button>
        <GoogleDocExport
          title={meeting.title}
          getText={transcriptText}
          onDelete={() => void remove()}
        />
        {confirmingDelete ? (
          <span className="ml-auto flex items-center gap-2 text-sm">
            Ștergi definitiv transcrierea din aplicație?
            <button className="btn btn-danger" onClick={() => void remove()}>
              Da, șterge
            </button>
            <button className="btn" onClick={() => setConfirmingDelete(false)}>
              Nu
            </button>
          </span>
        ) : (
          <button
            className="btn btn-danger ml-auto"
            onClick={() => setConfirmingDelete(true)}
          >
            Șterge ședința
          </button>
        )}
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Ședința este încheiată. Apasă pe un paragraf pentru a-l corecta;
        corectura înlocuiește textul inițial.
      </p>
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex flex-col gap-3 leading-relaxed">
        {entries.map((e) =>
          e.kind === "paragraph" ? (
            <CorrectableParagraph
              key={e.id}
              paragraph={e}
              onSaved={saved}
              onError={setProblem}
            />
          ) : (
            <EntryLine key={e.id} entry={e} />
          ),
        )}
      </div>
    </div>
  );
}

function CorrectableParagraph({
  paragraph,
  onSaved,
  onError,
}: {
  paragraph: Paragraph;
  onSaved: (p: Paragraph) => void;
  onError: (message: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(paragraph.text);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const text = draft.trim();
    if (text === paragraph.text) {
      setEditing(false);
      return;
    }
    if (text === "") {
      onError("Un paragraf nu poate rămâne gol.");
      return;
    }
    setSaving(true);
    try {
      await correctParagraph(paragraph.id, text);
      onSaved({ ...paragraph, text });
      setEditing(false);
    } catch (e) {
      onError(
        `Corectura nu a fost salvată: ${e instanceof Error ? e.message : e}`,
      );
    } finally {
      setSaving(false);
    }
  };

  const label = (
    <>
      <span className="mr-2 font-mono text-xs text-zinc-500">
        {formatClock(paragraph.startedAt)}
      </span>
      <span className="font-medium">{speakerName(paragraph.speaker)}:</span>
    </>
  );

  if (!editing) {
    return (
      <p
        className="cursor-text rounded hover:bg-zinc-50 dark:hover:bg-zinc-900"
        tabIndex={0}
        onClick={() => setEditing(true)}
        onKeyDown={(e) => e.key === "Enter" && setEditing(true)}
      >
        {label} {paragraph.text}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p>{label}</p>
      <textarea
        className="input min-h-24 w-full text-base leading-relaxed"
        value={draft}
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="flex gap-2">
        <button
          className="btn btn-primary"
          disabled={saving}
          onClick={() => void save()}
        >
          Salvează corectura
        </button>
        <button
          className="btn"
          disabled={saving}
          onClick={() => {
            setDraft(paragraph.text);
            setEditing(false);
          }}
        >
          Renunță
        </button>
      </div>
    </div>
  );
}

function fileName(title: string): string {
  return (
    title
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "transcriere"
  );
}
