// Google's browser scripts for the Google Doc Export: a Drive token from Google
// Identity Services, and the folder picker. Browser only.
//
// Not yet run against Google: it needs the OSUBB Cloud project. Written from
// developers.google.com/identity/oauth2/web/reference/js-reference and
// developers.google.com/workspace/drive/picker (checked 2026-12-07).

export const DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export type GoogleSettings = {
  clientId: string;
  pickerApiKey: string;
  /** The Cloud project number, which the picker calls the app id. */
  projectNumber: string;
};

/** The three public values, or null when this build has none (e.g. local). */
export function googleSettings(): GoogleSettings | null {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const pickerApiKey = process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY;
  const projectNumber = process.env.NEXT_PUBLIC_GOOGLE_PROJECT_NUMBER;
  if (!clientId || !pickerApiKey || !projectNumber) return null;
  return { clientId, pickerApiKey, projectNumber };
}

// Just the parts of Google's globals used here.
type TokenResponse = {
  access_token?: string;
  expires_in?: number | string;
  error?: string;
  error_description?: string;
};
type TokenClient = {
  callback: (response: TokenResponse) => void;
  error_callback?: (error: { type: string }) => void;
  requestAccessToken(override?: { prompt?: string }): void;
};
type PickerData = Record<string, unknown> & { action?: string };
type PickerBuilder = {
  addView(view: unknown): PickerBuilder;
  enableFeature(feature: unknown): PickerBuilder;
  setOAuthToken(token: string): PickerBuilder;
  setDeveloperKey(key: string): PickerBuilder;
  setAppId(id: string): PickerBuilder;
  setLocale(locale: string): PickerBuilder;
  setTitle(title: string): PickerBuilder;
  setCallback(cb: (data: PickerData) => void): PickerBuilder;
  build(): { setVisible(visible: boolean): void };
};
type GooglePicker = {
  DocsView: new (viewId: unknown) => {
    setIncludeFolders(v: boolean): unknown;
    setSelectFolderEnabled(v: boolean): unknown;
    setEnableDrives(v: boolean): unknown;
    setMimeTypes(types: string): unknown;
  };
  PickerBuilder: new () => PickerBuilder;
  ViewId: Record<string, unknown>;
  Feature: Record<string, unknown>;
  Action: Record<string, string>;
  Response: Record<string, string>;
  Document: Record<string, string>;
};
type GoogleGlobal = {
  accounts?: {
    oauth2?: {
      initTokenClient(config: {
        client_id: string;
        scope: string;
        callback: (response: TokenResponse) => void;
        error_callback?: (error: { type: string }) => void;
      }): TokenClient;
    };
  };
  picker?: GooglePicker;
};
type GapiGlobal = { load(name: string, callback: () => void): void };

const w = () =>
  globalThis as unknown as { google?: GoogleGlobal; gapi?: GapiGlobal };

const scripts = new Map<string, Promise<void>>();

function loadScript(src: string): Promise<void> {
  let loading = scripts.get(src);
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => {
        scripts.delete(src);
        reject(new Error(`Nu s-a putut încărca ${src}`));
      };
      document.head.appendChild(el);
    });
    scripts.set(src, loading);
  }
  return loading;
}

/** Loads both Google scripts. Call early, so the click can open the popup at once. */
export async function loadGoogleScripts(): Promise<void> {
  await Promise.all([
    loadScript("https://accounts.google.com/gsi/client"),
    loadScript("https://apis.google.com/js/api.js").then(
      () => new Promise<void>((resolve) => w().gapi!.load("picker", resolve)),
    ),
  ]);
}

export class GoogleTokenError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = "GoogleTokenError";
  }
}

/**
 * Asks Google for a short-lived Drive token. Holds a valid token so a second
 * Export in the same visit needs no new consent. `request` must be called
 * straight from a click: it opens Google's popup synchronously.
 */
export class DriveTokens {
  private client: TokenClient | null = null;
  private token: { value: string; expiresAt: number } | null = null;

  constructor(private readonly clientId: string) {}

  /** A token valid for at least two more minutes, if one is held. */
  held(now = Date.now()): string | null {
    return this.token && this.token.expiresAt - 120_000 > now
      ? this.token.value
      : null;
  }

  forget(): void {
    this.token = null;
  }

  request(): Promise<string> {
    const held = this.held();
    if (held) return Promise.resolve(held);
    const oauth2 = w().google?.accounts?.oauth2;
    if (!oauth2) return Promise.reject(new GoogleTokenError("not_loaded"));
    return new Promise((resolve, reject) => {
      this.client ??= oauth2.initTokenClient({
        client_id: this.clientId,
        scope: DRIVE_FILE_SCOPE,
        callback: () => {},
      });
      this.client.callback = (response) => {
        if (response.error || !response.access_token) {
          reject(new GoogleTokenError(response.error ?? "no_token"));
          return;
        }
        const seconds = Number(response.expires_in ?? 3600);
        this.token = {
          value: response.access_token,
          expiresAt: Date.now() + seconds * 1000,
        };
        resolve(response.access_token);
      };
      this.client.error_callback = (error) =>
        reject(new GoogleTokenError(error.type));
      this.client.requestAccessToken();
    });
  }
}

export type PickedFolder = { id: string; name: string };

/** Opens Google's picker for a folder, shared drives included. Null if cancelled. */
export function pickFolder({
  accessToken,
  settings,
}: {
  accessToken: string;
  settings: GoogleSettings;
}): Promise<PickedFolder | null> {
  const picker = w().google?.picker;
  if (!picker) return Promise.reject(new GoogleTokenError("not_loaded"));
  return new Promise((resolve) => {
    const view = new picker.DocsView(picker.ViewId.DOCS);
    view.setIncludeFolders(true);
    view.setSelectFolderEnabled(true);
    view.setEnableDrives(true);
    view.setMimeTypes("application/vnd.google-apps.folder");

    let builder = new picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(accessToken)
      .setDeveloperKey(settings.pickerApiKey)
      .setAppId(settings.projectNumber)
      .setLocale("ro")
      .setTitle("Alege dosarul pentru export")
      .setCallback((data) => {
        if (data.action === picker.Action.PICKED) {
          const docs = data[picker.Response.DOCUMENTS] as
            Record<string, string>[] | undefined;
          const doc = docs?.[0];
          resolve(
            doc
              ? {
                  id: doc[picker.Document.ID],
                  name: doc[picker.Document.NAME] ?? "",
                }
              : null,
          );
        } else if (data.action === picker.Action.CANCEL) {
          resolve(null);
        }
      });
    // Needed by older picker versions to list shared drives; skipped if absent.
    if (picker.Feature.SUPPORT_DRIVES !== undefined)
      builder = builder.enableFeature(picker.Feature.SUPPORT_DRIVES);
    builder.build().setVisible(true);
  });
}
