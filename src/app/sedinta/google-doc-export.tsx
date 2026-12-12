"use client";

import { useEffect, useRef, useState } from "react";
import {
  DriveTokens,
  GoogleTokenError,
  googleSettings,
  loadGoogleScripts,
  pickFolder,
  type PickedFolder,
} from "@/export/google-browser";
import {
  exportAsGoogleDocs,
  GoogleExportError,
  type CreatedDoc,
} from "@/export/google-doc";
import { Notice } from "./live-meeting";

type State =
  | { step: "idle" }
  | { step: "working"; label: string; created: CreatedDoc[] }
  | { step: "done"; created: CreatedDoc[]; where: string }
  | {
      step: "failed";
      message: string;
      created: CreatedDoc[];
      offerMyDrive: boolean;
    };

/**
 * "Exportă în Google Docs": asks for Drive access, lets the Operator pick a
 * folder, creates the Doc (or several, for a very long Transcript), then asks
 * whether to delete the app's copy.
 */
export function GoogleDocExport({
  title,
  getText,
  onDelete,
}: {
  title: string;
  /** The Transcript as text, built at the moment of Export. */
  getText: () => string;
  /** Called when the Operator chooses to delete the app's copy afterwards. */
  onDelete: () => void;
}) {
  const settings = googleSettings();
  const tokens = useRef<DriveTokens | null>(null);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<State>({ step: "idle" });

  useEffect(() => {
    if (!settings) return;
    tokens.current ??= new DriveTokens(settings.clientId);
    let live = true;
    loadGoogleScripts().then(
      () => live && setReady(true),
      () =>
        live &&
        setState({
          step: "failed",
          message:
            "Scripturile Google nu s-au încărcat. Verifică conexiunea și reîncarcă pagina.",
          created: [],
          offerMyDrive: false,
        }),
    );
    return () => {
      live = false;
    };
    // The settings are fixed at build time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!settings) {
    return (
      <button
        className="btn"
        disabled
        title="Exportul în Google Docs nu este configurat în această versiune."
      >
        Exportă în Google Docs
      </button>
    );
  }

  const upload = async (accessToken: string, folder: PickedFolder | null) => {
    const created: CreatedDoc[] = [];
    setState({ step: "working", label: "Se creează documentul…", created });
    try {
      await exportAsGoogleDocs({
        accessToken,
        title,
        folderId: folder?.id ?? null,
        text: getText(),
        onCreated: (doc) => {
          created.push(doc);
          setState({
            step: "working",
            label: "Se creează documentul…",
            created: [...created],
          });
        },
      });
      setState({
        step: "done",
        created,
        where: folder ? `dosarul „${folder.name}”` : "My Drive",
      });
    } catch (e) {
      if (e instanceof GoogleExportError && e.kind === "auth")
        tokens.current?.forget();
      setState({
        step: "failed",
        message: exportErrorMessage(e),
        created,
        offerMyDrive:
          e instanceof GoogleExportError &&
          e.kind === "folder" &&
          created.length === 0,
      });
    }
  };

  // Must open Google's popup straight from the click, so no await before request().
  const start = () => {
    const request = tokens.current!.request();
    setState({
      step: "working",
      label: "Se așteaptă accesul Google…",
      created: [],
    });
    void (async () => {
      try {
        const accessToken = await request;
        setState({
          step: "working",
          label: "Alege dosarul în fereastra Google…",
          created: [],
        });
        const folder = await pickFolder({ accessToken, settings });
        if (!folder) {
          setState({ step: "idle" });
          return;
        }
        await upload(accessToken, folder);
      } catch (e) {
        setState({
          step: "failed",
          message: exportErrorMessage(e),
          created: [],
          offerMyDrive: false,
        });
      }
    })();
  };

  const toMyDrive = () => {
    const request = tokens.current!.request();
    void request.then(
      (accessToken) => upload(accessToken, null),
      (e) =>
        setState({
          step: "failed",
          message: exportErrorMessage(e),
          created: [],
          offerMyDrive: false,
        }),
    );
  };

  const busy = state.step === "working";

  return (
    <>
      <button
        className="btn btn-primary"
        disabled={!ready || busy}
        onClick={start}
      >
        {busy ? state.label : "Exportă în Google Docs"}
      </button>
      {state.step !== "idle" && state.step !== "working" && (
        <div className="basis-full">
          {state.step === "failed" && (
            <Notice tone="error">
              {state.message}
              {state.offerMyDrive && (
                <>
                  {" "}
                  <button className="link" onClick={toMyDrive}>
                    Salvează în My Drive
                  </button>
                </>
              )}
            </Notice>
          )}
          <CreatedList docs={state.created} />
          {state.step === "done" && (
            <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <p>
                Exportul s-a încheiat în {state.where}. Ștergi transcrierea din
                aplicație? Documentul din Google Drive rămâne.
              </p>
              <div className="mt-2 flex gap-2">
                <button className="btn btn-danger" onClick={onDelete}>
                  Da, șterge din aplicație
                </button>
                <button
                  className="btn"
                  onClick={() => setState({ step: "idle" })}
                >
                  Nu, păstreaz-o
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function CreatedList({ docs }: { docs: CreatedDoc[] }) {
  if (docs.length === 0) return null;
  return (
    <ul className="my-2 list-disc pl-6 text-sm">
      {docs.map((d) => (
        <li key={d.id}>
          <a
            className="link"
            href={d.webViewLink}
            target="_blank"
            rel="noreferrer"
          >
            {d.name}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function exportErrorMessage(e: unknown): string {
  if (e instanceof GoogleTokenError) {
    switch (e.reason) {
      case "popup_closed":
        return "Fereastra Google a fost închisă înainte de a da acces.";
      case "popup_failed_to_open":
        return "Browserul a blocat fereastra Google. Permite ferestrele pop-up pentru acest site și încearcă din nou.";
      case "access_denied":
        return "Nu ai dat acces la Google Drive, așa că exportul nu a pornit.";
      case "not_loaded":
        return "Scripturile Google nu s-au încărcat încă. Încearcă din nou peste câteva secunde.";
      default:
        return "Google nu a dat acces la Drive. Încearcă din nou.";
    }
  }
  if (e instanceof GoogleExportError) {
    switch (e.kind) {
      case "auth":
        return "Accesul la Google Drive a expirat. Apasă din nou pe Exportă în Google Docs.";
      case "folder":
        return "Documentul nu a putut fi creat în dosarul ales (lipsă de drepturi sau dosar inexistent).";
      default:
        return `Exportul în Google Docs a eșuat: ${e.message}`;
    }
  }
  return `Exportul în Google Docs a eșuat: ${e instanceof Error ? e.message : String(e)}`;
}
