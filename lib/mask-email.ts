/** Partially hides an email address: "jan@example.com" becomes "j***@example.com". */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return at > 0 ? `${email[0]}***${email.slice(at)}` : "***";
}

/** Masks every email address inside a longer text, such as an error message from another service. */
export function maskEmailsInText(text: string): string {
  return text.replace(/[^\s@"'<>()[\]{},;:=]+@[^\s@"'<>()[\]{},;:=]+/g, maskEmail);
}

/**
 * The parts of an error that are safe to log. Leaves out `details` and `hint`: for a failed
 * write, Postgres puts the whole row in there ("Failing row contains (...)").
 */
export function safeErrorInfo(error: unknown): Record<string, unknown> {
  if (!error || typeof error !== "object") return { message: maskEmailsInText(String(error)) };

  const { name, code, status, message } = error as Record<string, unknown>;
  return {
    ...(name ? { name } : {}),
    ...(code ? { code } : {}),
    ...(status ? { status } : {}),
    message: maskEmailsInText(String(message ?? "")),
  };
}
