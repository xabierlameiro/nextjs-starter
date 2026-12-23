import type { Metadata } from "next";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Form example",
  description:
    "A form with a Server Action, Zod validation, field errors and a rate limit.",
  alternates: { canonical: "/examples/contact-form" },
};

export default function ContactFormExamplePage() {
  return (
    <main
      className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 p-8"
      id="maincontent"
      tabIndex={-1}
    >
      <h1 className="text-4xl font-bold">Form example</h1>
      <p className="text-muted-foreground">
        The Server Action validates the fields and limits how often you can
        send. Nothing is stored.
      </p>
      <ContactForm />
    </main>
  );
}
