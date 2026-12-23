/**
 * @vitest-environment node
 */
import { describe, expect, it, vi } from "vitest";
import type { HealthResponse } from "./route";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  connection: vi.fn().mockResolvedValue(undefined),
}));

import { GET } from "./route";

describe("GET /api/health", () => {
  it("should return HTTP 200 with status ok and an ISO 8601 timestamp", async () => {
    const response = await GET();
    const body = (await response.json()) as HealthResponse;

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/,
    );
  });

  it("should keep answering under heavy traffic", async () => {
    const responses = await Promise.all(Array.from({ length: 200 }, GET));
    expect(responses.every(({ status }) => status === 200)).toBe(true);
  });
});
