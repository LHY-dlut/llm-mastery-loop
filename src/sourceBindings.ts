import { TaskSourceBinding, TheoryTask } from "./types";
import { getSupplementalBindingsForTask } from "./data/supplementalSources";

export const SOURCE_CATALOG_VERSION = "2026.07.11-github-sources-v1";

const WDN_URL = "https://github.com/wdndev/llm_interview_note";
const JUNVATE_URL = "https://github.com/Junvate/LLM-Algorithm-Intern-Guide";

const foundationBinding: TaskSourceBinding = {
  sourceId: "llm_interview_note",
  sourceRole: "foundation",
  sourceUrl: WDN_URL,
  trustLevel: 3,
  lastCheckedAt: "2026-07-10",
};

const hotspotRules: Array<{ pattern: RegExp; refId: string }> = [
  { pattern: /attention|mha|mqa|gqa|mla|注意力/i, refId: "junvate-architecture-attention" },
  { pattern: /rope|位置编码/i, refId: "junvate-architecture-rope" },
  { pattern: /kv cache|pagedattention|显存|fp16|bf16|量化/i, refId: "junvate-inference-memory" },
  { pattern: /rag|rerank|retriev|chunk|mcp|agent|检索|智能体/i, refId: "junvate-rag-agent" },
  { pattern: /lora|qlora|dora|adalora|p-tuning|微调|灾难性遗忘/i, refId: "junvate-finetuning" },
  { pattern: /ppo|dpo|grpo|rlhf|reward|kl|entropy|强化学习|对齐/i, refId: "junvate-alignment" },
  { pattern: /deepseek|qwen|moe|scaling law/i, refId: "junvate-frontier-models" },
  { pattern: /deepspeed|verl|llama-factory|手撕|代码|框架选型/i, refId: "junvate-engineering-code" },
];

/** External-source topics that strengthen an existing task instead of creating another checklist item. */
export const CANONICAL_TASK_ALIASES: Record<string, string> = {
  "lin-mqa-gqa": "th-mha",
  "lin-kvcache-calc": "th-kv-cache",
  "lin-pagedattn": "th-kv-cache",
  "lin-quant-method": "th-quantization",
  "lin-sft-loss": "th-sft",
  "lin-rlhf-flow": "th-rlhf",
  "lin-rm-design": "th-rlhf",
  "lin-ppotrain": "th-rlhf",
  "lin-rag-arch": "th-rag",
  "aig-norm-position": "th-normalization",
  "aig-alignment-survey": "th-rlhf",
  "aig-attn-why": "th-attention",
};

const hotspotVocabulary = [
  "MHA", "MQA", "GQA", "MLA", "RoPE", "KV Cache", "PagedAttention", "FP16", "BF16",
  "RAG", "Rerank", "MCP", "Agent", "LoRA", "QLoRA", "DoRA", "PPO", "DPO", "GRPO",
  "DeepSeek", "Qwen", "MoE", "SGLang", "代码手撕",
];

export const getCanonicalTaskId = (taskId: string) => CANONICAL_TASK_ALIASES[taskId] || taskId;

const inferCompetencyId = (task: TheoryTask): string | undefined => {
  const text = `${task.id} ${task.title} ${task.category}`;
  if (task.track === "ml_foundations" && task.module) return `ml-${task.module.replaceAll("_", "-")}`;
  if (/attention|mha|mqa|gqa|mla|注意力/i.test(text)) return "attention-family";
  if (/rope|位置编码/i.test(text)) return "position-encoding-rope";
  if (/kv cache|pagedattention/i.test(text)) return "inference-kv-cache";
  if (/ppo|dpo|grpo|rlhf|reward model|对齐/i.test(text)) return "alignment-policy-optimization";
  if (/rag|retriev|rerank|chunk|检索/i.test(text)) return "rag-retrieval-pipeline";
  if (/mcp|agent|react|智能体/i.test(text)) return "agent-tool-protocol";
  if (/lora|qlora|dora|adalora|p-tuning|微调/i.test(text)) return "parameter-efficient-finetuning";
  if (/量化|quant|fp16|bf16|fp8|int8|int4/i.test(text)) return "precision-and-quantization";
  return task.competencyId;
};

const extractHotspotTags = (text: string) => hotspotVocabulary.filter((tag) =>
  text.toLowerCase().includes(tag.toLowerCase())
);

const hotspotBinding = (refId: string): TaskSourceBinding => ({
  sourceId: "junvate_intern_guide",
  sourceRole: "interview_hotspot",
  sourceUrl: JUNVATE_URL,
  refId,
  trustLevel: 3,
  freshnessWeight: 5,
  lastCheckedAt: "2026-07-10",
});

const mergeBindings = (bindings: TaskSourceBinding[]) => {
  const byKey = new Map<string, TaskSourceBinding>();
  bindings.forEach((binding) => byKey.set(`${binding.sourceId}:${binding.sourceTopicId || binding.refId || "root"}`, binding));
  return [...byKey.values()];
};

const bindingForExternalTopic = (task: TheoryTask): TaskSourceBinding => {
  if (task.id.startsWith("aig-")) {
    const hotspot = hotspotRules.find((rule) => rule.pattern.test(`${task.title} ${(task.tags || []).join(" ")}`));
    return {
      ...hotspotBinding(hotspot?.refId || "junvate-engineering-code"),
      sourceTopicId: task.id,
    };
  }
  return { ...foundationBinding, sourceTopicId: task.id };
};

export function applySourceBindings(task: TheoryTask): TheoryTask {
  const text = `${task.title} ${task.category} ${(task.tags || []).join(" ")}`;
  const hotspotText = `${task.title} ${(task.tags || []).join(" ")}`;
  const generated: TaskSourceBinding[] = [];
  const hasExplicitSupplementalContract = task.id.startsWith("core-");
  if (!hasExplicitSupplementalContract) {
    if (task.id.startsWith("lin-") || /attention|transformer|rope|moe|训练|推理|lora|ppo|dpo|rag|agent|评测/i.test(text)) {
      generated.push(foundationBinding);
    }
    hotspotRules.forEach((rule) => {
      if (rule.pattern.test(hotspotText)) generated.push(hotspotBinding(rule.refId));
    });
    generated.push(...getSupplementalBindingsForTask(task));
  }
  const hasHotspot = generated.some((binding) => binding.sourceRole === "interview_hotspot");
  return {
    ...task,
    competencyId: inferCompetencyId(task),
    interviewWeight: hasHotspot
      ? Math.max(task.interviewWeight || 3, 4) as TheoryTask["interviewWeight"]
      : task.interviewWeight,
    hotspotTags: hasHotspot
      ? [...new Set([...(task.hotspotTags || []), ...extractHotspotTags(hotspotText)])]
      : task.hotspotTags,
    sourceBindings: mergeBindings([...(task.sourceBindings || []), ...generated]),
  };
}

/** Build one task catalog, attaching external sources to canonical tasks before adding genuinely new topics. */
export function buildUnifiedTheoryCatalog(baseTasks: TheoryTask[], externalTopics: TheoryTask[]): TheoryTask[] {
  const byId = new Map(baseTasks.map((task) => {
    const normalized = applySourceBindings(task);
    return [normalized.id, normalized] as const;
  }));

  externalTopics.forEach((topic) => {
    const canonicalId = getCanonicalTaskId(topic.id);
    const binding = bindingForExternalTopic(topic);
    const existing = byId.get(canonicalId);
    if (existing) {
      const hotspot = binding.sourceRole === "interview_hotspot";
      const combinedText = `${topic.title} ${(topic.tags || []).join(" ")}`;
      byId.set(canonicalId, applySourceBindings({
        ...existing,
        interviewWeight: hotspot ? 5 : existing.interviewWeight,
        hotspotTags: hotspot
          ? [...new Set([...(existing.hotspotTags || []), ...extractHotspotTags(combinedText)])]
          : existing.hotspotTags,
        sourceBindings: mergeBindings([...(existing.sourceBindings || []), binding]),
      }));
      return;
    }

    byId.set(topic.id, applySourceBindings({
      ...topic,
      interviewWeight: binding.sourceRole === "interview_hotspot" ? 5 : topic.interviewWeight,
      hotspotTags: binding.sourceRole === "interview_hotspot" ? extractHotspotTags(topic.title) : topic.hotspotTags,
      sourceBindings: mergeBindings([...(topic.sourceBindings || []), binding]),
    }));
  });

  return [...byId.values()];
}
