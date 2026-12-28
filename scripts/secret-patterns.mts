/** A password for a database on the same machine is not a secret. */
const NOT_LOCAL = String.raw`(?!(?:localhost|127\.0\.0\.1)(?:[:/\s"']|$))`;

export const secretPatterns = [
  {
    label: "OpenAI API key",
    pattern: "sk-[a-zA-Z0-9]{20,}",
  },
  {
    label: "OpenAI project-scoped API key",
    pattern: "sk-proj-[A-Za-z0-9_-]{100,}",
  },
  {
    label: "Anthropic API key",
    pattern: "sk-ant-[a-zA-Z0-9_-]{40,}",
  },
  {
    label: "GitHub personal access token",
    pattern: "ghp_[a-zA-Z0-9]{36}",
  },
  {
    label: "GitHub OAuth token",
    pattern: "gho_[a-zA-Z0-9]{36}",
  },
  {
    label: "GitHub app token",
    pattern: "gh[su]_[a-zA-Z0-9]{36}",
  },
  {
    label: "GitLab token",
    pattern: "glpat-[a-zA-Z0-9_-]{20,}",
  },
  {
    label: "GitHub fine-grained PAT",
    pattern: "github_pat_[a-zA-Z0-9_]{82}",
  },
  {
    label: "AWS access key ID",
    pattern: "(?:AKIA|ASIA)[0-9A-Z]{16}",
  },
  {
    label: "AWS secret access key assignment",
    pattern: String.raw`AWS_SECRET_ACCESS_KEY\s*=\s*["'][A-Za-z0-9/+=]{40}["']`,
  },
  {
    label: "Stripe live secret key",
    pattern: "sk_live_[a-zA-Z0-9]{24,}",
  },
  {
    label: "Stripe test secret key",
    pattern: "sk_test_[a-zA-Z0-9]{24,}",
  },
  {
    label: "Stripe live restricted key",
    pattern: "rk_live_[a-zA-Z0-9]{24,}",
  },
  {
    label: "Auth secret assignment",
    pattern: String.raw`AUTH_SECRET\s*=\s*["'][^"']{16,}`,
  },
  {
    label: "NextAuth secret assignment",
    pattern: String.raw`NEXTAUTH_SECRET\s*=\s*["'][^"']{16,}`,
  },
  {
    label: "JWT secret assignment",
    pattern: String.raw`JWT_SECRET\s*=\s*["'][^"']{16,}`,
  },
  {
    label: "Generic token assignment",
    pattern: String.raw`(TOKEN|SECRET|API_KEY|SECRET_KEY)\s*=\s*["'][^"']{16,}["']`,
  },
  {
    label: "Generic password assignment",
    pattern: String.raw`PASSWORD\s*=\s*["'][^\s"'$<{]{16,}["']`,
  },
  {
    // Mixed case and a digit, so that names such as "contact-form-draft" are allowed.
    label: "Generic key assignment",
    pattern: String.raw`_KEY\s*=\s*["'](?=[^"']*[a-z])(?=[^"']*[A-Z])(?=[^"']*\d)[^\s"'$<{]{16,}["']`,
  },
  {
    label: "Unquoted dotenv secret",
    pattern: String.raw`(?:^|\n)[ \t]*(?:-[ \t]+)?(?:export[ \t]+)?[A-Z0-9_]*(TOKEN|SECRET|PASSWORD|_KEY)=[^\s"'$<{]{16,}`,
  },
  {
    label: "PostgreSQL connection string with password",
    pattern: String.raw`postgres(?:ql)?://[^:\s]+:[^@\s]{8,}@${NOT_LOCAL}`,
  },
  {
    label: "MySQL connection string with password",
    pattern: String.raw`mysql://[^:]+:[^@\s]{8,}@${NOT_LOCAL}`,
  },
  {
    label: "MongoDB connection string with password",
    pattern: String.raw`mongodb(\+srv)?://[^:]+:[^@\s]{8,}@${NOT_LOCAL}`,
  },
  {
    label: "Redis connection string with password",
    pattern: String.raw`rediss?://[^:\s]*:[^@\s]{8,}@${NOT_LOCAL}`,
  },
  {
    label: "Bearer token in Authorization header",
    pattern: String.raw`Authorization.*Bearer\s+[a-zA-Z0-9+/=_\-]{20,}`,
  },
  {
    label: "Private key material",
    pattern: "-----BEGIN (RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY",
  },
  {
    label: "Vercel token assignment",
    pattern: String.raw`VERCEL_TOKEN\s*=\s*["']["']?[a-zA-Z0-9_\-]{20,}`,
  },
  {
    label: "Supabase service role key assignment",
    pattern: String.raw`SUPABASE_SERVICE_ROLE_KEY\s*=\s*["'][^"']{30,}`,
  },
  {
    label: "Resend API key",
    pattern: String.raw`\bre_(?:[a-zA-Z0-9]{8}_)?[a-zA-Z0-9]{20,}`,
  },
  {
    label: "SendGrid API key",
    pattern: String.raw`SG\.[a-zA-Z0-9_\-]{22}\.[a-zA-Z0-9_\-]{43}`,
  },
  {
    label: "Slack webhook URL",
    pattern: String.raw`https://hooks\.slack\.com/services/[A-Za-z0-9_\-]{8,}/[A-Za-z0-9_\-]{8,}/[A-Za-z0-9_\-]{8,}`,
  },
  {
    label: "Slack token",
    pattern: String.raw`xox[baprs]-[0-9A-Za-z\-]{10,}`,
  },
  {
    label: "Hugging Face API token",
    pattern: "hf_[A-Za-z0-9]{37}",
  },
  {
    label: "Google API key",
    pattern: "AIza[0-9A-Za-z_-]{35}",
  },
  {
    label: "Replicate API token",
    pattern: "r8_[A-Za-z0-9]{40}",
  },
  {
    label: "Twilio Account SID",
    pattern: "AC[0-9a-fA-F]{32}",
  },
  {
    label: "npm automation token",
    pattern: "npm_[A-Za-z0-9]{36}",
  },
  {
    label: "Azure Storage account key",
    pattern: String.raw`AccountKey=[A-Za-z0-9+/]{86}==`,
  },
  {
    label: "Azure Storage SAS token",
    pattern: String.raw`sig=[A-Za-z0-9%+/]{43,}`,
  },
  {
    label: "Cloudflare API key assignment",
    pattern: String.raw`CLOUDFLARE_(API_TOKEN|API_KEY|ACCOUNT_ID)\s*=\s*["'][^"']{10,}["']`,
  },
  {
    label: "Datadog API key assignment",
    pattern: String.raw`DD_API_KEY\s*=\s*["'][a-f0-9]{32}["']`,
  },
  {
    label: "Datadog application key assignment",
    pattern: String.raw`DD_APP_KEY\s*=\s*["'][a-f0-9]{40}["']`,
  },
  {
    label: "API key assignment",
    pattern: String.raw`[aA]pi_?[kK]ey["']?\s*[:=]\s*["'][A-Za-z0-9_\-]{20,}["']`,
  },
];
