import React, { useState } from "react";
import {
  Radar, Target, Plus, X, ExternalLink, AlertTriangle, CheckCircle2, TrendingUp,
  ChevronDown, ChevronUp, Briefcase, MapPin, GraduationCap, Sparkles,
  Loader2, BarChart3, ArrowRight, Globe, FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { JobAnalysis, GapReport, MarketSummary } from "../types";
import { fetchWithTimeout } from "../utils/api";

// ── 本地 ──

const STORAGE_KEY_JOBS = "vibe_job_postings";
const STORAGE_KEY_PROFILES = "vibe_target_profiles";

function loadSavedJobs(): JobAnalysis[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_JOBS);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveJobs(jobs: JobAnalysis[]) {
  localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(jobs));
}

// ── 能力标签中文名 ──

const COMPETENCY_LABELS: Record<string, string> = {
  algorithms: "数据结构与算法",
  python: "Python",
  cpp: "C++",
  pytorch: "PyTorch",
  transformer: "Transformer",
  attention: "Attention 机制",
  pretraining: "预训练",
  sft_peft: "SFT / PEFT",
  rlhf_dpo: "RLHF / DPO / GRPO",
  distributed_training: "分布式训练",
  inference: "推理部署",
  quantization: "量化",
  kv_cache: "KV Cache",
  cuda_triton: "CUDA / Triton",
  vllm: "vLLM / TensorRT-LLM",
  rag: "RAG",
  agent: "Agent",
  langchain: "LangChain / LangGraph",
  evaluation: "模型评估",
  data_pipeline: "数据工程",
  paper: "论文",
  open_source: "开源贡献",
  project: "项目经验",
  math: "数学基础",
  system_design: "系统设计",
  communication: "沟通表达",
};

function getLabel(cid: string): string {
  return COMPETENCY_LABELS[cid] || cid;
}

const COMPETENCY_PATTERNS: Record<string, RegExp> = {
  algorithms: /leetcode|算法|哈希|双指针|滑动窗口|动态规划|图论|二叉树|堆|栈/i,
  python: /python|pytorch|代码手撕/i,
  cpp: /c\+\+|cuda|triton/i,
  pytorch: /pytorch|torch|训练实现/i,
  transformer: /transformer|decoder-only|encoder-decoder|ffn|swiGLU/i,
  attention: /attention|注意力|mha|mqa|gqa|mla|rope/i,
  pretraining: /预训练|pretrain|tokenizer|数据清洗|scaling law/i,
  sft_peft: /sft|lora|qlora|dora|peft|微调/i,
  rlhf_dpo: /rlhf|dpo|ppo|grpo|reward model|偏好|对齐/i,
  distributed_training: /分布式|deepspeed|ddp|allreduce|张量并行|流水线并行/i,
  inference: /推理|serving|prefill|decoding|continuous batching/i,
  quantization: /量化|quantization|gptq|awq|fp8|int8|int4/i,
  kv_cache: /kv cache|pagedattention|radixattention/i,
  cuda_triton: /cuda|triton|kernel|算子/i,
  vllm: /vllm|tensorrt|sglang|推理框架/i,
  rag: /rag|retrieval|rerank|embedding|向量数据库|检索/i,
  agent: /agent|react|tool use|智能体|multi-agent/i,
  langchain: /langchain|langgraph|stategraph/i,
  evaluation: /评测|evaluation|benchmark|mmlu|humaneval|幻觉/i,
  data_pipeline: /数据清洗|数据管线|去重|minhash|lsh|data pipeline/i,
  paper: /论文|paper|技术报告/i,
  open_source: /开源|复现|from scratch/i,
  project: /项目|实战|部署/i,
  math: /数学|概率|线性代数|方差|梯度|bellman|优化器/i,
  system_design: /系统设计|架构|服务化|吞吐|延迟|高可用/i,
  communication: /表达|答辩|一分钟|简历/i,
};

function taskSupportsCompetency(task: any, competencyId: string): boolean {
  const pattern = COMPETENCY_PATTERNS[competencyId];
  if (!pattern) return false;
  return pattern.test(`${task.title || ""} ${task.category || ""} ${(task.tags || []).join(" ")}`);
}

// ── 组件 ──

interface JobRadarProps {
  leetcodeTasks?: any[];
  theoryTasks?: any[];
}

export default function JobRadar({ leetcodeTasks = [], theoryTasks = [] }: JobRadarProps) {
  const [jobs, setJobs] = useState<JobAnalysis[]>(loadSavedJobs);
  const [showPanel, setShowPanel] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Input state
  const [urlInput, setUrlInput] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [inputMode, setInputMode] = useState<"url" | "paste">("url");

  // Async state
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzingMarket, setAnalyzingMarket] = useState(false);
  const [error, setError] = useState("");
  const [lastAnalysis, setLastAnalysis] = useState<JobAnalysis | null>(null);
  const [marketSummary, setMarketSummary] = useState<MarketSummary | null>(null);
  const [requiresPaste, setRequiresPaste] = useState(false);

  // UI state
  const [expandedJobIdx, setExpandedJobIdx] = useState<number | null>(null);
  const [showMarketPanel, setShowMarketPanel] = useState(false);

  // ── Handlers ──

  const handleAnalyze = async () => {
    setError("");
    setRequiresPaste(false);

    if (inputMode === "url" && !urlInput.trim()) {
      setError("请输入招聘链接");
      return;
    }
    if (inputMode === "paste" && !pastedText.trim()) {
      setError("请粘贴 JD 正文");
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetchWithTimeout("/api/jobs/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: inputMode === "url" ? urlInput.trim() : undefined,
          pastedText: inputMode === "paste" ? pastedText.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.requiresManualPaste) {
          setRequiresPaste(true);
          setError(data.error + " 请切换到「粘贴 JD 正文」模式。");
        } else {
          setError(data.error || "分析失败");
        }
        return;
      }

      const job = data as JobAnalysis;
      setLastAnalysis(job);
      setShowResults(true);

      // Save to local list
      const updated = [job, ...jobs];
      setJobs(updated);
      saveJobs(updated);

      // Success: clear inputs
      if (inputMode === "url") setUrlInput("");
      else setPastedText("");
    } catch (err: any) {
      setError(err.message || "网络错误");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeMarket = async () => {
    if (jobs.length === 0) return;
    setAnalyzingMarket(true);
    try {
      const res = await fetchWithTimeout("/api/jobs/market-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobs: jobs.slice(0, 20) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMarketSummary(data as MarketSummary);
        setShowMarketPanel(true);
      } else {
        setError(data.error || "市场分析失败");
      }
    } catch (err: any) {
      setError(err.message || "网络错误");
    } finally {
      setAnalyzingMarket(false);
    }
  };

  const handleDeleteJob = (idx: number) => {
    const updated = jobs.filter((_, i) => i !== idx);
    setJobs(updated);
    saveJobs(updated);
  };

  // Compute quick stats
  const jobCount = jobs.length;
  const companies = [...new Set(jobs.map((j) => j.company).filter(Boolean))];
  const uniqueSkills = [...new Set(jobs.flatMap((j) => (j.requirements || []).map((r) => r.competencyId).filter(Boolean)))];

  // Detect user gaps (simple heuristic based on task completion)
  const computeGaps = (job: JobAnalysis): GapReport => {
    const covered: string[] = [];
    const partial: string[] = [];
    const gaps: string[] = [];

    for (const req of job.requirements || []) {
      const cid = req.competencyId;
      if (!cid) continue;
      const label = getLabel(cid);

      const relatedTasks = [...leetcodeTasks, ...theoryTasks].filter((task: any) => taskSupportsCompetency(task, cid));
      const isCompleted = relatedTasks.some((task: any) => task.status === "Mastered");

      if (isCompleted) {
        covered.push(label);
      } else if (relatedTasks.length > 0) {
        partial.push(label);
      } else {
        gaps.push(label);
      }
    }

    const matchScore = job.requirements.length > 0
      ? Math.round(((covered.length + partial.length * 0.5) / job.requirements.length) * 100)
      : 0;

    return {
      jobId: job.id,
      company: job.company || "未知公司",
      roleTitle: job.roleTitle || "未知岗位",
      matchScore,
      covered: [...new Set(covered)],
      partial: [...new Set(partial)],
      gaps: [...new Set(gaps)],
      nonTrainingBarriers: job.nonTrainingBarriers || [],
      recommendedActions: job.recommendedActions || [],
      generatedAt: new Date().toISOString(),
    };
  };

  const gapReport = lastAnalysis ? computeGaps(lastAnalysis) : null;

  return (
    <div className="space-y-4" id="job-radar-container">
      {/* ── Compact Entry Bar ── */}
      <motion.div
        className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left: Title + quick stats */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">
                <Radar className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                岗位雷达 · Job Radar
              </h3>
            </div>
            {jobCount > 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 pl-8">
                已分析 {jobCount} 个岗位 · {companies.length} 家公司 · {uniqueSkills.length} 项高频能力
              </p>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 pl-8">
                输入企业招聘链接或 JD 正文，分析岗位要求与你的能力差距
              </p>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {jobCount > 1 && (
              <button
                onClick={handleAnalyzeMarket}
                disabled={analyzingMarket}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-lg text-xs font-bold border border-indigo-100 dark:border-indigo-800 flex items-center gap-1.5 transition-colors"
              >
                {analyzingMarket ? <Loader2 className="w-3 h-3 animate-spin" /> : <BarChart3 className="w-3 h-3" />}
                市场总览
              </button>
            )}
            <button
              onClick={() => { setShowPanel(!showPanel); setError(""); setRequiresPaste(false); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                showPanel
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-600"
                  : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
              }`}
            >
              {showPanel ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              {showPanel ? "收起" : "解析招聘岗位"}
            </button>
          </div>
        </div>
      </motion.div>

      {/* ── Expandable Input Panel ── */}
      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
              {/* Input mode toggle */}
              <div className="flex bg-slate-100/50 dark:bg-slate-800/50 p-1 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                <button
                  onClick={() => { setInputMode("url"); setError(""); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    inputMode === "url" ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm" : "text-slate-500"
                  }`}
                >
                  <Globe className="w-3 h-3" /> 招聘链接
                </button>
                <button
                  onClick={() => { setInputMode("paste"); setError(""); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    inputMode === "paste" ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm" : "text-slate-500"
                  }`}
                >
                  <FileText className="w-3 h-3" /> 粘贴 JD 正文
                </button>
              </div>

              {/* Input */}
              {inputMode === "url" ? (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    企业招聘链接
                  </label>
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://zhaopin.example.com/job/..."
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
                    onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                  />
                  {requiresPaste && (
                    <p className="text-[10px] text-amber-500 mt-1.5 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      无法读取该页面，请切换到「粘贴 JD 正文」模式
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    粘贴岗位描述
                  </label>
                  <textarea
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="粘贴完整的招聘需求描述（职位要求、岗位职责等）..."
                    rows={6}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200 font-mono leading-relaxed"
                  />
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30 rounded-xl text-red-600 dark:text-red-400 text-[11px] font-medium flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit */}
              <button
                onClick={handleAnalyze}
                disabled={analyzing}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>正在解析岗位...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>解析岗位要求</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Gap Report (after analysis) ── */}
      <AnimatePresence>
        {showResults && gapReport && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden"
          >
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Target className="w-4 h-4 text-blue-500" />
                  {gapReport.company} — {gapReport.roleTitle}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {lastAnalysis?.location && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {lastAnalysis.location}
                    </span>
                  )}
                  {lastAnalysis?.degreeRequirement && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <GraduationCap className="w-3 h-3" /> {lastAnalysis.degreeRequirement}
                    </span>
                  )}
                  {lastAnalysis?.recruitmentType && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded">
                      {lastAnalysis.recruitmentType === "campus" ? "校招" : lastAnalysis.recruitmentType === "internship" ? "实习" : lastAnalysis.recruitmentType === "experienced" ? "社招" : "未知"}
                    </span>
                  )}
                </div>
              </div>
              {/* Match Score Badge */}
              <div className="flex items-center gap-2 shrink-0">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                  gapReport.matchScore >= 70 ? "bg-emerald-500" :
                  gapReport.matchScore >= 40 ? "bg-amber-500" : "bg-rose-500"
                }`}>
                  {gapReport.matchScore}%
                </div>
                <span className="text-xs text-slate-400 font-medium">匹配度</span>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Column: Covered */}
              <div className="space-y-2.5">
                <h5 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 已覆盖 ({gapReport.covered.length})
                </h5>
                {gapReport.covered.length > 0 ? (
                  gapReport.covered.map((c, i) => (
                    <div key={i} className="text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-2.5 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-800/30">
                      ✓ {c}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">暂无已确认覆盖的能力</p>
                )}
              </div>

              {/* Column: Partial */}
              <div className="space-y-2.5">
                <h5 className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> 部分覆盖 ({gapReport.partial.length})
                </h5>
                {gapReport.partial.length > 0 ? (
                  gapReport.partial.map((c, i) => (
                    <div key={i} className="text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 px-2.5 py-1.5 rounded-lg border border-amber-100 dark:border-amber-800/30">
                      △ {c}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">无部分覆盖项</p>
                )}
              </div>

              {/* Column: Gaps */}
              <div className="space-y-2.5">
                <h5 className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> 明显缺口 ({gapReport.gaps.length})
                </h5>
                {gapReport.gaps.length > 0 ? (
                  gapReport.gaps.map((c, i) => (
                    <div key={i} className="text-xs bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 px-2.5 py-1.5 rounded-lg border border-rose-100 dark:border-rose-800/30">
                      ✕ {c}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">无检测到的明显缺口</p>
                )}

                {/* Non-training barriers */}
                {gapReport.nonTrainingBarriers.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <h5 className="text-xs font-bold text-slate-500 mb-2">非训练型门槛</h5>
                    {gapReport.nonTrainingBarriers.map((b, i) => (
                      <div key={i} className="text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded mb-1">
                        ! {b}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recommended Actions */}
            {gapReport.recommendedActions.length > 0 && (
              <div className="px-5 pb-5">
                <h5 className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  建议训练调整
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {gapReport.recommendedActions.map((act, i) => (
                    <div key={i} className="flex items-start gap-2 p-2.5 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-100/50 dark:border-blue-800/30">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded mt-0.5 shrink-0 ${
                        act.priority <= 2 ? "bg-rose-100 text-rose-600" :
                        act.priority === 3 ? "bg-amber-100 text-amber-600" :
                        "bg-slate-100 text-slate-500"
                      }`}>
                        P{act.priority}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{act.title}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{act.reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Close button */}
            <div className="px-5 pb-4 flex justify-end">
              <button
                onClick={() => setShowResults(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                关闭
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Saved Jobs List ── */}
      {jobs.length > 0 && (
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Briefcase className="w-3 h-3" />
              已保存岗位 ({jobs.length})
            </h4>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-[300px] overflow-y-auto">
            {jobs.map((job, idx) => {
              const isExpanded = expandedJobIdx === idx;
              return (
                <div key={job.id || idx} className="p-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => setExpandedJobIdx(isExpanded ? null : idx)}
                      className="flex-1 text-left flex items-center gap-3 min-w-0"
                    >
                      <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Briefcase className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                          {job.company} — {job.roleTitle}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {job.analyzedAt?.slice(0, 10)} · {job.requirements?.length || 0} 项能力要求
                        </p>
                      </div>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                    </button>
                    <button
                      onClick={() => handleDeleteJob(idx)}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  {/* Expanded detail */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 pl-10">
                          {job.requirements?.slice(0, 8).map((req, ri) => (
                            <div key={ri} className="flex items-start gap-2">
                              <span className={`text-[9px] font-bold px-1 py-0.5 rounded mt-0.5 shrink-0 ${
                                req.strength === "required" ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" :
                                req.strength === "preferred" ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" :
                                "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                              }`}>
                                {req.strength === "required" ? "必须" : req.strength === "preferred" ? "优先" : req.strength === "bonus" ? "加分" : "推测"}
                              </span>
                              <span className="text-[11px] text-slate-600 dark:text-slate-400">
                                {req.text}
                                {req.competencyId && (
                                  <span className="ml-1 text-[10px] text-blue-500 font-mono">[{getLabel(req.competencyId)}]</span>
                                )}
                              </span>
                            </div>
                          ))}
                          {job.url && (
                            <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-500 hover:underline inline-flex items-center gap-1 pt-1">
                              <ExternalLink className="w-3 h-3" /> 查看原始链接
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Market Summary Panel ── */}
      <AnimatePresence>
        {showMarketPanel && marketSummary && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-indigo-50/50 dark:bg-indigo-900/10 flex items-center justify-between">
              <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                市场总览 ({marketSummary.totalJobs} 个岗位)
              </h4>
              <button onClick={() => setShowMarketPanel(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Top Skills */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  市场高频能力
                </h5>
                {marketSummary.topSkills?.slice(0, 12).map((skill, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-400 w-6 text-right">{skill.frequency}/{marketSummary.totalJobs}</span>
                    <div className="flex-1 h-5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
                      <div
                        className="h-full bg-indigo-500/60 rounded-full"
                        style={{ width: `${(skill.frequency / marketSummary.totalJobs) * 100}%` }}
                      />
                      <span className="absolute inset-0 flex items-center pl-2 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                        {getLabel(skill.competencyId)}
                      </span>
                    </div>
                    {skill.strengthDistribution?.required > 0 && (
                      <span className="text-[9px] font-bold text-rose-500 bg-rose-50 dark:bg-rose-900/20 px-1 py-0.5 rounded">
                        必须×{skill.strengthDistribution.required}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Focus Recommendations */}
              <div className="space-y-4">
                {marketSummary.threeMonthFocus?.length > 0 && (
                  <div>
                    <h5 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> 未来 3 个月
                    </h5>
                    <ul className="space-y-1">
                      {marketSummary.threeMonthFocus.map((f, i) => (
                        <li key={i} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                          <ArrowRight className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {marketSummary.sixMonthFocus?.length > 0 && (
                  <div>
                    <h5 className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-2 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> 未来 6 个月
                    </h5>
                    <ul className="space-y-1">
                      {marketSummary.sixMonthFocus.map((f, i) => (
                        <li key={i} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                          <ArrowRight className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {marketSummary.twelveMonthFocus?.length > 0 && (
                  <div>
                    <h5 className="text-xs font-bold text-purple-600 dark:text-purple-400 mb-2 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> 未来 12 个月
                    </h5>
                    <ul className="space-y-1">
                      {marketSummary.twelveMonthFocus.map((f, i) => (
                        <li key={i} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                          <ArrowRight className="w-3 h-3 text-purple-500 shrink-0 mt-0.5" /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {marketSummary.commonGaps?.length > 0 && (
                  <div>
                    <h5 className="text-xs font-bold text-rose-600 dark:text-rose-400 mb-2">常见缺口</h5>
                    <ul className="space-y-1">
                      {marketSummary.commonGaps.slice(0, 5).map((g, i) => (
                        <li key={i} className="text-[11px] text-slate-500 flex items-start gap-1.5">
                          <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0 mt-0.5" /> {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
