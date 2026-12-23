/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { err, ok, RateLimitError } from "@/lib/errors";

const { checkMock } = vi.hoisted(() => ({ checkMock: vi.fn() }));

vi.mock("@/lib/server-action-abuse-guard", () => ({
  createServerActionGuard: () => ({ check: checkMock }),
}));

import { type ContactFormState, sendMessage } from "./actions";

const emptyValues = { name: "", email: "", message: "" };
const validValues = {
  name: "Ana",
  email: "ana@example.com",
  message: "Hello from the test.",
};
const initialState: ContactFormState = { result: null, values: emptyValues };

function submit(values: Record<string, Blob | string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(values)) {
    formData.set(name, value);
  }
  return sendMessage(initialState, formData);
}

describe("sendMessage", () => {
  beforeEach(() => {
    checkMock.mockResolvedValue(ok(undefined));
  });

  it("should accept valid input and clear the form", async () => {
    expect(await submit(validValues)).toEqual({
      result: { success: true, data: { name: "Ana" } },
      values: emptyValues,
    });
  });

  it("should return field errors and keep what the user typed", async () => {
    const values = { ...validValues, email: "ana" };
    const state = await submit(values);

    expect(state.values).toEqual(values);
    expect(state.result).toMatchObject({
      success: false,
      fieldErrors: { email: [expect.stringContaining("email address")] },
    });
  });

  it("should explain every limit in plain words", async () => {
    const state = await submit({
      name: "a".repeat(101),
      email: "",
      message: "a".repeat(2001),
    });
    expect(state.result).toMatchObject({
      fieldErrors: {
        name: ["Use 100 characters or fewer."],
        email: ["Enter an email address such as ana@example.com."],
        message: ["Use 2000 characters or fewer."],
      },
    });
  });

  it("should reject a file sent in place of text", async () => {
    const state = await submit({ ...validValues, name: new Blob(["x"]) });
    expect(state.result).toMatchObject({
      success: false,
      fieldErrors: { name: ["Enter your name."] },
    });
  });

  it("should stop callers who are over the limit", async () => {
    checkMock.mockResolvedValue(err(new RateLimitError(60)));
    const state = await submit(validValues);

    expect(state.result?.success).toBe(false);
    expect(state.values).toEqual(validValues);
  });
});
