import { connection, NextResponse } from "next/server";
import { z } from "zod";

// Zod schema validates and narrows the shape at runtime before it leaves the process.
const healthResponseSchema = z.object({
  status: z.literal("ok"),
  timestamp: z.string(),
});

// Shape of the JSON body returned by the health endpoint.
export type HealthResponse = z.infer<typeof healthResponseSchema>;

// Used for load balancer and uptime monitor health checks only.
// Name and version are intentionally omitted from the response to reduce info disclosure.
// Not rate limited: a shared limit would let anyone make the probe fail and take the instance down.
export async function GET(): Promise<NextResponse<HealthResponse>> {
  await connection();

  return NextResponse.json(
    healthResponseSchema.parse({
      status: "ok",
      timestamp: new Date().toISOString(),
    }),
  );
}
