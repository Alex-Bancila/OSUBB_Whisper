"use client";

import Link from "next/link";
import {
  createContext,
  Suspense,
  use,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { browser } from "react-dom";
import { myAccess, saveEntries } from "@/lib/data";
import { signInErrorMessage } from "@/lib/sign-in-errors";
import { removeLocalCopies, saveLocalCopies } from "@/meeting/local-copy";
import { browserSupabase } from "@/lib/supabase/browser";

// Every page renders in the browser: the session lives there (no proxy.ts on
// Cloudflare), and pages stay static so the Worker does almost no work.

export type Viewer = { userId: string; email: string; isAdmin: boolean };

const ViewerContext = createContext<Viewer | null>(null);

export function useViewer(): Viewer {
  const viewer = use(ViewerContext);
  if (!viewer) throw new Error("useViewer outside AppShell");
  return viewer;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Centered>Se încarcă…</Centered>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

type GateState =
  | { kind: "loading" }
  | { kind: "signedOut"; error: string | null }
  | { kind: "notAllowed"; email: string }
  | { kind: "failed"; message: string }
  | { kind: "ready"; viewer: Viewer };

function Gate({ children }: { children: ReactNode }) {
  use(browser("The sign-in session is kept in the browser."));
  const [state, setState] = useState<GateState>({ kind: "loading" });

  useEffect(() => {
    const supabase = browserSupabase();
    const urlError = readUrlError();
    let current = "";

    const check = async (user: { id: string; email?: string } | null) => {
      if (!user?.email) {
        current = "";
        setState({ kind: "signedOut", error: urlError });
        return;
      }
      if (current === user.id) return;
      current = user.id;
      try {
        const access = await myAccess(user.email);
        setState(
          access.allowed
            ? {
                kind: "ready",
                viewer: {
                  userId: user.id,
                  email: user.email,
                  isAdmin: access.isAdmin,
                },
              }
            : { kind: "notAllowed", email: user.email },
        );
      } catch (error) {
        current = "";
        setState({
          kind: "failed",
          message: error instanceof Error ? error.message : String(error),
        });
      }
    };

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Supabase calls back inside its own lock; run the query outside it.
      setTimeout(() => void check(session?.user ?? null), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  switch (state.kind) {
    case "loading":
      return <Centered>Se încarcă…</Centered>;
    case "signedOut":
      return <SignIn error={state.error} />;
    case "notAllowed":
      return (
        <Centered>
          <p>
            Contul <strong>{state.email}</strong> nu are acces la aplicație.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Cere unui Admin să te adauge pe lista de acces.
          </p>
          <SignOutButton />
        </Centered>
      );
    case "failed":
      return (
        <Centered>
          <p>Nu am putut verifica accesul.</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {state.message}
          </p>
          <button className="btn" onClick={() => location.reload()}>
            Încearcă din nou
          </button>
        </Centered>
      );
    case "ready":
      return (
        <ViewerContext value={state.viewer}>
          <Header viewer={state.viewer} />
          <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
            {children}
          </main>
        </ViewerContext>
      );
  }
}

function Header({ viewer }: { viewer: Viewer }) {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
        <Link href="/" className="font-semibold">
          Transcriere ședințe
        </Link>
        <Link href="/" className="link">
          Ședințe
        </Link>
        <Link href="/glosar" className="link">
          Glosar
        </Link>
        {viewer.isAdmin && (
          <>
            <Link href="/acces" className="link">
              Acces
            </Link>
            <Link href="/comparatie" className="link">
              Comparație
            </Link>
          </>
        )}
        <span className="ml-auto text-zinc-600 dark:text-zinc-400">
          {viewer.email}
        </span>
        <SignOutButton userId={viewer.userId} />
      </nav>
    </header>
  );
}

function SignOutButton({ userId }: { userId?: string }) {
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    // Text not yet saved stays in this browser until saved; save it now, or
    // let the person decide before it is removed from a shared laptop.
    if (userId) {
      const left = await saveLocalCopies(userId, saveEntries);
      if (
        left > 0 &&
        !confirm(
          `${left} paragrafe nu au putut fi salvate în baza de date (fără conexiune?). Dacă te deconectezi acum, sunt șterse din acest browser și se pierd. Te deconectezi oricum?`,
        )
      ) {
        setBusy(false);
        return;
      }
      removeLocalCopies(userId);
    }
    await browserSupabase().auth.signOut();
    setBusy(false);
  };
  return (
    <button className="link" disabled={busy} onClick={() => void signOut()}>
      Deconectare
    </button>
  );
}

function SignIn({ error }: { error: string | null }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(error);
  const redirectTo = `${location.origin}${location.pathname}${location.search}`;

  const google = async () => {
    const { error } = await browserSupabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) setProblem(error.message);
  };

  const emailLink = async () => {
    setProblem(null);
    const { error } = await browserSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    if (error) setProblem(error.message);
    else setSent(true);
  };

  return (
    <Centered>
      <h1 className="text-2xl font-semibold">Transcriere ședințe</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Transcrierea în timp real a ședințelor OSUBB.
      </p>
      <button className="btn btn-primary" onClick={() => void google()}>
        Conectează-te cu Google
      </button>
      {process.env.NODE_ENV !== "production" && (
        // Local development only: Google sign-in needs the OSUBB Google Cloud
        // project. Links arrive in the local mail viewer (Mailpit).
        <form
          className="mt-4 flex flex-col items-center gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800"
          onSubmit={(e) => {
            e.preventDefault();
            void emailLink();
          }}
        >
          <p className="text-xs text-zinc-500">
            Doar în dezvoltare: legătură pe e-mail
          </p>
          <input
            className="input"
            type="email"
            required
            placeholder="adresa@exemplu.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn" type="submit">
            Trimite legătura
          </button>
          {sent && <p className="text-sm">Legătura a fost trimisă.</p>}
        </form>
      )}
      {problem && (
        <p className="text-sm text-red-700 dark:text-red-400">{problem}</p>
      )}
    </Centered>
  );
}

function readUrlError(): string | null {
  const hash = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const message = signInErrorMessage(
    hash.has("error") || hash.has("error_code") ? hash : query,
  );
  if (message === null) return null;
  for (const name of ["error", "error_code", "error_description"])
    query.delete(name);
  const rest = query.toString();
  history.replaceState(null, "", location.pathname + (rest ? `?${rest}` : ""));
  return message;
}

export function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      {children}
    </main>
  );
}
