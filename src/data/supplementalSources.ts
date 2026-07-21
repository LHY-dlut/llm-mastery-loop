import { TaskSourceBinding, TheoryTask } from "../types";

export const SUPPLEMENTAL_SOURCE_CATALOG_VERSION = "2026.07.11-github-sources-v1";

export interface SupplementalSourceDefinition {
  id: string;
  name: string;
  sourceRole: TaskSourceBinding["sourceRole"];
  sourceUrl: string;
  trustLevel: TaskSourceBinding["trustLevel"];
  tracks: string[];
  license: string;
  checkedAt: string;
}

export const SUPPLEMENTAL_SOURCES: SupplementalSourceDefinition[] = [
  { id: "pytorch_official_tutorials", name: "PyTorch Tutorials", sourceRole: "official_reference", sourceUrl: "https://github.com/pytorch/tutorials", trustLevel: 5, tracks: ["deep_learning_foundations", "pretraining_cpt"], license: "BSD-3-Clause", checkedAt: "2026-07-11" },
  { id: "happy_llm", name: "Happy-LLM", sourceRole: "foundation", sourceUrl: "https://github.com/datawhalechina/happy-llm", trustLevel: 3, tracks: ["llm_fundamentals", "pretraining_cpt"], license: "repository-specific", checkedAt: "2026-07-11" },
  { id: "genai_for_beginners", name: "Generative AI for Beginners", sourceRole: "application_tutorial", sourceUrl: "https://github.com/microsoft/generative-ai-for-beginners", trustLevel: 4, tracks: ["ai_application_engineering", "agent_engineering"], license: "MIT", checkedAt: "2026-07-11" },
  { id: "prompt_engineering_guide", name: "Prompt Engineering Guide", sourceRole: "foundation", sourceUrl: "https://github.com/dair-ai/Prompt-Engineering-Guide", trustLevel: 3, tracks: ["ai_application_engineering"], license: "MIT", checkedAt: "2026-07-11" },
  { id: "rag_from_scratch", name: "RAG from Scratch", sourceRole: "engineering_practice", sourceUrl: "https://github.com/langchain-ai/rag-from-scratch", trustLevel: 4, tracks: ["agent_engineering"], license: "license-not-declared", checkedAt: "2026-07-11" },
  { id: "llama_index_official", name: "LlamaIndex", sourceRole: "official_reference", sourceUrl: "https://github.com/run-llama/llama_index", trustLevel: 5, tracks: ["agent_engineering"], license: "MIT", checkedAt: "2026-07-11" },
  { id: "litellm", name: "LiteLLM", sourceRole: "official_reference", sourceUrl: "https://github.com/BerriAI/litellm", trustLevel: 4, tracks: ["ai_application_engineering"], license: "repository-specific", checkedAt: "2026-07-11" },
  { id: "gpu_puzzles", name: "GPU Puzzles", sourceRole: "code_drill", sourceUrl: "https://github.com/srush/GPU-Puzzles", trustLevel: 3, tracks: ["training_engineering", "pretraining_cpt"], license: "MIT", checkedAt: "2026-07-11" },
  { id: "langfuse", name: "Langfuse", sourceRole: "engineering_practice", sourceUrl: "https://github.com/langfuse/langfuse", trustLevel: 4, tracks: ["ai_application_engineering", "agent_engineering"], license: "MIT except ee folders", checkedAt: "2026-07-11" },
  { id: "owasp_llm_top10", name: "OWASP Top 10 for LLM Applications", sourceRole: "official_reference", sourceUrl: "https://github.com/OWASP/www-project-top-10-for-large-language-model-applications", trustLevel: 5, tracks: ["ai_application_engineering", "agent_engineering"], license: "repository-specific", checkedAt: "2026-07-11" },
];

const sourceById = new Map(SUPPLEMENTAL_SOURCES.map((source) => [source.id, source]));

export const createSupplementalBinding = (sourceId: string, refId: string): TaskSourceBinding => {
  const source = sourceById.get(sourceId);
  if (!source) throw new Error(`Unknown supplemental source: ${sourceId}`);
  return {
    sourceId,
    sourceRole: source.sourceRole,
    sourceUrl: source.sourceUrl,
    refId,
    trustLevel: source.trustLevel,
    lastCheckedAt: source.checkedAt,
  };
};

type SupplementalTaskInput = {
  id: string;
  title: string;
  category: string;
  track: string;
  priority: "P0" | "P1" | "P2";
  sourceIds: Array<[string, string]>;
  subtopics: string[];
  comparisons: string[];
  codeDrills: string[];
  hooks: [string, string, string];
};

const makeSupplementalTask = (input: SupplementalTaskInput): TheoryTask => ({
  id: input.id,
  type: "theory",
  title: input.title,
  category: input.category,
  track: input.track,
  status: "Todo",
  priority: input.priority,
  difficulty: input.priority === "P0" ? "Medium" : "Hard",
  interviewWeight: input.priority === "P0" ? 4 : 3,
  subtopics: input.subtopics,
  comparisonTargets: input.comparisons,
  codeDrills: input.codeDrills,
  passCriteria: {
    mustExplain: input.subtopics.slice(0, 4),
    mustDerive: [],
    mustCompare: input.comparisons,
    mustImplement: input.codeDrills,
    mustDiscussTradeoff: [input.hooks[2]],
  },
  interviewHooks: [
    { level: 1, question: input.hooks[0], focus: "concept" },
    { level: 2, question: input.hooks[1], focus: "implementation" },
    { level: 3, question: input.hooks[2], focus: "engineering" },
  ],
  sourceRefs: input.sourceIds.map(([, refId]) => refId),
  sourceBindings: input.sourceIds.map(([sourceId, refId]) => createSupplementalBinding(sourceId, refId)),
  verificationStatus: input.sourceIds.some(([sourceId]) => (sourceById.get(sourceId)?.trustLevel || 0) >= 4) ? "partially_verified" : "needs_review",
});

export const SUPPLEMENTAL_CORE_TASKS: TheoryTask[] = [
  makeSupplementalTask({
    id: "core-pytorch-training-loop", title: "PyTorch 核心：张量、自动微分、Module 与完整训练循环", category: "深度学习基础", track: "llm_fundamentals", priority: "P0",
    sourceIds: [["pytorch_official_tutorials", "pytorch-core-training"]],
    subtopics: ["Tensor 维度与广播", "Autograd 计算图", "nn.Module 参数管理", "Dataset 与 DataLoader", "优化器与梯度清零", "训练、验证、保存与恢复"],
    comparisons: ["train 模式 vs eval 模式", "model parameters vs optimizer state"],
    codeDrills: ["实现包含训练、验证、checkpoint 和 device 管理的最小 PyTorch 训练循环"],
    hooks: ["一次 PyTorch 训练迭代包含哪些必要步骤？", "解释 loss.backward 后梯度存在哪里，以及为什么必须 zero_grad。", "训练恢复后 loss 异常时，如何排查模型、优化器、随机状态和数据顺序？"],
  }),
  makeSupplementalTask({
    id: "core-llm-api-engineering", title: "大模型 API：Structured Output、流式调用与可靠错误处理", category: "AI 应用工程", track: "agent_engineering", priority: "P0",
    sourceIds: [["genai_for_beginners", "genai-api-engineering"]],
    subtopics: ["OpenAI-compatible API", "消息与模型参数", "Structured Output 与 Schema 校验", "流式响应", "超时、重试与幂等", "Token 和错误预算"],
    comparisons: ["普通 JSON prompt vs Schema 约束输出", "同步响应 vs 流式响应"],
    codeDrills: ["实现带超时、指数退避、JSON Schema 校验和流式取消的模型调用器"],
    hooks: ["一次可靠的模型 API 调用需要处理哪些状态？", "如何验证结构化输出并处理模型返回的局部合法 JSON？", "请求超时但服务端可能已执行时，如何设计幂等、重试和观测？"],
  }),
  makeSupplementalTask({
    id: "core-agent-framework-selection", title: "LangChain、LangGraph 与 LlamaIndex：定位、抽象边界与选型", category: "RAG 与向量数据库", track: "agent_engineering", priority: "P1",
    sourceIds: [["llama_index_official", "llama-index-selection"], ["rag_from_scratch", "rag-from-scratch-core"]],
    subtopics: ["LangChain 组件抽象", "LangGraph 状态工作流", "LlamaIndex 数据与索引层", "框架外的原生实现", "可测试性与可观测性"],
    comparisons: ["LangGraph vs LlamaIndex", "框架实现 vs 原生实现"],
    codeDrills: ["为同一检索工作流分别画出原生实现与框架实现的数据流和状态边界"],
    hooks: ["三个框架分别解决哪类问题？", "如何避免框架抽象掩盖 chunk、retrieval 和 state 的底层行为？", "什么情况下你会放弃框架并自行实现最小工作流？"],
  }),
  makeSupplementalTask({
    id: "core-model-gateway", title: "生产级模型网关：多模型路由、Fallback、限流与成本治理", category: "AI 应用工程", track: "agent_engineering", priority: "P1",
    sourceIds: [["litellm", "litellm-gateway"]],
    subtopics: ["统一模型接口", "Provider 隔离", "路由与负载均衡", "Fallback 与重试", "限流和预算", "成本与延迟统计"],
    comparisons: ["客户端 SDK vs 中央 AI Gateway", "重试 vs Fallback"],
    codeDrills: ["设计支持超时、熔断、预算和 Provider Fallback 的路由伪代码"],
    hooks: ["模型网关解决哪些跨 Provider 问题？", "如何区分可重试错误、不可重试错误和应触发 Fallback 的错误？", "多模型价格、延迟和质量冲突时如何设计可解释的路由策略？"],
  }),
  makeSupplementalTask({
    id: "core-compute-systems", title: "计算系统基础：CPU、GPU、显存、带宽与训练瓶颈", category: "LLM 预训练", track: "pretraining_cpt", priority: "P0",
    sourceIds: [["gpu_puzzles", "gpu-puzzles-foundations"], ["pytorch_official_tutorials", "pytorch-core-training"]],
    subtopics: ["CPU 与 GPU 执行模型", "线程、块与并行度", "显存层级", "计算吞吐与内存带宽", "数据搬运", "训练瓶颈定位"],
    comparisons: ["compute-bound vs memory-bound", "CPU preprocessing vs GPU kernel"],
    codeDrills: ["完成基础 GPU Puzzles 并解释每题的线程映射和内存访问"],
    hooks: ["GPU 为什么适合大规模张量计算？", "如何从算术强度和数据搬运判断算子属于计算瓶颈还是带宽瓶颈？", "GPU 利用率低但显存占满时，你会按什么顺序排查训练流水线？"],
  }),
  makeSupplementalTask({
    id: "core-llm-observability", title: "LLM 可观测性与评估：Trace、数据集、成本和版本对比", category: "AI 应用工程", track: "agent_engineering", priority: "P0",
    sourceIds: [["langfuse", "langfuse-observability"]],
    subtopics: ["请求与链路 Trace", "Prompt 和模型版本", "Token、成本与延迟", "RAG 节点观测", "离线评测集", "实验与回归检测"],
    comparisons: ["在线监控 vs 离线评测", "最终答案指标 vs 中间节点指标"],
    codeDrills: ["设计覆盖 generation、retrieval、tool call 的 trace schema 和最小离线评测集"],
    hooks: ["一次 LLM 请求至少应记录哪些信息？", "RAG 回答错误时如何通过 Trace 区分检索失败、上下文失败和生成失败？", "如何在不记录敏感原文的前提下比较 Prompt 与模型版本？"],
  }),
  makeSupplementalTask({
    id: "core-llm-application-security", title: "LLM 应用安全：Prompt Injection、数据泄露与工具权限", category: "AI 应用工程", track: "agent_engineering", priority: "P0",
    sourceIds: [["owasp_llm_top10", "owasp-llm-risks"]],
    subtopics: ["Prompt Injection", "敏感信息泄露", "不安全输出处理", "供应链风险", "工具最小权限", "过度代理与审计"],
    comparisons: ["直接注入 vs 间接注入", "内容过滤 vs 权限隔离"],
    codeDrills: ["为带检索和工具调用的 Agent 设计威胁模型、权限表和攻击测试集"],
    hooks: ["Prompt Injection 为什么不能只靠系统提示词解决？", "如何隔离不可信检索内容、模型输出和工具执行权限？", "设计一个可读私人知识库并可调用外部工具的 Agent 时，安全边界应放在哪里？"],
  }),
];

const ids = (...values: string[]) => new Set(values);
const happyLlmIds = ids("th-attention", "th-mha", "th-rope", "th-normalization", "th-tokenizer", "th-scaling-laws", "th-sft", "th-lora", "gm-tokenizer", "gm-datapipeline", "gm-scaling");
const promptIds = ids("lin-prompt-eng", "lin-icl", "gm-toolcall");
const ragIds = ids("th-rag", "gm-rag-chunk", "gm-retrieval", "gm-rerank", "lin-rag-arch", "lin-embed-model", "lin-rag-advanced", "lin-self-rag", "lin-crag");
const llamaIndexIds = ids("gm-langgraph", "gm-memory", "gm-humanloop", "lin-agent-arch", "lin-plan-exec");
const langfuseIds = ids("gm-agent-eval");
const securityIds = ids("gm-toolcall", "gm-humanloop");

const taskSourceRules: Array<{ matches: (task: TheoryTask) => boolean; sources: Array<[string, string]> }> = [
  { matches: (task) => happyLlmIds.has(task.id) || task.track === "llm_fundamentals", sources: [["happy_llm", "happy-llm-foundation"]] },
  { matches: (task) => promptIds.has(task.id), sources: [["prompt_engineering_guide", "prompt-context-engineering"], ["genai_for_beginners", "genai-api-engineering"]] },
  { matches: (task) => ragIds.has(task.id), sources: [["rag_from_scratch", "rag-from-scratch-core"]] },
  { matches: (task) => task.id === "th-rag", sources: [["genai_for_beginners", "genai-api-engineering"]] },
  { matches: (task) => llamaIndexIds.has(task.id), sources: [["llama_index_official", "llama-index-selection"]] },
  { matches: (task) => langfuseIds.has(task.id), sources: [["langfuse", "langfuse-observability"]] },
  { matches: (task) => securityIds.has(task.id), sources: [["owasp_llm_top10", "owasp-llm-risks"]] },
];

export const getSupplementalBindingsForTask = (task: TheoryTask): TaskSourceBinding[] => {
  return taskSourceRules.flatMap((rule) => rule.matches(task)
    ? rule.sources.map(([sourceId, refId]) => createSupplementalBinding(sourceId, refId))
    : []);
};
