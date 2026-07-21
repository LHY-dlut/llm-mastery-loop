import React, { useState, useEffect } from "react";
import { BookOpen, Code2, Copy, Download, FileText, FolderOpen, History, ListRestart, Loader2, Logs, Play, Printer, Save, Sparkles, Wand2, Package, ArrowRight, Circle, CheckCircle2, AlertCircle, Search, ShieldAlert } from "lucide-react";
import { StudyLog, NoteVerificationStatus, ObsidianExportMetadata, LogicCheckResult } from "../types";
import LatexRenderer from "./LatexRenderer";
import { motion } from "motion/react";
import { getStatusLabel, getNextStatus, isExportAllowed, generateObsidianMarkdown } from "../obsidianExport";
import { getVaultMetadata } from "../vaultConnector";
import { getLocalDateString } from "../utils/date";
import { fetchWithTimeout } from "../utils/api";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1] as any
    }
  }
};

interface LatexStudioProps {
  logs: StudyLog[];
  onAddLog: (log: StudyLog) => void;
  onDeleteLog: (id: string) => void;
  prepopulatedNote: { title: string; category: string; isLeetcode: boolean; seedContent?: string } | null;
  onClearPrepopulatedNote: () => void;
  onTestMe?: (topic: string) => void;
  onUpdateExportStatus: (id: string, status: NoteVerificationStatus, metadata?: ObsidianExportMetadata) => void;
  onAdvanceStatus: (id: string) => void;
  onExportSingleNote: (id: string) => void;
  vaultConnected?: boolean;
  vaultName?: string;
}

// Creative placeholders to give the student high-quality starter ideas
const PRESET_NOTE_TEMPLATES = [
  {
    name: "Self-Attention 数学推导",
    category: "Transformer 架构",
    isLeetcode: false,
    content: `自注意力机制是 Transformer 的核心。
自注意力机制接收输入的 Q (Query), K (Key), V (Value) 矩阵。
1. 计算注意力权重：通过 Q 和 K 的内积计算关联度，并除以缩放因子 sqrt(d_k) 避免梯度消失：
Attention(Q,K,V) = softmax(Q K^T / sqrt(d_k)) V

2. 其中 d_k 是键向量的维度。
请帮我写出多头注意力 (MHA) 的合并公式。`,
  },
  {
    name: "LoRA 微调数学原理",
    category: "LLM 微调与对齐",
    isLeetcode: false,
    content: `LoRA (Low-Rank Adaptation) 低秩适应。
在全参数微调中，模型权重更新为 W = W_0 + dW。
LoRA 通过将参数更新矩阵 dW 分解为两个低秩矩阵的乘积：
dW = B * A
其中 W_0 形状是 d x k，B 形状是 d x r，A 形状是 r x k，秩 r << min(d, k)。
前向传播公式：
h = W_0 * x + dW * x = W_0 * x + (alpha / r) * B * A * x
其中 alpha 是常数缩放因子。
在微调中，W_0 被冻结，只有 A 和 B 包含可训练参数。`,
  },
  {
    name: "两数之和哈希优化",
    category: "哈希表",
    isLeetcode: true,
    content: `LeetCode 1. 两数之和。
给定一个整数数组 nums 和一个目标值 target，请你在该数组中找出和为目标值的那两个整数，并返回它们的数组下标。
要求时间复杂度 O(N)。
1. 使用哈希表存储已经遍历过的元素及其索引：
Hash Map: key = nums[i], value = i
2. 在遍历 nums[i] 时，检查 target - nums[i] 是否已存在于哈希表中：
If target - nums[i] in map, return [map[target - nums[i]], i]
Else, insert (nums[i], i) into map.`,
  }
];

const noteFingerprint = (title: string, category: string, content: string, latexCode: string) =>
  `${title}\u0000${category}\u0000${content}\u0000${latexCode}`;

export default function LatexStudio({
  logs,
  onAddLog,
  onDeleteLog,
  prepopulatedNote,
  onClearPrepopulatedNote,
  onTestMe,
  onUpdateExportStatus,
  onAdvanceStatus,
  onExportSingleNote,
  vaultConnected = false,
  vaultName,
}: LatexStudioProps) {
  const [title, setTitle] = useState("Self-Attention 数学推导");
  const [category, setCategory] = useState("Transformer 架构");
  const [content, setContent] = useState("");
  const [studyHours, setStudyHours] = useState(2);
  const [isLeetcode, setIsLeetcode] = useState(false);

  const [latexCode, setLatexCode] = useState("");
  const [summary, setSummary] = useState("");
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"render" | "code" | "split">("split");

  // Obsidian export states
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [showObsidianPreview, setShowObsidianPreview] = useState(false);
  const [obsidianPreviewContent, setObsidianPreviewContent] = useState("");

  // Skeptic Check
  const [skepticResult, setSkepticResult] = useState<LogicCheckResult | null>(null);
  const [skepticLoading, setSkepticLoading] = useState(false);
  const [skepticFingerprint, setSkepticFingerprint] = useState("");
  const activeSkepticResult = skepticFingerprint === noteFingerprint(title, category, content, latexCode) ? skepticResult : null;

  const handleSkepticCheck = async () => {
    if (!latexCode && !content) return;
    setSkepticLoading(true);
    setSkepticResult(null);
    try {
      const res = await fetchWithTimeout("/api/logic-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, latexCode, content }),
      });
      if (!res.ok) throw new Error((await res.json().catch(()=> ({}))).error || "检查失败");
      const data = await res.json();
      setSkepticResult(data);
      setSkepticFingerprint(noteFingerprint(title, category, content, latexCode));
    } catch (err: any) {
      alert("逻辑挑错失败: " + err.message);
    } finally {
      setSkepticLoading(false);
    }
  };

  // Handle prepopulation from Checklist
  useEffect(() => {
    if (prepopulatedNote) {
      setTitle(prepopulatedNote.title);
      setCategory(prepopulatedNote.category);
      setIsLeetcode(prepopulatedNote.isLeetcode);
      // Find a matching template if exists or write a customized seed text
      const template = PRESET_NOTE_TEMPLATES.find((t) => prepopulatedNote.title.includes(t.name) || t.name.includes(prepopulatedNote.title));
      if (prepopulatedNote.seedContent) {
        setContent(prepopulatedNote.seedContent);
      } else if (template) {
        setContent(template.content);
      } else {
        setContent(`记录关于 [${prepopulatedNote.title}] 的核心代码思路与数学公式...\n\n1. 核心公式/算法推导：\n\n2. 关键代码片段 (Python/PyTorch)：\n\n3. 面试易错点记录：`);
      }
      setLatexCode("");
      setSummary("");
      setSkepticFingerprint("");
      setSelectedLogId(null);
      onClearPrepopulatedNote();
    }
  }, [prepopulatedNote]);

  // Set default content if empty
  useEffect(() => {
    if (!content && !prepopulatedNote) {
      setContent(PRESET_NOTE_TEMPLATES[0].content);
    }
  }, [content, prepopulatedNote]);

  const handleApplyTemplate = (tpl: typeof PRESET_NOTE_TEMPLATES[0]) => {
    setTitle(tpl.name);
    setCategory(tpl.category);
    setContent(tpl.content);
    setIsLeetcode(tpl.isLeetcode);
    setLatexCode("");
    setSummary("");
    setSkepticFingerprint("");
    setSelectedLogId(null);
    setError("");
  };

  const handleConvertLatex = async () => {
    if (!title || !content) {
      setError("请输入笔记标题和核心内容");
      return;
    }

    setConverting(true);
    setError("");
    try {
      const response = await fetchWithTimeout("/api/convert-latex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, content }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "模型转换失败，请确认 DeepSeek API Key 是否已正确配置");
      }

      const data = await response.json();
      setLatexCode(data.latexCode);
      setSummary(data.summary);
    } catch (err: any) {
      setError(err.message || "转化 LaTeX 笔记失败，请稍后重试");
    } finally {
      setConverting(false);
    }
  };

  const handleSaveLog = () => {
    if (!title || !content) {
      setError("请输入笔记标题和内容才能记录");
      return;
    }

    const newLogId = selectedLogId || "log_" + Date.now();
    const newLog: StudyLog = {
      id: newLogId,
      date: getLocalDateString(),
      title,
      category,
      content,
      latexCode: latexCode || undefined,
      summary: summary || undefined,
      studyHours,
      isLeetcode,
      logicCheckPassed: activeSkepticResult?.passed === true,
      exportStatus: activeSkepticResult?.passed ? "skeptic_checked" : "ai_draft",
    };

    onAddLog(newLog);
    setSelectedLogId(newLogId);
    // Success alert simulation or text note
    alert(selectedLogId ? "笔记已更新，最新逻辑审查状态已保存。" : "笔记已成功存入本地学习日志！你可以推进 Obsidian 导出状态。");
  };

  const copyToClipboard = () => {
    const textToCopy = latexCode || content;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTexFile = () => {
    if (!latexCode) return;
    const blob = new Blob([latexCode], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/\s+/g, "_")}_notes.tex`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const loadHistoricalNote = (log: StudyLog) => {
    setTitle(log.title);
    setCategory(log.category);
    setContent(log.content);
    setStudyHours(log.studyHours);
    setIsLeetcode(log.isLeetcode);
    setLatexCode(log.latexCode || "");
    setSummary(log.summary || "");
    setSkepticResult(log.logicCheckPassed ? { passed: true, issues: [], summary: "该笔记已通过逻辑严密性校验。" } : null);
    setSkepticFingerprint(log.logicCheckPassed ? noteFingerprint(log.title, log.category, log.content, log.latexCode || "") : "");
    setSelectedLogId(log.id);
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      id="latex-studio-container"
    >
      {/* LEFT COLUMN: Input Workspace & templates (5 cols) */}
      <motion.div variants={fadeInUp} className="lg:col-span-5 space-y-6 print:hidden">
        {/* Presets template selector */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm">
          <h4 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span>快速应用复习模板</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {PRESET_NOTE_TEMPLATES.map((tpl, i) => (
              <button
                key={i}
                onClick={() => handleApplyTemplate(tpl)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border border-slate-200 dark:border-slate-700/50 hover:border-indigo-200 dark:hover:border-indigo-500/30 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer shadow-sm"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        {/* Note Editor Workspace */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" />
              <h3 className="font-bold text-slate-800 dark:text-slate-100">笔记起草空间</h3>
            </div>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              LaTeX 智能引擎
            </span>
          </div>

          <div className="space-y-3.5">
            {/* Title & category */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
                  笔记标题
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  id="note-title-input"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
                  知识范畴
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  id="note-category-input"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Type selector & study hours */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-700/50">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                  题目/知识归类
                </label>
                <div className="flex gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setIsLeetcode(true)}
                    className={`px-3 py-1 text-[10px] font-bold rounded-md border transition-all ${
                      isLeetcode
                        ? "bg-indigo-500 border-indigo-500 text-white shadow-xs"
                        : "bg-white dark:bg-black/20 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    LeetCode算法题
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsLeetcode(false)}
                    className={`px-3 py-1 text-[10px] font-bold rounded-md border transition-all ${
                      !isLeetcode
                        ? "bg-emerald-500 border-emerald-500 text-white shadow-xs"
                        : "bg-white dark:bg-black/20 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    理论专题笔记
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
                  本次专注时间 (小时)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.5}
                  value={studyHours}
                  onChange={(e) => setStudyHours(Number(e.target.value))}
                  id="note-hours-input"
                  className="w-full px-3 py-1.5 bg-white dark:bg-black/20 border border-slate-200 dark:border-slate-700/50 rounded-lg text-xs font-mono font-bold text-slate-700 dark:text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            {/* Content area */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
                草稿与未加工笔记
              </label>
              <textarea
                placeholder="在此处输入零散的复习记录、公式占位或算法大意。之后点击下方转换成 LaTeX 代码笔记..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                id="note-content-textarea"
                rows={10}
                className="w-full p-4 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            {/* Trigger buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={handleConvertLatex}
                disabled={converting}
                id="convert-latex-btn"
                className="py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {converting ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>智能LaTeX推导中...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5 text-indigo-200" />
                    <span>AI LaTeX 智能转换</span>
                  </>
                )}
              </button>

              <button
                onClick={handleSaveLog}
                id="save-log-btn"
                className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-emerald-200" />
                <span>归档到学习日志</span>
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-800/50 rounded-xl text-red-600 dark:text-red-400 text-[11px] text-center font-semibold">
                {error}
              </div>
            )}

            {/* ── Obsidian Export Status & Controls ── */}
            {selectedLogId && (() => {
              const currentLog = logs.find((l) => l.id === selectedLogId);
              if (!currentLog) return null;
              const status: NoteVerificationStatus = currentLog.exportStatus || "ai_draft";
              const canExport = isExportAllowed(status);
              const isExported = status === "exported";
              const statusLabel = getStatusLabel(status);
              const nextStatus = getNextStatus(status);

              const statusColors: Record<NoteVerificationStatus, string> = {
                ai_draft: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
                user_reviewed: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
                skeptic_checked: "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800",
                export_ready: "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
                exported: "bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-800",
              };

              const statusIcons: Record<NoteVerificationStatus, React.ReactNode> = {
                ai_draft: <Circle className="w-3 h-3" />,
                user_reviewed: <AlertCircle className="w-3 h-3" />,
                skeptic_checked: <AlertCircle className="w-3 h-3" />,
                export_ready: <CheckCircle2 className="w-3 h-3" />,
                exported: <Package className="w-3 h-3" />,
              };

              return (
                <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-700/50 bg-slate-50/30 dark:bg-slate-800/20 space-y-3">
                  {/* Status Header */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Package className="w-3 h-3" />
                      沉淀到 Obsidian
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusColors[status]} flex items-center gap-1`}>
                      {statusIcons[status]}
                      {statusLabel}
                    </span>
                  </div>

                  {/* Progress pipeline */}
                  <div className="flex items-center gap-1">
                    {(["ai_draft", "user_reviewed", "skeptic_checked", "export_ready", "exported"] as NoteVerificationStatus[]).map((s) => {
                      const order = ["ai_draft", "user_reviewed", "skeptic_checked", "export_ready", "exported"];
                      const currentIdx = order.indexOf(status);
                      const thisIdx = order.indexOf(s);
                      const isDone = thisIdx <= currentIdx;
                      const isCurrent = s === status;
                      return (
                        <React.Fragment key={s}>
                          <div
                            className={`w-2.5 h-2.5 rounded-full transition-all ${
                              isDone
                                ? isCurrent
                                  ? "bg-indigo-500 ring-2 ring-indigo-200 dark:ring-indigo-800 scale-125"
                                  : "bg-indigo-300 dark:bg-indigo-600"
                                : "bg-slate-200 dark:bg-slate-700"
                            }`}
                            title={getStatusLabel(s)}
                          />
                          {thisIdx < 4 && (
                            <div className={`flex-1 h-0.5 ${thisIdx < currentIdx ? "bg-indigo-300 dark:bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"}`} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {!isExported && (
                      <button
                        onClick={() => onAdvanceStatus(selectedLogId!)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-lg text-[10px] font-bold border border-indigo-100 dark:border-indigo-800 transition-colors flex items-center gap-1"
                      >
                        <ArrowRight className="w-3 h-3" />
                        推进到: {getStatusLabel(nextStatus)}
                      </button>
                    )}

                    {canExport && vaultConnected && (
                      <button
                        onClick={() => onExportSingleNote(selectedLogId!)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-colors flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        写入 {vaultName || "Vault"}
                      </button>
                    )}
                    {canExport && !vaultConnected && (
                      <button
                        onClick={() => onExportSingleNote(selectedLogId!)}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[10px] font-bold shadow-sm transition-colors flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        下载 .md 文件
                      </button>
                    )}

                    {/* Preview button — always visible */}
                    <button
                      onClick={() => {
                        const md = generateObsidianMarkdown(currentLog, currentLog.exportMetadata);
                        setObsidianPreviewContent(md);
                        setShowObsidianPreview(!showObsidianPreview);
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" />
                      {showObsidianPreview ? "收起预览" : "预览 Markdown"}
                    </button>
                  </div>

                  {/* Markdown Preview */}
                  {showObsidianPreview && (
                    <div className="mt-2 p-3 bg-white dark:bg-black/30 border border-slate-200 dark:border-slate-700 rounded-xl max-h-48 overflow-y-auto">
                      <pre className="text-[10px] font-mono text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                        {obsidianPreviewContent}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Historical Logs List */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm">
          <h4 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5 uppercase tracking-wider">
            <History className="w-3.5 h-3.5 text-indigo-500" />
            <span>历史归档笔记 ({logs.length})</span>
          </h4>

          {logs.length === 0 ? (
            <div className="text-center py-6 text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-slate-700/50 rounded-[16px]">
              暂无已保存的日志。
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {logs.map((log) => {
                const status = log.exportStatus || "ai_draft";
                const isSelected = log.id === selectedLogId;
                const statusBadges: Record<string, { color: string; label: string }> = {
                  ai_draft: { color: "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400", label: "草稿" },
                  user_reviewed: { color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400", label: "已修订" },
                  skeptic_checked: { color: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400", label: "已审查" },
                  export_ready: { color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400", label: "待导出" },
                  exported: { color: "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400", label: "已导出" },
                };
                const badge = statusBadges[status] || statusBadges.ai_draft;

                return (
                <div
                  key={log.id}
                  className={`p-3 bg-slate-50/50 dark:bg-black/20 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    isSelected ? "border-indigo-300 dark:border-indigo-600 bg-indigo-50/30 dark:bg-indigo-900/10" : "border-slate-100 dark:border-slate-700/50"
                  }`}
                >
                  <button
                    onClick={() => loadHistoricalNote(log)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 block truncate">
                        {log.title}
                      </span>
                      <span className={`text-[9px] font-semibold px-1 py-0.5 rounded ${badge.color} shrink-0`}>
                        {badge.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold font-mono block mt-0.5">
                      {log.date} · {log.category} · {log.studyHours}H{log.lastExportedAt ? ` · 导出:${log.lastExportedAt.slice(0,10)}` : ""}
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {onTestMe && (
                      <button
                        onClick={() => onTestMe(log.title)}
                        className="p-1.5 text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors flex items-center gap-1"
                        title="从笔记反向生成面试题"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-bold hidden sm:inline">考我</span>
                      </button>
                    )}
                    <button
                      onClick={() => onDeleteLog(log.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                      title="删除记录"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              )})}
            </div>
          )}
        </div>
      </motion.div>

      {/* RIGHT COLUMN: Rendered LaTeX & Code Explorer (7 cols) */}
      <motion.div variants={fadeInUp} className="lg:col-span-7 space-y-6">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm h-full flex flex-col justify-between print:border-none print:shadow-none print:bg-transparent print:p-0">
          <div className="space-y-4">
            {/* Split controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 print:hidden">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-500" />
                <h3 className="font-bold text-slate-800 dark:text-slate-100">LaTeX 实时渲染 & 代码视窗</h3>
              </div>

              <div className="flex items-center gap-2 bg-slate-100/50 dark:bg-black/30 p-0.5 rounded-[12px] border border-slate-200/50 dark:border-slate-700/50">
                <button
                  onClick={() => setViewMode("split")}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-[10px] transition-all ${
                    viewMode === "split" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                >
                  对比模式 (Split)
                </button>
                <button
                  onClick={() => setViewMode("render")}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-[10px] transition-all ${
                    viewMode === "render" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                >
                  数学渲染效果
                </button>
                <button
                  onClick={() => setViewMode("code")}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-[10px] transition-all ${
                    viewMode === "code" ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                >
                  查看源码
                </button>
              </div>
            </div>

            {/* Summary Banner */}
            {summary && (
              <div className="p-4 bg-emerald-50/80 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 rounded-[16px] leading-relaxed print:hidden">
                <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-400 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500" />
                  <span>学术概要 (AI Academic Abstract)</span>
                </h4>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium font-serif italic">{summary}</p>
              </div>
            )}

            {/* Note Display Stage */}
            <div className={`border border-slate-200/50 dark:border-slate-800/80 rounded-[16px] min-h-[350px] bg-slate-50/30 dark:bg-black/20 p-5 overflow-auto max-h-[500px] print:hidden ${viewMode === 'split' ? 'grid grid-cols-2 gap-4 p-0' : ''}`}>
              {latexCode ? (
                viewMode === "render" ? (
                  <div className="space-y-4 text-slate-800 dark:text-slate-200">
                    <LatexRenderer text={latexCode} />
                  </div>
                ) : viewMode === "code" ? (
                  <pre className="text-[11px] text-slate-700 dark:text-slate-300 font-mono whitespace-pre overflow-x-auto leading-relaxed selection:bg-indigo-100 dark:selection:bg-indigo-900/50">
                    {latexCode}
                  </pre>
                ) : (
                  <>
                    <div className="p-4 border-r border-slate-200 dark:border-slate-800 overflow-auto h-full bg-slate-50/50 dark:bg-black/20">
                      <pre className="text-[11px] text-slate-700 dark:text-slate-300 font-mono whitespace-pre overflow-x-auto leading-relaxed selection:bg-indigo-100 dark:selection:bg-indigo-900/50">
                        {latexCode}
                      </pre>
                    </div>
                    <div className="p-4 overflow-auto h-full bg-white/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-200">
                      <LatexRenderer text={latexCode} />
                    </div>
                  </>
                )
              ) : (
                /* Empty state of output */
                <div className="text-center py-24 text-slate-400 dark:text-slate-500 text-xs flex flex-col items-center justify-center h-full">
                  <div className="p-3 bg-slate-100/50 dark:bg-slate-800/50 rounded-full mb-3">
                    <Wand2 className="w-5 h-5 text-indigo-400 dark:text-indigo-500" />
                  </div>
                  <h5 className="font-bold text-slate-600 dark:text-slate-400 mb-1">等待 AI 生成学术 LaTeX 笔记</h5>
                  <p className="max-w-xs leading-relaxed text-[11px]">
                    输入完草稿后，点击左侧的 &ldquo;AI LaTeX 智能转换&rdquo; 按钮。AI 自动将公式、公式展开、定义和推导过程转换成专业的 LaTeX 文档。
                  </p>
                </div>
              )}
            </div>

            {/* Print Only Container */}
            <div className="hidden print:block latex-print-preview text-slate-800">
              {latexCode && <LatexRenderer text={latexCode} />}
            </div>
          </div>

          {/* Skeptic Check */}
          {(latexCode || content) && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSkepticCheck}
                  disabled={skepticLoading}
                  className="px-4 py-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  {skepticLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  )}
                  {skepticLoading ? "审查中..." : "Skeptic Check 逻辑挑错"}
                </button>
                {activeSkepticResult && (
                  <span className={`text-xs font-bold ${activeSkepticResult.passed ? "text-emerald-500" : "text-rose-500"}`}>
                    {activeSkepticResult.passed ? "✓ 通过" : `✕ ${activeSkepticResult.issues.length} 个问题`}
                  </span>
                )}
              </div>

              {activeSkepticResult && activeSkepticResult.issues.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {activeSkepticResult.issues.map((issue, i) => (
                    <div key={i} className="p-3 bg-rose-50/50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-800/30 rounded-xl text-left">
                      <div className="flex items-start gap-2">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 rounded shrink-0 mt-0.5">
                          {issue.type}
                        </span>
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-rose-700 dark:text-rose-400">{issue.description}</p>
                          {issue.location && (
                            <p className="text-[10px] text-slate-500">位置: {issue.location}</p>
                          )}
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400">建议: {issue.suggestion}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeSkepticResult?.passed && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">{activeSkepticResult.summary}</p>
              )}
            </div>
          )}

          {/* Action buttons (copy / download) */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-6 print:hidden">
            <button
              onClick={copyToClipboard}
              className="px-4 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{copied ? "已复制!" : "复制代码"}</span>
            </button>

            <button
              onClick={handlePrint}
              disabled={!latexCode}
              className="px-4 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-50 font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>导出 PDF 预览</span>
            </button>

            <button
              onClick={downloadTexFile}
              disabled={!latexCode}
              className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-300 dark:disabled:text-slate-600 text-white font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出 LaTeX (.tex)</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
