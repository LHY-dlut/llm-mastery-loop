import assert from "node:assert/strict";

const baseUrl = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";
const results = [];

async function request(name, path, body, validate, timeoutMs = 150000) {
  const startedAt = Date.now();
  const response = await fetch(`${baseUrl}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${name} failed (${response.status}): ${JSON.stringify(data)}`);
  validate(data);
  const elapsedMs = Date.now() - startedAt;
  results.push({ name, elapsedMs });
  console.log(`PASS ${name} (${elapsedMs}ms)`);
  return data;
}

const config = await request("config", "/api/config", undefined, (data) => {
  assert.equal(data.hasApiKey, true);
  assert.equal(data.knowledgeVersion, "2026.07.10-02");
  assert.equal(data.interactionModel, "deepseek-v4-pro");
  assert.equal(data.studyModel, "deepseek-v4-flash");
});

const materialRequest = {
  taskId: "live-smoke-dpo",
  taskTitle: "DPO loss derivation and implementation",
  category: "LLM alignment",
  isLeetcode: false,
  taskType: "theory",
  tags: ["DPO", "RLHF", "KL"],
  sourceRefs: ["paper-dpo-001"],
  forceRefresh: true,
};

const material = await request("study material", "/api/generate-study-material", materialRequest, (data) => {
  assert.equal(data.type, "theory");
  assert.ok(data.passCriteria.mustExplain.length > 0);
  assert.ok(data.passCriteria.mustImplement.length > 0);
  assert.ok(data.codeDrill.hiddenChecks.length > 0);
  assert.ok(data.citations.some((citation) => citation.verified && citation.trustLevel >= 4));
});

await request("study material cache", "/api/generate-study-material", { ...materialRequest, forceRefresh: false }, (data) => {
  assert.equal(data.cached, true);
});

await request("logic check", "/api/logic-check", {
  title: "Scaled dot-product attention",
  category: "Transformer",
  content: "Assume independent zero-mean unit-variance Q and K coordinates. The dot product variance is d_k, so division by sqrt(d_k) restores unit variance before softmax.",
}, (data) => {
  assert.equal(typeof data.passed, "boolean");
  assert.ok(Array.isArray(data.issues));
  assert.equal(typeof data.summary, "string");
});

await request("expression optimization", "/api/optimize-expression", {
  topic: "KV Cache",
  rawInput: "KV cache saves previous keys and values so decoding does less repeated work, but it uses memory.",
  context: "The interviewer asked for the engineering trade-off.",
}, (data) => assert.ok(data.optimizedText.length > 20));

await request("study plan", "/api/generate-plan", {
  durationDays: 15,
  dailyHours: 2,
  currentLeetcodeLevel: "Intermediate",
  currentMlLevel: "Intermediate",
  focusAreas: "LLM inference and alignment",
}, (data) => {
  assert.ok(data.weeks.length > 0);
  assert.ok(data.weeks.every((week) => Array.isArray(week.leetcodeTasks) && Array.isArray(week.theoryTasks)));
});

await request("latex conversion", "/api/convert-latex", {
  title: "Attention variance derivation",
  category: "Transformer",
  content: "Derive Var(q dot k)=d_k under independent unit-variance coordinates and explain the square-root scaling.",
}, (data) => {
  assert.ok(data.latexCode.length > 20);
  assert.ok(data.summary.length > 10);
});

await request("progress analysis", "/api/analyze-progress", {
  completedLeetcodeCount: 2,
  completedTheoryCount: 1,
  totalLeetcodeCount: 98,
  totalTheoryCount: 139,
  logs: [{ title: "Attention", studyHours: 2 }],
  weakPoints: [{ title: "DPO", weaknessReasons: ["formula_cannot_derive"] }],
}, (data) => {
  assert.ok(data.assessment.length > 0);
  assert.ok(data.recommendations.length > 0);
  assert.ok(Array.isArray(data.criticalFlaws));
  assert.ok(data.nextAction.length > 0);
});

const codeReview = await request("code review", "/api/code-review", {
  taskTitle: "Scaled Dot-Product Attention",
  taskCategory: "Transformer",
  codeDrill: material.codeDrill,
  code: "def attention(q, k, v):\n    import math\n    scores = q @ k.transpose(-1, -2) / math.sqrt(q.shape[-1])\n    return scores.softmax(dim=-1) @ v",
}, (data) => {
  assert.equal(typeof data.passed, "boolean");
  assert.ok(data.correctness.score >= 1 && data.correctness.score <= 5);
  assert.ok(data.complexity.score >= 1 && data.complexity.score <= 5);
});

const job = await request("job analysis", "/api/jobs/analyze", {
  pastedText: "Example AI Lab is hiring an LLM Algorithm Intern in Shanghai. Candidates should understand Transformer attention, PyTorch, LoRA, DPO, RAG and Python. Experience with vLLM or open-source projects is preferred. A published paper is a bonus, not a hard requirement.",
}, (data) => {
  assert.ok(data.id.startsWith("job_"));
  assert.ok(data.requirements.length > 0);
  assert.ok(data.requirements.every((item) => ["required", "preferred", "bonus", "inferred"].includes(item.strength)));
});

await request("market summary", "/api/jobs/market-summary", { jobs: [job] }, (data) => {
  assert.equal(data.totalJobs, 1);
  assert.ok(Array.isArray(data.topSkills));
});

const interviewStart = await request("mock interview", "/api/mock-interview", {
  topic: "DPO loss derivation and implementation",
  mode: "level3",
  messages: [{ role: "user", content: "I am ready. Ask one focused question." }],
  passCriteria: material.passCriteria,
  taskContext: { taskId: "live-smoke-dpo", title: "DPO loss derivation and implementation", category: "LLM alignment", tags: ["DPO"], sourceRefs: ["paper-dpo-001"] },
}, (data) => assert.ok(data.reply.length > 10));

await request("interview evaluation", "/api/evaluate-interview", {
  topic: "DPO loss derivation and implementation",
  mode: "level3",
  messages: [
    { role: "model", content: interviewStart.reply },
    { role: "user", content: "DPO rewrites the KL-regularized reward optimum into a preference likelihood. The loss is the negative log-sigmoid of beta times the policy log-ratio difference between chosen and rejected responses relative to the reference model. Beta controls deviation from the reference. Unlike PPO it is offline and avoids an explicit reward model and rollout loop, but it depends on preference data coverage and has no online exploration. I would implement stable log-prob gathering with response masking and compare chosen/rejected sequence log-probabilities." },
  ],
  passCriteria: material.passCriteria,
  taskContext: { taskId: "live-smoke-dpo", title: "DPO loss derivation and implementation", category: "LLM alignment", tags: ["DPO"], sourceRefs: ["paper-dpo-001"] },
}, (data) => {
  assert.ok(["pass", "partial", "fail"].includes(data.result));
  assert.equal(Object.keys(data.scores).length, 4);
  assert.ok(Array.isArray(data.passCriteriaResults));
  assert.equal(data.referenceTrustSatisfied, true);
});

await request("weekly report", "/api/weekly-report", {
  leetcodeTasks: [],
  theoryTasks: [{ title: "DPO", status: "Reviewing", isMistake: true, weaknessReasons: ["formula_cannot_derive"], interviewWeight: 5 }],
  logs: [],
  dailyLoop: { leetcode: 0, theory: 1, mock: 1 },
}, (data) => {
  assert.ok(data.demotedTasks.includes("DPO"));
  assert.ok(data.topFlaws.includes("formula_cannot_derive"));
});

console.log(JSON.stringify({ ok: true, model: config.model, codeReviewPassed: codeReview.passed, calls: results }, null, 2));
