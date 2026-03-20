const DIMENSIONS = {
  clarity: {
    weight: 0.3,
    checks: [
      {
        when: (prompt) => prompt.length >= 40,
        points: 35,
        message: "Adds enough detail to communicate the main request."
      },
      {
        when: (prompt) => /\b(explain|generate|summari[sz]e|compare|write|analy[sz]e|list|draft|evaluate|create|design)\b/i.test(prompt),
        points: 35,
        message: "Uses a clear instruction verb."
      },
      {
        when: (prompt) => /[.?!:]/.test(prompt),
        points: 30,
        message: "Includes punctuation that helps separate the request."
      }
    ],
    suggestions: [
      "State the task with a direct action verb such as explain, compare, draft, or evaluate.",
      "Add a little more detail so the goal is unmistakable."
    ]
  },
  context: {
    weight: 0.25,
    checks: [
      {
        when: (prompt) => /\bfor\b|\babout\b|\bwith\b|\busing\b|\bbased on\b|\bcontext\b/i.test(prompt),
        points: 40,
        message: "Provides some situational context."
      },
      {
        when: (prompt) => /\b(audience|customer|team|students|beginners|experts|engineers|executives)\b/i.test(prompt),
        points: 25,
        message: "Identifies an audience or stakeholder."
      },
      {
        when: (prompt) => /\b(goal|outcome|need|want|because|so that)\b/i.test(prompt),
        points: 35,
        message: "Explains the desired outcome."
      }
    ],
    suggestions: [
      "Add background such as who this is for, what it should cover, or why you need it.",
      "Mention the intended audience or use case to improve relevance."
    ]
  },
  constraints: {
    weight: 0.2,
    checks: [
      {
        when: (prompt) => /\b(max|minimum|at least|at most|under|within|exactly|no more than|less than)\b/i.test(prompt),
        points: 35,
        message: "Defines measurable boundaries."
      },
      {
        when: (prompt) => /\b(json|table|bullet|outline|markdown|csv|email|sql|javascript|python|typescript)\b/i.test(prompt),
        points: 35,
        message: "Specifies an output format or medium."
      },
      {
        when: (prompt) => /\b(do not|don't|avoid|without|only|must|should)\b/i.test(prompt),
        points: 30,
        message: "Includes explicit requirements or prohibitions."
      }
    ],
    suggestions: [
      "Add constraints such as length, format, tone, or things the response must avoid.",
      "Specify the exact structure you want back, like bullets, JSON, or a table."
    ]
  },
  specificity: {
    weight: 0.25,
    checks: [
      {
        when: (prompt) => /\d/.test(prompt),
        points: 30,
        message: "Uses concrete numbers or quantities."
      },
      {
        when: (prompt) => /(“|"|')/.test(prompt),
        points: 20,
        message: "References a literal example or exact phrase."
      },
      {
        when: (prompt) => prompt.split(/\s+/).filter(Boolean).length >= 12,
        points: 25,
        message: "Contains enough detail to narrow interpretation."
      },
      {
        when: (prompt) => /\b(example|include|mention|focus on|prioritiz[e]?|cover|step-by-step|criteria)\b/i.test(prompt),
        points: 25,
        message: "Names concrete content expectations."
      }
    ],
    suggestions: [
      "Replace vague words with concrete examples, quantities, or criteria.",
      "Call out the exact topics, sections, or examples you want included."
    ]
  }
};

function scoreDimension(prompt, config) {
  let score = 0;
  const strengths = [];

  for (const check of config.checks) {
    if (check.when(prompt)) {
      score += check.points;
      strengths.push(check.message);
    }
  }

  return {
    score: Math.min(100, score),
    strengths
  };
}

function buildSuggestions(dimensions) {
  return Object.entries(dimensions)
    .filter(([, details]) => details.score < 70)
    .sort((a, b) => a[1].score - b[1].score)
    .flatMap(([name]) => DIMENSIONS[name].suggestions)
    .slice(0, 4);
}

function normalizePrompt(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function evaluatePrompt(rawPrompt) {
  const prompt = normalizePrompt(rawPrompt);

  if (!prompt) {
    return {
      overallScore: 0,
      rating: "insufficient",
      promptLength: 0,
      dimensions: Object.fromEntries(
        Object.keys(DIMENSIONS).map((key) => [key, { score: 0, strengths: [] }])
      ),
      suggestions: [
        "Provide the prompt text you want evaluated.",
        "Include the task, context, and desired output so it can be scored."
      ]
    };
  }

  const dimensions = Object.fromEntries(
    Object.entries(DIMENSIONS).map(([name, config]) => [name, scoreDimension(prompt, config)])
  );

  const weightedScore = Object.entries(dimensions).reduce((total, [name, details]) => {
    return total + details.score * DIMENSIONS[name].weight;
  }, 0);

  const overallScore = Math.round(weightedScore);
  const rating = overallScore >= 85
    ? "excellent"
    : overallScore >= 70
      ? "strong"
      : overallScore >= 50
        ? "needs work"
        : "insufficient";

  return {
    overallScore,
    rating,
    promptLength: prompt.length,
    dimensions,
    suggestions: buildSuggestions(dimensions)
  };
}
