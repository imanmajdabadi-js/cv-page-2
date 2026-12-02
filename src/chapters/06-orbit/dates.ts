const ISO_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Machine-readable value for `<time dateTime>`; null while dates are TODO placeholders. */
export function timeDateTime(start: string, end: string | null): string | null {
  if (!ISO_MONTH.test(start)) return null;
  if (end === null || !ISO_MONTH.test(end)) return start;
  return `${start}/${end}`;
}
