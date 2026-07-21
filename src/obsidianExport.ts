import JSZip from "jszip";
import {
  StudyLog,
  ObsidianExportMetadata,
  NoteVerificationStatus,
} from "./types";
import {
  writeFileToVault,
  writeMultipleToVault,
  updateLastSyncTime,
  type VaultWriteResult,
} from "./vaultConnector";

// ── Track → 目录映射 ──

const TRACK_TO_DIRECTORY: Record<string, string> = {
  // 数学基础
  "深度学习基础": "01-Math",
  "数学基础": "01-Math",
  // LLM 基础
  "LLM 预训练": "02-LLM-Fundamentals",
  "分词算法": "02-LLM-Fundamentals",
  // 模型架构
  "Transformer 架构": "03-Model-Architecture/Transformer",
  "模型架构": "03-Model-Architecture",
  // 训练
  "LLM 微调与对齐": "04-Training/SFT-PEFT",
  SFT: "04-Training/SFT-PEFT",
  微调: "04-Training/SFT-PEFT",
  // 后训练
  RLHF: "05-Post-Training/RLHF",
  DPO: "05-Post-Training/PPO-DPO",
  GRPO: "05-Post-Training/PPO-DPO",
  // 推理
  "LLM 推理优化": "06-Inference",
  量化: "06-Inference/Quantization",
  "KV Cache": "06-Inference/KV-Cache",
  // Agent / RAG
  "RAG 与向量数据库": "07-Agent-RAG",
  // LeetCode
  "08-LeetCode": "08-LeetCode",
  // 面试报告
  "面试诊断": "10-Interview-Reports",
  "AI 模拟面试": "10-Interview-Reports",
};

/** 根据 category / track 推导目录路径 */
export function getTrackDirectory(category: string): string {
  for (const [key, dir] of Object.entries(TRACK_TO_DIRECTORY)) {
    if (category.includes(key) || key.includes(category)) {
      return dir;
    }
  }
  // 哈希表、双指针、滑动窗口等 → 08-LeetCode
  const leetcodeCategories = [
    "哈希表", "双指针", "滑动窗口", "子数组", "普通数组", "矩阵",
    "链表", "二叉树", "图论", "回溯", "分治", "堆", "栈",
    "二分查找", "贪心算法", "动态规划", "多维动态规划", "技巧",
  ];
  if (leetcodeCategories.includes(category)) {
    return `08-LeetCode/${category}`;
  }
  // fallback
  return "00-Inbox";
}

// ── 状态标签 ──

const STATUS_LABELS: Record<NoteVerificationStatus, string> = {
  ai_draft: "AI 草稿 — 待用户修订",
  user_reviewed: "已修订 — 待逻辑审查",
  skeptic_checked: "已审查 — 待确认导出",
  export_ready: "可沉淀到 Obsidian",
  exported: "已导出到 Obsidian",
};

export function getStatusLabel(status: NoteVerificationStatus): string {
  return STATUS_LABELS[status] || status;
}

export function getNextStatus(
  current: NoteVerificationStatus
): NoteVerificationStatus {
  const order: NoteVerificationStatus[] = [
    "ai_draft",
    "user_reviewed",
    "skeptic_checked",
    "export_ready",
    "exported",
  ];
  const idx = order.indexOf(current);
  if (idx < order.length - 1) return order[idx + 1];
  return current;
}

export function isExportAllowed(status: NoteVerificationStatus): boolean {
  return status === "export_ready";
}

// ── YAML Frontmatter 生成 ──

function escapeYamlValue(val: string): string {
  if (/[:\{\}\[\],&\*\#\?\|<>=!%@\\`"'#\n\r]/.test(val) || val.includes('"')) {
    return `"${val.replace(/"/g, '\\"')}"`;
  }
  return val;
}

export function generateYamlFrontmatter(
  log: StudyLog,
  metadata?: ObsidianExportMetadata
): string {
  const tags = extractTags(log);

  const lines: string[] = ["---"];
  lines.push(`title: ${escapeYamlValue(log.title)}`);
  lines.push(`type: ${log.isLeetcode ? "leetcode" : "theory"}`);
  if (metadata?.track) {
    lines.push(`track: ${escapeYamlValue(metadata.track)}`);
  }
  lines.push(`status: ${metadata?.noteStatus || log.exportStatus || "ai_draft"}`);
  lines.push(`category: ${escapeYamlValue(log.category)}`);
  if (metadata?.difficulty) {
    lines.push(`difficulty: ${escapeYamlValue(metadata.difficulty)}`);
  }
  lines.push("tags:");
  for (const t of tags) {
    lines.push(`  - ${t}`);
  }
  lines.push("source:");
  lines.push(`  - DeepSeek Training System`);
  lines.push(`created: ${log.date}`);
  if (metadata?.lastReviewed) {
    lines.push(`last_reviewed: ${metadata.lastReviewed}`);
  }
  if (metadata?.masteryScore !== undefined) {
    lines.push(`mastery_score: ${metadata.masteryScore}`);
  }
  if (metadata?.verificationStatus) {
    lines.push(`verification_status: ${escapeYamlValue(metadata.verificationStatus)}`);
  }
  if (metadata?.sourceRefs && metadata.sourceRefs.length > 0) {
    lines.push("source_refs:");
    for (const ref of metadata.sourceRefs) {
      lines.push(`  - ${escapeYamlValue(ref)}`);
    }
  }
  if (log.latexCode) {
    lines.push("has_latex: true");
  }
  if (log.lastExportedAt) {
    lines.push(`last_exported: ${log.lastExportedAt}`);
  }
  lines.push("---");
  return lines.join("\n") + "\n";
}

// ── 标签提取 ──

export function extractTags(log: StudyLog): string[] {
  const tags = new Set<string>();
  tags.add("LLM");

  const tagMapping: Record<string, string[]> = {
    "深度学习基础": ["Deep-Learning", "Backpropagation"],
    "Transformer 架构": ["Transformer", "Attention"],
    "LLM 预训练": ["Pretraining", "Tokenization"],
    "LLM 微调与对齐": ["Fine-Tuning", "Alignment", "SFT"],
    "LLM 推理优化": ["Inference", "Optimization"],
    "RAG 与向量数据库": ["RAG", "Vector-DB"],
    哈希表: ["Hash-Table"],
    双指针: ["Two-Pointers"],
    滑动窗口: ["Sliding-Window"],
    链表: ["Linked-List"],
    二叉树: ["Binary-Tree"],
    图论: ["Graph"],
    回溯: ["Backtracking"],
    动态规划: ["Dynamic-Programming"],
    多维动态规划: ["Dynamic-Programming"],
    堆: ["Heap"],
    栈: ["Stack"],
    二分查找: ["Binary-Search"],
    贪心算法: ["Greedy"],
    分治: ["Divide-and-Conquer"],
  };

  for (const [key, vals] of Object.entries(tagMapping)) {
    if (log.category.includes(key) || log.title.includes(key)) {
      vals.forEach((v) => tags.add(v));
    }
  }

  // Extract tags from title/content keywords
  const keywordMap: Record<string, string> = {
    Attention: "Attention",
    attention: "Attention",
    Transformer: "Transformer",
    LoRA: "LoRA",
    "RLHF": "RLHF",
    "DPO": "DPO",
    "PPO": "PPO",
    "KV Cache": "KV-Cache",
    "FlashAttention": "FlashAttention",
    "RoPE": "RoPE",
    "量化": "Quantization",
    "RAG": "RAG",
    "反向传播": "Backpropagation",
  };

  for (const [keyword, tag] of Object.entries(keywordMap)) {
    if (log.title.includes(keyword) || log.content.includes(keyword)) {
      tags.add(tag);
    }
  }

  return Array.from(tags);
}

// ── Wikilinks 自动生成 ──

const KNOWLEDGE_RELATIONS: Record<string, { prereq: string[]; follow: string[] }> = {
  Attention: {
    prereq: [],
    follow: ["Multi-Head-Attention", "FlashAttention", "KV-Cache"],
  },
  Transformer: {
    prereq: ["Attention"],
    follow: ["LLaMA", "DeepSeek"],
  },
  LoRA: {
    prereq: ["Fine-Tuning"],
    follow: ["QLoRA"],
  },
  RLHF: {
    prereq: ["PPO", "Reward-Model", "SFT"],
    follow: ["DPO", "GRPO"],
  },
  DPO: {
    prereq: ["RLHF", "PPO", "Reward-Model", "KL-Divergence", "Bradley-Terry"],
    follow: ["ORPO", "GRPO"],
  },
  PPO: {
    prereq: ["Policy-Gradient", "KL-Divergence"],
    follow: ["RLHF", "DPO", "GRPO"],
  },
  "KV-Cache": {
    prereq: ["Attention"],
    follow: ["PagedAttention", "FlashAttention"],
  },
  FlashAttention: {
    prereq: ["Attention", "KV-Cache"],
    follow: [],
  },
  Quantization: {
    prereq: [],
    follow: ["GPTQ", "AWQ", "SmoothQuant"],
  },
  RAG: {
    prereq: [],
    follow: ["Vector-DB", "HNSW"],
  },
  Backpropagation: {
    prereq: ["Chain-Rule"],
    follow: ["SGD", "AdamW"],
  },
};

export function generateWikilinks(
  log: StudyLog,
  metadata?: ObsidianExportMetadata
): { prerequisites: string[]; followUps: string[] } {
  const allKnown = new Set<string>();
  // From explicit metadata
  metadata?.prerequisites?.forEach((p) => allKnown.add(p));
  metadata?.followUps?.forEach((f) => allKnown.add(f));

  // From knowledge graph
  const tags = extractTags(log);
  for (const tag of tags) {
    const rel = KNOWLEDGE_RELATIONS[tag];
    if (rel) {
      rel.prereq.forEach((p) => allKnown.add(p));
      rel.follow.forEach((f) => allKnown.add(f));
    }
  }

  const prereqSet = new Set(metadata?.prerequisites || []);
  const followSet = new Set(metadata?.followUps || []);

  for (const tag of tags) {
    const rel = KNOWLEDGE_RELATIONS[tag];
    if (rel) {
      rel.prereq.forEach((p) => prereqSet.add(p));
      rel.follow.forEach((f) => followSet.add(f));
    }
  }

  return {
    prerequisites: Array.from(prereqSet),
    followUps: Array.from(followSet),
  };
}

function renderWikilinksList(links: string[]): string {
  if (links.length === 0) return "";
  return links.map((l) => `- [[${l}]]`).join("\n");
}

// ── 正文生成 ──

export function generateObsidianBody(
  log: StudyLog,
  metadata?: ObsidianExportMetadata
): string {
  const sections: string[] = [];

  sections.push(`# ${log.title}\n`);

  // 核心结论
  if (log.summary) {
    sections.push("## 核心结论\n");
    sections.push(`${log.summary}\n`);
  } else {
    sections.push("## 核心结论\n");
    sections.push("> 待补充：完成学习后请更新此处。\n");
  }

  // AI 摘要（来自 LaTeX 转换）
  if (log.summary) {
    sections.push("## AI 学术摘要\n");
    sections.push(`${log.summary}\n`);
  }

  // 核心公式（有 LaTeX 代码时）
  if (log.latexCode && log.latexCode.trim().length > 0) {
    sections.push("## 核心公式\n");
    sections.push(log.latexCode);
    sections.push("");
  }

  // 原始笔记内容
  if (log.content && log.content.trim().length > 0) {
    sections.push("## 学习笔记\n");
    sections.push(log.content);
    sections.push("");
  }

  // 工程 Trade-off
  sections.push("## 工程 Trade-off\n");
  sections.push("> 待补充：完成学习后总结工程实践中的权衡。\n");

  // 常考陷阱
  sections.push("## 常考陷阱\n");
  sections.push("> 待补充：记录面试中被追问的易错点。\n");

  // 面试追问
  sections.push("## 面试追问\n");
  sections.push("> 待补充：记录 AI 高压追问中暴露的问题。\n");

  // 当前硬伤
  sections.push("## 当前硬伤\n");
  const status = log.exportStatus || "ai_draft";
  if (status === "skeptic_checked" || status === "export_ready") {
    sections.push("- [ ] 待补充：记录逻辑审查中发现的缺陷\n");
  } else {
    sections.push("- [ ] 未完成逻辑审查\n");
  }

  // 前置知识
  const { prerequisites, followUps } = generateWikilinks(log, metadata);
  sections.push("## 前置知识\n");
  if (prerequisites.length > 0) {
    sections.push(renderWikilinksList(prerequisites));
  } else {
    sections.push("> 暂无关联前置知识\n");
  }
  sections.push("");

  // 后续知识
  sections.push("## 后续知识\n");
  if (followUps.length > 0) {
    sections.push(renderWikilinksList(followUps));
  } else {
    sections.push("> 暂无关联后续知识\n");
  }
  sections.push("");

  // 来源
  sections.push("## 来源\n");
  sections.push("- DeepSeek Training System (AI 辅助学习卡)");
  if (metadata?.sourceRefs && metadata.sourceRefs.length > 0) {
    metadata.sourceRefs.forEach((ref) => sections.push(`- ${ref}`));
  }
  sections.push("");

  // 元信息
  sections.push("---");
  sections.push(`* 状态: ${getStatusLabel(log.exportStatus || "ai_draft")}`);
  sections.push(`* 分类: ${log.category}`);
  sections.push(`* 创建时间: ${log.date}`);
  sections.push(`* 学习时长: ${log.studyHours}h`);
  if (metadata?.masteryScore !== undefined) {
    sections.push(`* 掌握度: ${metadata.masteryScore}/100`);
  }
  sections.push("");

  return sections.join("\n");
}

// ── 完整 Markdown 生成 ──

export function generateObsidianMarkdown(
  log: StudyLog,
  metadata?: ObsidianExportMetadata
): string {
  const frontmatter = generateYamlFrontmatter(log, metadata);
  const body = generateObsidianBody(log, metadata);
  return frontmatter + "\n" + body;
}

// ── 文件名生成 ──

export function getObsidianFilename(log: StudyLog): string {
  // Remove special characters, replace spaces with hyphens
  const safe = log.title
    .replace(/[\\/:*?"<>|#\[\]\(\)${}'`,;.!&@%+=~]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return `${safe}.md`;
}

// ── 单篇导出 ──

export function exportSingleNote(
  log: StudyLog,
  metadata?: ObsidianExportMetadata
): void {
  const markdown = generateObsidianMarkdown(log, metadata);
  const filename = getObsidianFilename(log);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── 批量导出 Obsidian Vault (ZIP) ──

export async function exportObsidianVault(
  logs: StudyLog[],
  vaultName: string = "Grandmaster-LLM-Vault"
): Promise<Blob> {
  const zip = new JSZip();
  const vaultRoot = zip.folder(vaultName);

  if (!vaultRoot) {
    throw new Error("Failed to create ZIP root folder");
  }

  // Always create directory structure placeholders
  const directories = [
    "00-Inbox",
    "01-Math",
    "02-LLM-Fundamentals",
    "03-Model-Architecture/Transformer",
    "03-Model-Architecture/LLaMA",
    "03-Model-Architecture/DeepSeek",
    "04-Training/Pretraining",
    "04-Training/SFT-PEFT",
    "04-Training/Distributed-Training",
    "04-Training/Evaluation",
    "05-Post-Training/RLHF",
    "05-Post-Training/PPO-DPO",
    "05-Post-Training/Distillation",
    "06-Inference/KV-Cache",
    "06-Inference/Quantization",
    "06-Inference/Serving",
    "07-Agent-RAG",
    "08-LeetCode",
    "09-Projects",
    "10-Interview-Reports",
    "Templates",
  ];

  // Create directory placeholder files so empty dirs exist in ZIP
  for (const dir of directories) {
    vaultRoot.folder(dir)?.file(
      ".gitkeep",
      `# ${dir.split("/").pop()}\n> 此目录由 Vibe LLM Job Prep 自动生成\n`
    );
  }

  // Write a README
  const readme = `# Grandmaster LLM Vault

> 由 **Vibe LLM Job Prep & LaTeX Planner** 自动生成的 Obsidian 知识库。
> 每一篇笔记都经过了学习、追问和审查流程后才导出到此处。

## 目录结构

| 目录 | 内容 |
|---|---|
| 00-Inbox | 临时笔记，待分类 |
| 01-Math | 数学基础（概率论、线性代数、优化） |
| 02-LLM-Fundamentals | LLM 基础理论 |
| 03-Model-Architecture | Transformer / LLaMA / DeepSeek 架构 |
| 04-Training | 预训练、SFT/PEFT、分布式、评测 |
| 05-Post-Training | RLHF、PPO/DPO、蒸馏 |
| 06-Inference | KV-Cache、量化、推理服务 |
| 07-Agent-RAG | RAG、Agent 系统 |
| 08-LeetCode | 算法刷题笔记 |
| 09-Projects | 项目记录 |
| 10-Interview-Reports | 面试诊断报告 |

## 导出时间

${new Date().toISOString()}
`;

  vaultRoot.file("README.md", readme);

  // Track stats
  let exportedCount = 0;

  // Export each export-ready log
  for (const log of logs) {
    if (log.exportStatus !== "export_ready" && log.exportStatus !== "exported") {
      continue;
    }

    const dir = getTrackDirectory(log.category);
    const filename = getObsidianFilename(log);
    const filePath = `${dir}/${filename}`;
    const markdown = generateObsidianMarkdown(log, log.exportMetadata);

    vaultRoot.file(filePath, markdown);
    exportedCount++;
  }

  // If nothing to export, add a note
  if (exportedCount === 0) {
    vaultRoot.file(
      "00-Inbox/Welcome.md",
      `# 欢迎来到 Grandmaster LLM Vault

此 Vault 由 **Vibe LLM Job Prep & LaTeX Planner** 创建。

目前还没有任何笔记被标记为"可沉淀到 Obsidian"状态。
请在训练系统中完成以下步骤：

1. 学习知识点
2. 修订 AI 草稿
3. 通过逻辑审查
4. 确认沉淀
5. 重新导出 Vault

导出时间：${new Date().toISOString()}
`
    );
  }

  return zip.generateAsync({ type: "blob" });
}

export async function downloadObsidianVault(
  logs: StudyLog[],
  vaultName: string = "Grandmaster-LLM-Vault"
): Promise<void> {
  const blob = await exportObsidianVault(logs, vaultName);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${vaultName}-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── 直接写入 Obsidian Vault（File System Access API）──

/** 单篇笔记直接写入已连接的 Vault */
export async function writeSingleNoteToVault(
  handle: FileSystemDirectoryHandle,
  log: StudyLog,
  metadata?: ObsidianExportMetadata
): Promise<VaultWriteResult> {
  const markdown = generateObsidianMarkdown(log, metadata);
  const dir = getTrackDirectory(log.category);
  const filename = getObsidianFilename(log);
  const filePath = `${dir}/${filename}`;

  const result = await writeFileToVault(handle, filePath, markdown);
  if (result.success) {
    await updateLastSyncTime();
  }
  return { filePath, ...result };
}

/** 批量导出到已连接的 Vault */
export async function syncExportReadyToVault(
  handle: FileSystemDirectoryHandle,
  logs: StudyLog[]
): Promise<VaultWriteResult[]> {
  const exportable = logs.filter(
    (l) => l.exportStatus === "export_ready" || l.exportStatus === "exported"
  );

  const files = exportable.map((log) => ({
    path: `${getTrackDirectory(log.category)}/${getObsidianFilename(log)}`,
    content: generateObsidianMarkdown(log, log.exportMetadata),
  }));

  const results = await writeMultipleToVault(handle, files);
  await updateLastSyncTime();
  return results;
}
