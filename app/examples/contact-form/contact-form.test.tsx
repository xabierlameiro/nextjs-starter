import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { sendMessageMock } = vi.hoisted(() => ({ sendMessageMock: vi.fn() }));

vi.mock("./actions", () => ({ sendMessage: sendMessageMock }));

import { ContactForm } from "./contact-form";

describe("ContactForm", () => {
  it("should link each error to its field and keep the values", async () => {
    sendMessageMock.mockResolvedValue({
      result: {
        success: false,
        error: "Check the highlighted fields.",
        fieldErrors: { email: ["Enter an email address."] },
      },
      values: { name: "Ana", email: "ana", message: "" },
    });
    render(<ContactForm />);
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(
      await screen.findByText("Check the highlighted fields."),
    ).toBeVisible();
    const email = screen.getByLabelText("Email");
    expect(email).toBeInvalid();
    await waitFor(() => expect(email).toHaveFocus());
    expect(email).toHaveAccessibleDescription("Enter an email address.");
    expect(email).toHaveValue("ana");
    expect(screen.getByLabelText("Name")).toBeValid();
  });

  it("should confirm when the message is accepted", async () => {
    sendMessageMock.mockResolvedValue({
      result: { success: true, data: { name: "Ana" } },
      values: { name: "", email: "", message: "" },
    });
    render(<ContactForm />);
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    const message = await screen.findByText("Thanks, Ana.");
    await waitFor(() => expect(message).toHaveFocus());
  });
});
