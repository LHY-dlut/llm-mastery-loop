export interface ExternalTheoryTopic {
  id: string;
  title: string;
  category: string;
  tags: string[];
  source: "llm_interview_note" | "langchain_docs" | string;
  sourceUrl: string;
  sourceRefs?: string[];
  difficulty: "Medium" | "Hard";
  interviewWeight: 1 | 2 | 3 | 4 | 5;
  suggestedActions: Array<"learn" | "latex" | "interview" | "review">;
}

export const llmInterviewTopics: ExternalTheoryTopic[] = [
  {
    id: "llm-note-attention",
    title: "Self-Attention 机制与复杂度推导",
    category: "Transformer",
    tags: ["Attention", "QKV", "复杂度", "白板推导"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Hard",
    interviewWeight: 5,
    suggestedActions: ["learn", "latex", "interview", "review"],
  },
  {
    id: "llm-note-mha",
    title: "MHA / MQA / GQA 显存占用与算力对比",
    category: "Transformer",
    tags: ["MHA", "MQA", "GQA", "显存优化"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Medium",
    interviewWeight: 4,
    suggestedActions: ["learn", "interview"],
  },
  {
    id: "llm-note-rope",
    title: "RoPE 旋转位置编码与长度外推",
    category: "Transformer",
    tags: ["位置编码", "RoPE", "外推", "数学推导"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Hard",
    interviewWeight: 4,
    suggestedActions: ["learn", "latex", "interview"],
  },
  {
    id: "llm-note-layernorm",
    title: "Pre-LN / Post-LN / RMSNorm 对比与梯度的影响",
    category: "Transformer",
    tags: ["LayerNorm", "RMSNorm", "梯度下降"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Medium",
    interviewWeight: 3,
    suggestedActions: ["learn", "interview"],
  },
  {
    id: "llm-note-moe",
    title: "混合专家模型 MoE 原理及路由机制",
    category: "MoE",
    tags: ["MoE", "Router", "负载均衡"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Medium",
    interviewWeight: 4,
    suggestedActions: ["learn", "interview"],
  },
  {
    id: "llm-note-dist-train",
    title: "大模型分布式训练：DP, TP, PP 原理及通信开销",
    category: "分布式训练",
    tags: ["DP", "TP", "PP", "分布式"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Hard",
    interviewWeight: 5,
    suggestedActions: ["learn", "interview"],
  },
  {
    id: "llm-note-lora",
    title: "LoRA 低秩微调数学推导与参数量计算",
    category: "SFT / 微调",
    tags: ["LoRA", "SFT", "微调", "参数计算"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Hard",
    interviewWeight: 5,
    suggestedActions: ["learn", "latex", "interview"],
  },
  {
    id: "llm-note-dpo",
    title: "DPO 损失函数与 RLHF 对比",
    category: "RLHF / 对齐",
    tags: ["DPO", "RLHF", "Preference Optimization"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Hard",
    interviewWeight: 5,
    suggestedActions: ["learn", "latex", "interview"],
  },
  {
    id: "llm-note-vllm",
    title: "vLLM / PagedAttention 原理与 Continuous Batching",
    category: "推理优化",
    tags: ["vLLM", "PagedAttention", "推理优化"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Hard",
    interviewWeight: 5,
    suggestedActions: ["learn", "interview"],
  },
  {
    id: "llm-note-hallucination",
    title: "大模型幻觉 (Hallucination) 成因与评估",
    category: "模型评估",
    tags: ["幻觉", "评估", "Factuality"],
    source: "llm_interview_note",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    difficulty: "Medium",
    interviewWeight: 3,
    suggestedActions: ["learn", "interview"],
  }
];
