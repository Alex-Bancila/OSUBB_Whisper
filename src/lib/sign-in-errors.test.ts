import { describe, expect, it } from "vitest";
import { NOT_ON_LIST, signInErrorMessage } from "./sign-in-errors";

const read = (s: string) => signInErrorMessage(new URLSearchParams(s));

describe("signInErrorMessage", () => {
  it("is null when there is no error", () => {
    expect(read("id=abc")).toBeNull();
  });

  it("recognises the allow-list refusal", () => {
    const description = encodeURIComponent(NOT_ON_LIST);
    expect(
      read(
        `error=access_denied&error_code=unexpected_failure&error_description=${description}`,
      ),
    ).toBe(NOT_ON_LIST);
  });

  it("never shows text taken from the address", () => {
    const message = read(
      "error=server_error&error_description=Contul+t%C4%83u+e+blocat%2C+scrie+la+x%40evil.example",
    );
    expect(message).toBe("Conectarea nu a reușit. Încearcă din nou.");
  });

  it("explains an expired link", () => {
    expect(read("error=access_denied&error_code=otp_expired")).toMatch(
      /expirat/,
    );
  });
});
