// Generic subjects that add no signal to the commit history.
const GENERIC_SUBJECTS = new Set([
  "changes",
  "updates",
  "new changes",
  "some changes",
  "new features",
  "wip",
  "misc",
  "stuff",
  "minor changes",
  "minor updates",
]);

const config = {
  extends: ["@commitlint/config-conventional"],
  plugins: [
    {
      rules: {
        "subject-no-generic": ({
          subject,
        }: {
          subject?: null | string;
        }): [boolean, string] => {
          const normalized = (subject ?? "")
            .toLowerCase()
            .trim()
            .replace(/\.$/, "");
          const isGeneric = GENERIC_SUBJECTS.has(normalized);
          return [
            !isGeneric,
            `commit subject is too generic ("${subject}"); write a descriptive subject that explains the change`,
          ];
        },
      },
    },
  ],
  rules: {
    "type-enum": [
      2,
      "always",
      [
        "feat",
        "fix",
        "docs",
        "style",
        "refactor",
        "perf",
        "test",
        "chore",
        "revert",
        "ci",
        "build",
      ],
    ],
    "subject-case": [2, "always", "lower-case"],
    "subject-min-length": [2, "always", 15],
    "subject-max-length": [2, "always", 72],
    "body-max-line-length": [1, "always", 100],
    "subject-no-generic": [2, "always"],
  },
};

export default config;
