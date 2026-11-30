import { contactDetails } from "./service-links";

/**
 * Web3Forms access key (web3forms.com). Left empty on purpose: TDM takes every
 * enquiry on WhatsApp. To also receive them by email, paste a key here; the
 * forms then email first and fall back to WhatsApp if sending fails. The key
 * is public by design (it can only send mail to the inbox it was made for).
 */
export const WEB3FORMS_ACCESS_KEY: string = "";
const emailEnabled = WEB3FORMS_ACCESS_KEY.length > 0;

const ENDPOINT = "https://api.web3forms.com/submit";
const TIMEOUT_MS = 15_000;

/**
 * A hidden field that people never see but form-filling bots do. If it comes
 * back filled in, the enquiry is quietly dropped.
 */
export const HONEYPOT = "company_website";

export type EnquiryFields = Record<string, string>;

/** How each field is labelled in the email and the WhatsApp message. */
const LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  services: "Services",
  service: "Service",
  detail: "Details",
  company: "Company or website",
  message: "Message",
};

/** A form's fields as text; repeated names (checkbox groups) are joined. */
export function readForm(form: HTMLFormElement): EnquiryFields {
  const data = new FormData(form);
  const fields: EnquiryFields = {};
  for (const key of new Set(data.keys())) {
    fields[key] = data
      .getAll(key)
      .map((value) => String(value).trim())
      .filter(Boolean)
      .join(", ");
  }
  return fields;
}

const withoutHoneypot = (fields: EnquiryFields) => {
  const copy = { ...fields };
  delete copy[HONEYPOT];
  return copy;
};

const labelled = (fields: EnquiryFields) =>
  Object.entries(withoutHoneypot(fields))
    .filter(([, value]) => value)
    .map(([key, value]) => [LABELS[key] ?? key, value] as const);

/**
 * Emails the enquiry through Web3Forms. Resolves true once it has been
 * accepted, false if it could not be sent (no key yet, the monthly limit,
 * no connection, the service down), so the caller can offer WhatsApp.
 */
export async function sendEnquiry(source: string, fields: EnquiryFields): Promise<boolean> {
  if (fields[HONEYPOT]) return true; // a bot: act as if it worked, send nothing
  if (!WEB3FORMS_ACCESS_KEY) return false;

  const name = fields["name"] || "Someone";
  const payload = {
    access_key: WEB3FORMS_ACCESS_KEY,
    subject: `New enquiry from ${name} — ${source}`,
    from_name: "TDM Groups website",
    // The visitor is the reply-to address, so Reply answers them directly.
    replyto: fields["email"] ?? "",
    ...Object.fromEntries(labelled(fields)),
    "Sent from": `${source} — ${window.location.href}`,
  };

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const result = (await response.json().catch(() => null)) as { success?: boolean } | null;
    return response.ok && result?.success === true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * The result of sending an enquiry: delivered by email, or handed to WhatsApp
 * (`failed` when that's because the email couldn't be sent).
 */
export type EnquiryOutcome =
  { status: "sent" } | { status: "whatsapp"; link: string; failed: boolean };

/**
 * Sends an enquiry. With no email key (the default) it opens a WhatsApp chat to
 * TDM with the enquiry typed in, so the visitor only has to press send.
 */
export async function submitEnquiry(
  source: string,
  fields: EnquiryFields,
): Promise<EnquiryOutcome> {
  if (fields[HONEYPOT]) return { status: "sent" }; // a bot: act as if it worked
  const link = whatsappEnquiryLink(source, fields);
  if (!emailEnabled) {
    // Opened at once, while it still counts as the visitor's click, so
    // browsers don't block it as a pop-up.
    window.open(link, "_blank", "noopener,noreferrer");
    return { status: "whatsapp", link, failed: false };
  }
  const ok = await sendEnquiry(source, fields);
  return ok ? { status: "sent" } : { status: "whatsapp", link, failed: true };
}

/** A WhatsApp chat to TDM with the enquiry already typed in. */
export function whatsappEnquiryLink(source: string, fields: EnquiryFields) {
  const lines = labelled(fields).map(([label, value]) => `${label}: ${value}`);
  const text = [`Hi TDM, here is my enquiry (${source}).`, "", ...lines].join("\n");
  return `https://wa.me/${contactDetails.whatsapp}?text=${encodeURIComponent(text)}`;
}
