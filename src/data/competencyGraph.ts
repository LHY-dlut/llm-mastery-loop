import { CompetencyMapping, CompetencyNode, EvidenceType, TargetRole } from "../types";

export const competencyGraph: CompetencyNode[] = [
  { id: "math_foundation", title: "数学基础", description: "概率统计、线性代数、优化理论。", targetRoles: ["llm_algorithm", "training_engineer"] },
  { id: "model_architecture", title: "模型架构", description: "Transformer、LLaMA、DeepSeek、MoE、MLA。", targetRoles: ["llm_algorithm", "inference_engineer"] },
  { id: "training_engineering", title: "训练工程", description: "Pretraining、SFT、PEFT、分布式训练与评估。", targetRoles: ["training_engineer", "llm_algorithm"] },
  { id: "post_training", title: "后训练", description: "Reward Model、PPO、DPO、GRPO、蒸馏。", targetRoles: ["llm_algorithm", "training_engineer"] },
  { id: "inference_serving", title: "推理部署", description: "KV Cache、量化、vLLM、Serving、吞吐延迟。", targetRoles: ["inference_engineer", "llm_algorithm"] },
  { id: "agent_rag", title: "Agent / RAG", description: "Retrieval、LangGraph、Memory、Tools、评估。", targetRoles: ["agent_engineer", "llm_algorithm"] },
  { id: "interview_execution", title: "面试能力", description: "公式推导、代码手撕、项目答辩、表达抗压。", targetRoles: ["llm_algorithm", "training_engineer", "inference_engineer", "agent_engineer"] },
];

const defaultEvidence: EvidenceType[] = ["latex_derivation", "level3_interview", "delayed_review"];

const mapping = (
  competencyId: string,
  targetRole: TargetRole,
  prerequisites: string[],
  evidenceRequired: EvidenceType[] = defaultEvidence
): CompetencyMapping => ({
  competencyId,
  targetRole,
  prerequisites,
  evidenceRequired,
});

export const inferCompetencyMapping = (task: { title: string; category: string; tags?: string[]; track?: string; codeDrill?: unknown }): CompetencyMapping => {
  const text = `${task.title} ${task.category} ${(task.tags || []).join(" ")} ${task.track || ""}`.toLowerCase();
  if (/kv cache|flashattention|vllm|quantization|serving|prefill|decoding|pagedattention/.test(text)) {
    return mapping("inference_serving", "inference_engineer", ["model_architecture"], ["latex_derivation", "level3_interview", "complexity_analysis", "delayed_review"]);
  }
  if (/dpo|ppo|grpo|rlhf|reward|preference|distillation/.test(text)) {
    return mapping("post_training", "llm_algorithm", ["math_foundation", "model_architecture"], ["latex_derivation", "level3_interview", "delayed_review"]);
  }
  if (/agent|rag|retrieval|langchain|langgraph|tool|memory|react/.test(text)) {
    return mapping("agent_rag", "agent_engineer", ["model_architecture"], ["level3_interview", "project_defense", "delayed_review"]);
  }
  if (/pretraining|sft|lora|qlora|distributed|evaluation|tokenizer/.test(text)) {
    return mapping("training_engineering", "training_engineer", ["model_architecture"], task.codeDrill ? ["latex_derivation", "level3_interview", "code_drill", "delayed_review"] : defaultEvidence);
  }
  if (/attention|transformer|llama|deepseek|moe|mla|rope|layernorm|rmsnorm|mha|gqa/.test(text)) {
    return mapping("model_architecture", "llm_algorithm", ["math_foundation"], task.codeDrill ? ["latex_derivation", "level3_interview", "code_drill", "delayed_review"] : defaultEvidence);
  }
  if (/leetcode|array|tree|graph|dynamic programming|sliding window|hash|stack|heap|binary/.test(text)) {
    return mapping("interview_execution", "llm_algorithm", [], ["code_drill", "complexity_analysis", "level3_interview", "delayed_review"]);
  }
  return mapping("interview_execution", "llm_algorithm", ["math_foundation"], defaultEvidence);
};
