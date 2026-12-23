import { describe, expect, it } from "vitest";
import { secretPatterns } from "./secret-patterns.mjs";

/**
 * Tests for secret-patterns.mts
 * Verifies each regex pattern matches its positive examples and does NOT match
 * safe strings (reduces false-positive risk).
 */

function matchesPattern(patternStr: string, input: string): boolean {
  return new RegExp(patternStr).test(input);
}

/** Get the compiled regex string for a named pattern. Throws if not found. */
function getPattern(label: string): string {
  const entry = secretPatterns.find((p) => p.label === label);
  if (!entry) throw new Error(`Pattern "${label}" not found in secretPatterns`);
  return entry.pattern;
}

describe("secretPatterns", () => {
  it("should export a non-empty array", () => {
    expect(Array.isArray(secretPatterns)).toBe(true);
    expect(secretPatterns.length).toBeGreaterThan(0);
  });

  it("should have label and pattern on every entry", () => {
    for (const entry of secretPatterns) {
      expect(typeof entry.label).toBe("string");
      expect(entry.label.length).toBeGreaterThan(0);
      expect(typeof entry.pattern).toBe("string");
      expect(entry.pattern.length).toBeGreaterThan(0);
    }
  });

  it("should have unique labels", () => {
    const labels = secretPatterns.map((p) => p.label);
    const unique = new Set(labels);
    expect(unique.size).toBe(labels.length);
  });

  it("should have compilable regex patterns", () => {
    for (const { label, pattern } of secretPatterns) {
      expect(
        () => new RegExp(pattern),
        `pattern for "${label}" must compile`,
      ).not.toThrow();
    }
  });

  describe("pattern match coverage", () => {
    it("should match an OpenAI API key", () => {
      const pattern = getPattern("OpenAI API key");
      // Construct dynamically so static secret scanners do not flag test data
      const key = "sk-" + "a".repeat(20);
      expect(matchesPattern(pattern, key)).toBe(true);
      expect(matchesPattern(pattern, "not-a-key")).toBe(false);
    });

    it("should match an OpenAI project-scoped API key", () => {
      const pattern = getPattern("OpenAI project-scoped API key");
      const longKey = "sk-proj-" + "A".repeat(100);
      expect(matchesPattern(pattern, longKey)).toBe(true);
      expect(matchesPattern(pattern, "sk-proj-short")).toBe(false);
    });

    it("should match an Anthropic API key", () => {
      const pattern = getPattern("Anthropic API key");
      expect(matchesPattern(pattern, "sk-ant-" + "a".repeat(40))).toBe(true);
      expect(matchesPattern(pattern, "sk-ant-short")).toBe(false);
    });

    it("should match a GitHub personal access token", () => {
      const pattern = getPattern("GitHub personal access token");
      expect(matchesPattern(pattern, "ghp_" + "a".repeat(36))).toBe(true);
      expect(matchesPattern(pattern, "ghp_short")).toBe(false);
    });

    it("should match a GitHub OAuth token", () => {
      const pattern = getPattern("GitHub OAuth token");
      expect(matchesPattern(pattern, "gho_" + "a".repeat(36))).toBe(true);
    });

    it("should match a GitHub app token", () => {
      const pattern = getPattern("GitHub app token");
      expect(matchesPattern(pattern, "ghs_" + "a".repeat(36))).toBe(true);
    });

    it("should match a GitHub fine-grained PAT", () => {
      const pattern = getPattern("GitHub fine-grained PAT");
      expect(matchesPattern(pattern, "github_pat_" + "a".repeat(82))).toBe(
        true,
      );
      expect(matchesPattern(pattern, "github_pat_short")).toBe(false);
    });

    it("should match an AWS access key ID", () => {
      const pattern = getPattern("AWS access key ID");
      // Construct dynamically so static secret scanners do not flag test data
      const awsKeyId = "AKIA" + "A".repeat(16);
      expect(matchesPattern(pattern, awsKeyId)).toBe(true);
      expect(matchesPattern(pattern, "NOTAKIA")).toBe(false);
    });

    it("should match an AWS secret access key assignment", () => {
      const pattern = getPattern("AWS secret access key assignment");
      // Build dynamically so static secret scanners don't flag test data
      const line = [
        "AWS_SECRET_ACCESS_KEY",
        "=",
        '"',
        "A".repeat(40),
        '"',
      ].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });

    it("should match a Stripe live secret key", () => {
      const pattern = getPattern("Stripe live secret key");
      expect(matchesPattern(pattern, "sk_live_" + "a".repeat(24))).toBe(true);
    });

    it("should match a Stripe test secret key", () => {
      const pattern = getPattern("Stripe test secret key");
      expect(matchesPattern(pattern, "sk_test_" + "a".repeat(24))).toBe(true);
    });

    it("should match a Stripe live restricted key", () => {
      const pattern = getPattern("Stripe live restricted key");
      expect(matchesPattern(pattern, "rk_live_" + "a".repeat(24))).toBe(true);
    });

    it("should match an AUTH_SECRET assignment", () => {
      const pattern = getPattern("Auth secret assignment");
      const line = ["AUTH_SECRET", "=", '"', "x".repeat(20), '"'].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
      const short = ["AUTH_SECRET", "=", '"', "x".repeat(4), '"'].join("");
      expect(matchesPattern(pattern, short)).toBe(false);
    });

    it("should match a NEXTAUTH_SECRET assignment", () => {
      const pattern = getPattern("NextAuth secret assignment");
      const line = ["NEXTAUTH_SECRET", "=", '"', "x".repeat(20), '"'].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });

    it("should match a JWT_SECRET assignment", () => {
      const pattern = getPattern("JWT secret assignment");
      const line = ["JWT_SECRET", "=", '"', "x".repeat(20), '"'].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });

    it("should match a generic token/secret/api_key assignment", () => {
      const pattern = getPattern("Generic token assignment");
      const apiKey = ["MY_API_KEY", "=", '"', "x".repeat(20), '"'].join("");
      const token = ["MY_TOKEN", "=", '"', "x".repeat(20), '"'].join("");
      const secret = ["MY_SECRET", "=", '"', "x".repeat(20), '"'].join("");
      expect(matchesPattern(pattern, apiKey)).toBe(true);
      expect(matchesPattern(pattern, token)).toBe(true);
      expect(matchesPattern(pattern, secret)).toBe(true);
    });

    it("should match a PostgreSQL connection string with password (8+ char pw)", () => {
      const pattern = getPattern("PostgreSQL connection string with password");
      // Construct dynamically so static secret scanners don't flag test data
      const host = "db.example.com";
      const pw = "testpwd" + "12"; // 9 chars — satisfies [^@\s]{8,}
      const url = `postgresql://dbuser:${pw}@${host}/mydb`;
      expect(matchesPattern(pattern, url)).toBe(true);
      // Short password should NOT match
      const shortUrl = `postgresql://dbuser:abc@${host}/mydb`;
      expect(matchesPattern(pattern, shortUrl)).toBe(false);
    });

    it("should match a MySQL connection string with password (8+ char pw)", () => {
      const pattern = getPattern("MySQL connection string with password");
      const pw = "testpwd" + "12";
      expect(
        matchesPattern(pattern, `mysql://dbuser:${pw}@db.example.com/mydb`),
      ).toBe(true);
    });

    it("should match a MongoDB connection string with password (8+ char pw)", () => {
      const pattern = getPattern("MongoDB connection string with password");
      const pw = "testpwd" + "12";
      expect(
        matchesPattern(pattern, `mongodb://dbuser:${pw}@db.example.com/mydb`),
      ).toBe(true);
      expect(
        matchesPattern(
          pattern,
          `mongodb+srv://dbuser:${pw}@db.example.com/mydb`,
        ),
      ).toBe(true);
    });

    it("should match a Bearer token in Authorization header", () => {
      const pattern = getPattern("Bearer token in Authorization header");
      const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9test";
      expect(matchesPattern(pattern, `Authorization: Bearer ${token}`)).toBe(
        true,
      );
    });

    it("should match private key material", () => {
      const pattern = getPattern("Private key material");
      // Construct dynamically so static secret scanners do not flag test data
      const dash5 = "-".repeat(5);
      const rsa = [dash5, "BEGIN RSA PRIVATE KEY", dash5].join("");
      const plain = [dash5, "BEGIN PRIVATE KEY", dash5].join("");
      const ec = [dash5, "BEGIN EC PRIVATE KEY", dash5].join("");
      const openssh = [dash5, "BEGIN OPENSSH PRIVATE KEY", dash5].join("");
      expect(matchesPattern(pattern, rsa)).toBe(true);
      expect(matchesPattern(pattern, plain)).toBe(true);
      expect(matchesPattern(pattern, ec)).toBe(true);
      expect(matchesPattern(pattern, openssh)).toBe(true);
    });

    it("should match a Vercel token assignment", () => {
      const pattern = getPattern("Vercel token assignment");
      const line = ["VERCEL_TOKEN", "=", '"', "a".repeat(24), '"'].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });

    it("should match a Supabase service role key assignment", () => {
      const pattern = getPattern("Supabase service role key assignment");
      const line = [
        "SUPABASE_SERVICE_ROLE_KEY",
        "=",
        '"',
        "x".repeat(35),
        '"',
      ].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });

    it("should match a Resend API key", () => {
      const pattern = getPattern("Resend API key");
      expect(matchesPattern(pattern, "re_" + "a".repeat(20))).toBe(true);
    });

    it("should match a SendGrid API key", () => {
      const pattern = getPattern("SendGrid API key");
      expect(
        matchesPattern(pattern, "SG." + "a".repeat(22) + "." + "b".repeat(43)),
      ).toBe(true);
    });

    it("should match a Slack webhook URL", () => {
      const pattern = getPattern("Slack webhook URL");
      const url =
        "https://hooks.slack.com/services/ABCDEFGH/IJKLMNOP/QRSTUVWXYZ";
      expect(matchesPattern(pattern, url)).toBe(true);
    });

    it("should match a Slack token", () => {
      const pattern = getPattern("Slack token");
      expect(matchesPattern(pattern, "xoxb-12345678901-0987654321")).toBe(true);
      expect(matchesPattern(pattern, "xoxa-some-token-value")).toBe(true);
    });

    it("should match a Hugging Face API token", () => {
      const pattern = getPattern("Hugging Face API token");
      expect(matchesPattern(pattern, "hf_" + "A".repeat(37))).toBe(true);
    });

    it("should match a Google API key", () => {
      const pattern = getPattern("Google API key");
      expect(matchesPattern(pattern, "AIza" + "0".repeat(35))).toBe(true);
    });

    it("should match a Replicate API token", () => {
      const pattern = getPattern("Replicate API token");
      expect(matchesPattern(pattern, "r8_" + "A".repeat(40))).toBe(true);
    });

    it("should match a Twilio Account SID", () => {
      const pattern = getPattern("Twilio Account SID");
      expect(matchesPattern(pattern, "AC" + "0".repeat(32))).toBe(true);
    });

    it("should match an npm automation token", () => {
      const pattern = getPattern("npm automation token");
      expect(matchesPattern(pattern, "npm_" + "A".repeat(36))).toBe(true);
    });

    it("should match an Azure Storage account key", () => {
      const pattern = getPattern("Azure Storage account key");
      expect(
        matchesPattern(pattern, "AccountKey=" + "A".repeat(86) + "=="),
      ).toBe(true);
    });

    it("should match an Azure Storage SAS token", () => {
      const pattern = getPattern("Azure Storage SAS token");
      expect(matchesPattern(pattern, "sig=" + "A".repeat(43))).toBe(true);
    });

    it("should match a Cloudflare API key assignment", () => {
      const pattern = getPattern("Cloudflare API key assignment");
      const line1 = [
        "CLOUDFLARE_API_TOKEN",
        "=",
        '"',
        "x".repeat(15),
        '"',
      ].join("");
      const line2 = ["CLOUDFLARE_API_KEY", "=", '"', "x".repeat(15), '"'].join(
        "",
      );
      expect(matchesPattern(pattern, line1)).toBe(true);
      expect(matchesPattern(pattern, line2)).toBe(true);
    });

    it("should match a Datadog API key assignment", () => {
      const pattern = getPattern("Datadog API key assignment");
      const line = ["DD_API_KEY", "=", '"', "a".repeat(32), '"'].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });

    it("should match a Datadog application key assignment", () => {
      const pattern = getPattern("Datadog application key assignment");
      const line = ["DD_APP_KEY", "=", '"', "a".repeat(40), '"'].join("");
      expect(matchesPattern(pattern, line)).toBe(true);
    });
  });
});
