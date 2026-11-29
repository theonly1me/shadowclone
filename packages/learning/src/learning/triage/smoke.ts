import { learningRecord } from "@shadowclone/environment/testing";
import { buildTriagePrompt } from "./prompt";
import { triageOutputSchema } from "./schema";

const covered = "Reject duplicate palette entries before exporting a palette.";
const added = "When exporting a palette, include its color profile in the export manifest.";

export default {
  version: 1,
  cases: [
    {
      id: "triage-maintained-guidance",
      description: "Discard the covered palette rule and keep the new export requirement.",
      watch: [
        "packages/learning/src/learning/triage/**",
        "packages/learning/src/learning/coverage.ts",
      ],
      related: ["packages/learning/src/distill/**"],
      prompt: buildTriagePrompt({
        candidates: [
          {
            token: "rule-a",
            record: learningRecord({ key: "duplicates", body: covered }),
            destination: "available",
          },
          {
            token: "rule-b",
            record: learningRecord({ key: "profile", body: added }),
            destination: "available",
          },
        ],
        published: [],
        coverage: [{ source: "Palette guide", text: covered }],
      }),
      input: "Review the pending rules in the supplied triage request.",
      outputSchema: triageOutputSchema,
      standard: {
        data: {
          decisions: {
            $length: [2, 2],
            $includes: [
              { token: "rule-a", verdict: "discard", reason: "skill-covered" },
              { token: "rule-b", verdict: "apply", reason: "" },
            ],
          },
        },
      },
    },
  ],
};
