// After a failed sign-in, Supabase sends the browser back with error_code and
// error_description in the address. Anyone can craft such an address, so its
// text is never shown as it is: it is mapped to one of our own messages.

/** The sign-up hook's refusal (supabase/schemas/10_allowed_users.sql). */
export const NOT_ON_LIST = "Această adresă nu are acces la aplicație.";

export function signInErrorMessage(params: URLSearchParams): string | null {
  const code = params.get("error_code") ?? params.get("error");
  const description = params.get("error_description");
  if (!code && !description) return null;
  if (description?.trim() === NOT_ON_LIST) return NOT_ON_LIST;
  if (code === "otp_expired")
    return "Legătura de conectare a expirat sau a fost deja folosită. Cere una nouă.";
  if (code === "access_denied")
    return "Conectarea a fost anulată sau refuzată.";
  return "Conectarea nu a reușit. Încearcă din nou.";
}
