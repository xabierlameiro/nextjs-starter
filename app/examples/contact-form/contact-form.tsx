"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { type ContactFormState, sendMessage } from "./actions";

const initialState: ContactFormState = {
  result: null,
  values: { name: "", email: "", message: "" },
};

const fields = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "message", label: "Message", type: "textarea", autoComplete: "off" },
] as const;

const controlClassName =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm aria-invalid:border-destructive";

export function ContactForm() {
  const [{ result, values }, formAction, isPending] = useActionState(
    sendMessage,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const fieldErrors =
    result?.success === false ? result.fieldErrors : undefined;

  // The submit button loses focus while it is disabled. Move it to the first problem, or
  // to the message, so keyboard and screen reader users know what happened.
  useEffect(() => {
    if (!result) return;
    const target =
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]") ??
      formRef.current?.querySelector<HTMLElement>("[data-result]");
    target?.focus();
  }, [result]);

  return (
    // noValidate leaves validation to the action, so there is one set of messages.
    <form action={formAction} className="space-y-5" noValidate ref={formRef}>
      {fields.map(({ name, label, type, autoComplete }) => {
        const error = fieldErrors?.[name]?.[0];
        const control = {
          "aria-describedby": error ? `${name}-error` : undefined,
          "aria-invalid": Boolean(error),
          "aria-required": true,
          autoComplete,
          className: controlClassName,
          defaultValue: values[name],
          id: name,
          name,
        };

        return (
          <div className="space-y-1.5" key={name}>
            <label className="text-sm font-medium" htmlFor={name}>
              {label}
            </label>
            {type === "textarea" ? (
              <textarea rows={5} {...control} />
            ) : (
              <input type={type} {...control} />
            )}
            {error ? (
              <p className="text-sm text-destructive" id={`${name}-error`}>
                {error}
              </p>
            ) : null}
          </div>
        );
      })}
      <Button isLoading={isPending} type="submit">
        Send message
      </Button>
      <div aria-live="polite" className="text-sm">
        {result?.success === false ? (
          <p className="text-destructive" data-result tabIndex={-1}>
            {result.error}
          </p>
        ) : null}
        {result?.success ? (
          <p data-result tabIndex={-1}>
            Thanks, {result.data.name}.
          </p>
        ) : null}
      </div>
    </form>
  );
}
