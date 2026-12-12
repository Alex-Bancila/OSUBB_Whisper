// The Google Doc Export, minus the parts that need Google's browser scripts:
// splitting a long Transcript into Docs, and uploading text as a Google Doc.
//
// Not yet run against Google: it needs the OSUBB Cloud project. Sources are in
// docs/stage-1-technical-notes.md ("Google Drive and the folder picker").

/**
 * A Google Doc holds at most 1.02 million characters (Drive help, "Files you
 * can store in Google Drive"). Parts stay well below that. At up to 3 bytes a
 * character this also keeps each upload under the 5 MB multipart limit.
 */
export const MAX_DOC_CHARS = 900_000;

const UPLOAD_URL =
  "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink";

export const GOOGLE_DOC_MIME = "application/vnd.google-apps.document";

/**
 * Splits text into parts of at most `maxChars`, breaking at a blank line
 * where possible, else at a line break, else at a space, else anywhere.
 */
export function splitIntoParts(
  text: string,
  maxChars = MAX_DOC_CHARS,
): string[] {
  if (maxChars < 1) throw new Error("maxChars must be positive");
  const parts: string[] = [];
  let rest = text;
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars + 1);
    let cut = window.lastIndexOf("\n\n");
    let skip = 2;
    if (cut <= 0) {
      cut = window.lastIndexOf("\n");
      skip = 1;
    }
    if (cut <= 0) {
      cut = window.lastIndexOf(" ");
      skip = 1;
    }
    if (cut <= 0 || cut > maxChars) {
      cut = maxChars;
      skip = 0;
    }
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut + skip);
  }
  parts.push(rest);
  return parts;
}

/** "Ședința CD" for one part; "Ședința CD (partea 2 din 3)" for several. */
export function partName(title: string, index: number, count: number): string {
  return count === 1 ? title : `${title} (partea ${index + 1} din ${count})`;
}

export type CreatedDoc = { id: string; name: string; webViewLink: string };

export type GoogleExportErrorKind =
  /** The token expired or was revoked; ask for a new one. */
  | "auth"
  /** No right to create a file in the picked folder, or it is gone. */
  | "folder"
  | "other";

export class GoogleExportError extends Error {
  constructor(
    readonly kind: GoogleExportErrorKind,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "GoogleExportError";
  }
}

/** The body of a multipart upload: JSON metadata, then the text. */
export function multipartBody({
  name,
  folderId,
  text,
  boundary,
}: {
  name: string;
  folderId: string | null;
  text: string;
  boundary: string;
}): string {
  const metadata = {
    name,
    mimeType: GOOGLE_DOC_MIME,
    ...(folderId ? { parents: [folderId] } : {}),
  };
  return [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "",
    text,
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

/**
 * Creates one Google Doc from plain text. `folderId` null puts it in the
 * user's My Drive.
 */
export async function createGoogleDoc({
  accessToken,
  name,
  folderId,
  text,
  fetchFn = fetch,
  boundary = `transcriere-${crypto.randomUUID()}`,
}: {
  accessToken: string;
  name: string;
  folderId: string | null;
  text: string;
  fetchFn?: typeof fetch;
  boundary?: string;
}): Promise<CreatedDoc> {
  const response = await fetchFn(UPLOAD_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody({ name, folderId, text, boundary }),
  });
  if (!response.ok) {
    const detail = await errorMessage(response);
    const kind: GoogleExportErrorKind =
      response.status === 401
        ? "auth"
        : (response.status === 403 || response.status === 404) && folderId
          ? "folder"
          : "other";
    throw new GoogleExportError(kind, response.status, detail);
  }
  const data = (await response.json()) as Partial<CreatedDoc>;
  if (!data.id)
    throw new GoogleExportError(
      "other",
      response.status,
      "Google nu a întors documentul creat.",
    );
  return {
    id: data.id,
    name: data.name ?? name,
    webViewLink:
      data.webViewLink ?? `https://docs.google.com/document/d/${data.id}/edit`,
  };
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: { message?: string } };
    if (data.error?.message) return data.error.message;
  } catch {
    // Not JSON; fall through.
  }
  return `HTTP ${response.status}`;
}

/**
 * Exports the text as one Doc, or several if it is too long, in order.
 * Reports each Doc as it is created, so a failure part-way leaves the
 * finished ones visible.
 */
export async function exportAsGoogleDocs({
  accessToken,
  title,
  folderId,
  text,
  onCreated,
  fetchFn,
  maxChars = MAX_DOC_CHARS,
}: {
  accessToken: string;
  title: string;
  folderId: string | null;
  text: string;
  onCreated?: (doc: CreatedDoc) => void;
  fetchFn?: typeof fetch;
  maxChars?: number;
}): Promise<CreatedDoc[]> {
  const parts = splitIntoParts(text, maxChars);
  const docs: CreatedDoc[] = [];
  for (const [i, part] of parts.entries()) {
    const doc = await createGoogleDoc({
      accessToken,
      name: partName(title, i, parts.length),
      folderId,
      text: part,
      fetchFn,
    });
    docs.push(doc);
    onCreated?.(doc);
  }
  return docs;
}
