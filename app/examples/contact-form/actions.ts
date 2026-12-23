"use server";

import { z } from "zod";
import { createServerActionGuard } from "@/lib/server-action-abuse-guard";
import type { ApiResponse } from "@/types";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(100, "Use 100 characters or fewer."),
  email: z.email("Enter an email address such as ana@example.com."),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters.")
    .max(2000, "Use 2000 characters or fewer."),
});

type ContactValues = z.infer<typeof contactSchema>;

export type ContactFormState = {
  result: ApiResponse<{ name: string }> | null;
  /** Sent back so the form keeps what the user typed after an error. */
  values: ContactValues;
};

const guard = createServerActionGuard({
  name: "contact-form",
  max: 10,
  windowMs: 60_000,
});

function getText(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

export async function sendMessage(
  _previousState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const values = {
    name: getText(formData, "name"),
    email: getText(formData, "email"),
    message: getText(formData, "message"),
  };

  const limit = await guard.check();
  if (limit.isErr()) {
    return { result: { success: false, error: limit.error.message }, values };
  }

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    return {
      result: {
        success: false,
        error: "Check the highlighted fields.",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      },
      values,
    };
  }

  // Store or send parsed.data here. This example only confirms it.
  return {
    result: { success: true, data: { name: parsed.data.name } },
    values: { name: "", email: "", message: "" },
  };
}
