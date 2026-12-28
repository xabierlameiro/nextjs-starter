import { describe, expect, it } from "vitest";
import { findSecretMatch, scanSecrets } from "./scan-secrets.mjs";

const githubTokenFixture = ["ghp", "abcdefghijklmnopqrstuvwxyz0123456789"].join(
  "_",
);

describe("scan-secrets", () => {
  it("should detect known secret patterns", () => {
    const match = findSecretMatch(`const token = "${githubTokenFixture}";`);

    expect(match?.label).toBe("GitHub personal access token");
  });

  it("should return blocked result when a secret exists", () => {
    const result = scanSecrets("AKIA1234567890ABCDEF");

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("AWS access key ID");
  });

  it("should allow safe content", () => {
    const result = scanSecrets('const greeting = "hello world";');

    expect(result.isAllowed).toBe(true);
  });

  it("should skip scanning when allowlist marker includes a reason", () => {
    const content = [
      "// allow-secret-scan: false positive in test fixture",
      `const token = "${githubTokenFixture}";`,
    ].join("\n");
    const result = scanSecrets(content);

    expect(result.isAllowed).toBe(true);
  });

  it("should limit an allowlist comment to the next line", () => {
    const content = [
      "// allow-secret-scan: false positive in test fixture",
      "const other = 1;",
      `const token = "${githubTokenFixture}";`,
    ].join("\n");

    expect(scanSecrets(content).isAllowed).toBe(false);
  });

  // Built from parts so that the scan does not stop this file from being committed.
  it.each([
    ["Anthropic key", ["sk", "ant", "api03", "aB3_dE6-".repeat(12)].join("-")],
    ["Resend key", ["re", "aB3dE6gH", "aB3dE6gHiJ9kLmN2pQrS5tUv"].join("_")],
    ["camel case name", `const api${"Key"} = "aB3dE6gHiJ9kLmN2pQrS5tUv";`],
    ["shell export", `export API_${"TOKEN"}=aB3dE6gHiJ9kLmN2pQrS5tUv`],
    ["postgres url", `postgres:${"//"}app:correcthorse@db/app`],
    [
      "url on a host that starts like localhost",
      `postgres:${"//"}app:correcthorse@localhost.example.com/app`,
    ],
    ["redis url", `redis:${"//"}:correcthorse@cache:6379`],
    ["encrypted key", `-----BEGIN ENCRYPTED ${"PRIVATE"} KEY-----`],
  ])("should detect a credential: %s", (_name, content) => {
    expect(scanSecrets(content).isAllowed).toBe(false);
  });

  it.each([
    "redis://localhost:6379",
    "postgres://localhost:5432/app",
    `postgresql:${"//"}postgres:postgres@localhost:5432/app`,
    `redis:${"//"}:development@127.0.0.1:6379`,
    "const apiKey = env.API_KEY;",
    "re_exported_component_name",
  ])("should allow %s", (content) => {
    expect(scanSecrets(content).isAllowed).toBe(true);
  });

  it("should detect unquoted values in dotenv files", () => {
    const value = "abcdefghij0123456789";
    expect(scanSecrets(`LOG=1\nWEBHOOK_SECRET_KEY=${value}`).isAllowed).toBe(
      false,
    );
    expect(scanSecrets("# UPSTASH_REDIS_REST_TOKEN=").isAllowed).toBe(true);
  });

  it("should not skip scanning when marker text appears without reason", () => {
    const content = [
      "allow-secret-scan",
      `const token = "${githubTokenFixture}";`,
    ].join("\n");
    const result = scanSecrets(content);

    expect(result.isAllowed).toBe(false);
  });

  it("should detect private key material", () => {
    const pemHeader = `-----BEGIN RSA ${"PRIVATE KEY"}`;
    const result = scanSecrets(`${pemHeader}-----\nMIIEowIBAAKCAQEA...`);

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("Private key material");
  });

  it("should detect OpenAI project-scoped API key", () => {
    const projectKey = `sk-proj-${"A".repeat(100)}`;
    const result = scanSecrets(
      `const client = new OpenAI({ apiKey: "${projectKey}" });`,
    );

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("OpenAI project-scoped API key");
  });

  it("should detect Stripe test secret key", () => {
    const stripeTestKey = `sk_test_${"A".repeat(24)}`;
    const result = scanSecrets(`STRIPE_SECRET_KEY=${stripeTestKey}`);

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("Stripe test secret key");
  });

  it("should detect Twilio Account SID", () => {
    // Construct from parts so the scanner doesn't flag the test file itself
    const accountSid = ["AC", "1234567890abcdef1234567890abcdef"].join("");
    const result = scanSecrets(`const accountSid = '${accountSid}';`);

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("Twilio Account SID");
  });

  it("should detect npm automation token", () => {
    const npmToken = `npm_${"a".repeat(36)}`;
    const result = scanSecrets(`//registry.npmjs.org/:_authToken=${npmToken}`);

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("npm automation token");
  });

  it("should detect PostgreSQL connection string with password", () => {
    // Construct from parts so the scanner doesn't flag the test file itself
    const dbUrl = [
      "postgresql://myuser:",
      "fakep4ssword@db.example.com:5432/mydb",
    ].join("");
    const result = scanSecrets(`DATABASE_URL="${dbUrl}"`);

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe(
      "PostgreSQL connection string with password",
    );
  });

  it("should detect Slack webhook URL", () => {
    // Construct from parts so the scanner doesn't flag the test file itself
    const slackBase = `https://hooks.${"slack"}.com`;
    const result = scanSecrets(
      `const webhookUrl = '${slackBase}/services/T00000000/B00000000/XXXXXXXXXXXX';`,
    );

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("Slack webhook URL");
  });

  it("should detect Google API key", () => {
    // Construct from parts so the scanner doesn't flag the test file itself
    const googleKey = ["AIzaS", "yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"].join(
      "",
    );
    const result = scanSecrets(`const apiKey = "${googleKey}";`);

    expect(result.isAllowed).toBe(false);
    expect(result.match?.label).toBe("Google API key");
  });

  const value = "aB3dE6gH9jK2mN5pQ8sT1vW4";

  it.each([
    ["quoted password", `DB_PASSWORD="${value}"`],
    ["quoted provider key", `STRIPE_KEY="${value}"`],
    ["indented variable", `  API_KEY=${value}`],
    ["variable in a YAML list", `  - API_KEY=${value}`],
    ["GitLab token", `glpat-${value}`],
    ["GitHub user token", `ghu_${"a".repeat(36)}`],
    ["temporary AWS key", `ASIA${"ABCDEFGHIJKLMNOP"}`],
  ])("should detect a %s", (_name, content) => {
    expect(scanSecrets(content).isAllowed).toBe(false);
  });

  it.each([
    'const STORAGE_KEY = "contact-form-draft-value";',
    'const WRONG_PASSWORD = "The password is not correct";',
    'DB_PASSWORD="${DATABASE_PASSWORD_FROM_CI}"',
  ])("should allow %s", (content) => {
    expect(scanSecrets(content).isAllowed).toBe(true);
  });

  it.each([
    ["upper-case text", "A"],
    ["blank lines", "\n"],
  ])("should scan long %s quickly", (_name, character) => {
    const start = performance.now();
    scanSecrets(character.repeat(100_000));
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
