import { SendMailClient } from "zeptomail";
import { maskEmail, maskEmailsInText } from "@/lib/mask-email";

export type SendEmailInput = {
  to: { email: string; name: string };
  subject: string;
  htmlBody: string;
  replyTo?: { email: string; name: string };
  /** Extra MIME headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
};

// The zeptomail SDK doesn't consistently reject with an Error instance:
// validation failures reject with a plain string, and API-level failures
// (e.g. an unverified sender domain) reject with the raw parsed JSON error
// body from ZeptoMail. This normalizes all of those shapes into a readable
// string so callers never end up with an unhelpful "Unknown error".
async function describeSendMailError(err: unknown): Promise<string> {
  if (err instanceof Response) {
    let body = "";
    try {
      body = await err.text();
    } catch {
      // leave body empty if it can't be read
    }
    return `HTTP ${err.status} ${err.statusText}${body ? `: ${body}` : ""}`;
  }

  if (typeof err === "string") {
    return err;
  }

  if (err instanceof Error) {
    const data = (err as { data?: unknown }).data;
    return data ? `${err.message}: ${JSON.stringify(data)}` : err.message;
  }

  if (err && typeof err === "object") {
    try {
      return JSON.stringify(err);
    } catch {
      // fall through to String(err) below
    }
  }

  return String(err);
}

export async function sendEmail({ to, subject, htmlBody, replyTo, headers }: SendEmailInput) {
  const client = new SendMailClient({
    url: "https://api.zeptomail.com/v1.1/email",
    token: process.env.ZEPTOMAIL_API_KEY!,
  });

  try {
    return await client.sendMail({
      from: {
        address: process.env.ZEPTOMAIL_FROM_EMAIL!,
        name: "StaticIso",
      },
      to: [
        {
          email_address: {
            address: to.email,
            name: to.name,
          },
        },
      ],
      subject,
      htmlbody: htmlBody,
      ...(replyTo ? { reply_to: [{ address: replyTo.email, name: replyTo.name }] } : {}),
      ...(headers ? { mime_headers: headers } : {}),
    });
  } catch (err) {
    const reason = await describeSendMailError(err);
    console.error("[sendEmail] ZeptoMail send failed:", {
      to: maskEmail(to.email),
      subject: maskEmailsInText(subject),
      reason: maskEmailsInText(reason),
    });
    throw new Error(reason);
  }
}
