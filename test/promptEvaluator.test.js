import test from "node:test";
import assert from "node:assert/strict";

import { evaluatePrompt } from "../promptEvaluator.js";

test("returns empty-state feedback for missing prompt text", () => {
  const result = evaluatePrompt("");

  assert.equal(result.overallScore, 0);
  assert.equal(result.rating, "insufficient");
  assert.equal(result.promptLength, 0);
  assert.equal(result.suggestions.length, 2);
});

test("scores detailed prompts higher than vague ones", () => {
  const vague = evaluatePrompt("Help me");
  const detailed = evaluatePrompt(
    "Create a markdown outline for a 3-minute onboarding talk for new engineers, include 4 bullet points, use a friendly tone, and avoid jargon."
  );

  assert.ok(detailed.overallScore > vague.overallScore);
  assert.equal(detailed.rating, "strong");
  assert.ok(detailed.dimensions.constraints.score >= 65);
  assert.ok(detailed.dimensions.context.score >= 60);
});

test("provides targeted suggestions for weak prompts", () => {
  const result = evaluatePrompt("Summarize AI");

  assert.ok(result.suggestions.length > 0);
  assert.ok(result.suggestions.some((suggestion) => suggestion.includes("context") || suggestion.includes("audience") || suggestion.includes("format")));
});
