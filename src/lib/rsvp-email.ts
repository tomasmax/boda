// Optional guest email for the confirmation message. Same rule as apps-script/Code.gs (EMAIL_RE) and docs/rsvp-api.md.
export const EMAIL_MAX_LENGTH = 254;
const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/** True when the value is empty (the field is optional) or a well-formed email address. */
export function isValidOptionalEmail(value: string): boolean {
  const v = value.trim();
  return v === '' || (v.length <= EMAIL_MAX_LENGTH && EMAIL_RE.test(v));
}
