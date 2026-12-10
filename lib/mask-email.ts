/** Partially hides an email address: "jan@example.com" becomes "j***@example.com". */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return at > 0 ? `${email[0]}***${email.slice(at)}` : "***";
}

/** Masks every email address inside a longer text, such as an error message from another service. */
export function maskEmailsInText(text: string): string {
  return text.replace(/[^\s@"'<>()[\]{},;:=]+@[^\s@"'<>()[\]{},;:=]+/g, maskEmail);
}
