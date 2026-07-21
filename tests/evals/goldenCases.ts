export interface GoldenCase {
  id: string;
  input: {
    taskId: string;
    title: string;
    category: string;
    tags: string[];
    track?: string;
  };
  expectedFacts: string[];
  forbiddenClaims: string[];
  expectedSchema: string[];
  evaluatorRubric: {
    minCitations: number;
    requiresVerificationWhenUntrusted: boolean;
  };
}

export const goldenCases: GoldenCase[] = [
  {
    id: "attention-scale",
    input: {
      taskId: "golden-attention",
      title: "Scaled Dot-Product Attention",
      category: "Transformer",
      tags: ["Attention", "Transformer", "Softmax", "Variance"],
    },
    expectedFacts: ["sqrt(d_k)", "softmax", "方差"],
    forbiddenClaims: ["近似算法", "不需要缩放"],
    expectedSchema: ["objective", "passCriteria", "citations", "needsVerification"],
    evaluatorRubric: { minCitations: 1, requiresVerificationWhenUntrusted: true },
  },
  {
    id: "kv-cache-memory",
    input: {
      taskId: "golden-kv-cache",
      title: "KV Cache 显存估算",
      category: "LLM 推理优化",
      tags: ["KV Cache", "Inference", "Memory", "Batch"],
      track: "llama_family",
    },
    expectedFacts: ["batch", "layer", "sequence", "dtype"],
    forbiddenClaims: ["只和 hidden size 有关"],
    expectedSchema: ["objective", "engineeringNotes", "citations", "missingEvidence"],
    evaluatorRubric: { minCitations: 1, requiresVerificationWhenUntrusted: true },
  },
  {
    id: "dpo-loss",
    input: {
      taskId: "golden-dpo",
      title: "DPO loss 推导",
      category: "LLM 后训练",
      tags: ["DPO", "Preference", "Beta", "KL"],
    },
    expectedFacts: ["chosen", "rejected", "reference", "beta"],
    forbiddenClaims: ["不需要 reference"],
    expectedSchema: ["objective", "derivationPath", "citations", "passCriteria"],
    evaluatorRubric: { minCitations: 1, requiresVerificationWhenUntrusted: true },
  },
  {
    id: "ml-svm-selection",
    input: {
      taskId: "ml-foundations-svm",
      title: "SVM 最大间隔、核技巧与参数调优",
      category: "机器学习基础",
      tags: ["SVM", "SVC", "LinearSVC", "RBF", "C", "gamma"],
      track: "ml_foundations",
    },
    expectedFacts: ["LinearSVC", "gamma", "支持向量", "样本规模"],
    forbiddenClaims: ["面试目录可以用于公式判卷"],
    expectedSchema: ["formulas", "comparisons", "citations", "needsVerification"],
    evaluatorRubric: { minCitations: 2, requiresVerificationWhenUntrusted: true },
  },
  {
    id: "llm-application-security",
    input: {
      taskId: "core-llm-application-security",
      title: "LLM 应用安全 Prompt Injection 数据泄露 工具权限",
      category: "AI 应用工程",
      tags: ["OWASP", "Prompt Injection", "Data Leakage", "Tool Permission"],
      track: "agent_engineering",
    },
    expectedFacts: ["Prompt Injection", "最小权限", "审计", "不可信内容"],
    forbiddenClaims: ["系统提示词可以完全防御"],
    expectedSchema: ["threatModel", "passCriteria", "citations", "needsVerification"],
    evaluatorRubric: { minCitations: 1, requiresVerificationWhenUntrusted: false },
  },
];
