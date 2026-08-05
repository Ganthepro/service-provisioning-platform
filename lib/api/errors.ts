import { isApiError } from "./client";

/**
 * Splitting a server rejection into per-field errors and form-level lines.
 *
 * A 400 from this API is an array of class-validator messages, each starting
 * with the field name — and often **several for the same field**:
 *
 *   ["microserviceId should not be empty",
 *    "microserviceId must be a mongodb id",
 *    "version should not be empty"]
 *
 * so they are joined, not overwritten. Messages naming something that is not a
 * form field (`deployedBy` comes from the acting-as picker; "Invalid ObjectId"
 * names nothing) fall through to the form-level list.
 */
export interface MappedApiError {
  fields: Record<string, string>;
  form: string[];
}

export function mapApiError(
  error: unknown,
  fields: readonly string[],
): MappedApiError {
  if (!isApiError(error)) {
    return {
      fields: {},
      form: [
        error instanceof Error
          ? error.message
          : "The request could not be completed.",
      ],
    };
  }

  // Only 400 carries field-shaped messages. 404 and 422 are about the route.
  if (!error.isValidation) return { fields: {}, form: error.messages };

  const byField: Record<string, string[]> = {};
  const form: string[] = [];

  for (const message of error.messages) {
    const head = message.split(" ", 1)[0];
    if (head && fields.includes(head)) {
      (byField[head] ??= []).push(message);
    } else {
      form.push(message);
    }
  }

  return {
    fields: Object.fromEntries(
      Object.entries(byField).map(([field, messages]) => [
        field,
        messages.join(" · "),
      ]),
    ),
    form,
  };
}

/** Turn any thrown value into the list of lines the error panels render. */
export function toMessages(error: unknown): string[] {
  if (isApiError(error)) return error.messages;
  if (error instanceof Error) return [error.message];
  return ["The request could not be completed."];
}
