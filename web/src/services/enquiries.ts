export type EnquiryDraft = { name: string; email: string; occasion: string; message: string };
export interface EnquiryGateway {
  submit(draft: EnquiryDraft, signal?: AbortSignal): Promise<{ reference: string }>;
}
// No submit adapter is connected. Saving a draft never sends a request.
const key = 'handa.enquiry-draft.v1';
export function loadEnquiryDraft(): EnquiryDraft {
  const empty = { name: '', email: '', occasion: 'Wedding', message: '' };
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!value || !Object.keys(empty).every((field) => typeof value[field] === 'string'))
      return empty;
    return {
      name: value.name.slice(0, 100),
      email: value.email.slice(0, 254),
      occasion: value.occasion,
      message: value.message.slice(0, 2000),
    };
  } catch {
    return empty;
  }
}
export function saveEnquiryDraft(form: FormData) {
  const values = Object.fromEntries(form);
  localStorage.setItem(key, JSON.stringify({ ...values, savedAt: new Date().toISOString() }));
}
