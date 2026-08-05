/**
 * Validation mirroring the NestJS DTOs, down to the class-validator phrasing,
 * so the console's error rendering is exercised against realistic messages.
 */

export const SERVICE_NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function required(
  value: unknown,
  field: string,
  errors: string[],
): void {
  if (value === undefined || value === null || value === "") {
    errors.push(`${field} should not be empty`);
  }
}

export function isUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isEmail(value: unknown): boolean {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export const PASSWORD_MESSAGE =
  "password must be at least 8 characters and contain an uppercase letter, a lowercase letter, a number and a symbol";

export function isStrongPassword(value: unknown): boolean {
  if (typeof value !== "string" || value.length < 8) return false;
  return (
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
}

export function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

export function enumMessage(field: string, allowed: readonly string[]): string {
  return `${field} must be one of the following values: ${allowed.join(", ")}`;
}
