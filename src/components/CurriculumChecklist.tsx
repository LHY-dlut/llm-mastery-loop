import React, { useEffect, useState } from "react";
import { Search, Filter, BookOpen, CheckSquare, RefreshCw, Star, Code, ArrowRight, Plus, Trash2, X, ExternalLink, Play, CheckCircle2, Sparkles, Loader2, Terminal, AlertTriangle } from "lucide-react";
import { CodeDrillDefinition, LeetcodeTask, TheoryTask, StudyMaterial } from "../types";
import { GRANDMASTER_TRACKS, TOTAL_GRANDMASTER_TOPICS } from "../data";
import { ML_FOUNDATION_INTERVIEW_POINT_COUNT } from "../data/mlFoundationTopics";
import { TOTAL_UNIFIED_THEORY_TOPICS, UNIFIED_THEORY_CATALOG } from "../theoryCatalog";
import { getLearningCardCacheKey, isCurrentLearningCard, LEARNING_CARD_KNOWLEDGE_VERSION, LEARNING_CARD_PROMPT_VERSION } from "../learningCardCache";
import CodeDrill from "./CodeDrill";
import ExamGeneratorModal from "./ExamGeneratorModal";
import LearningCardRenderer from "./learning-card/LearningCardRenderer";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";

const MasteryDot = ({ score }: { score?: number }) => {
  if (score === 2) {
    return (
      <div className="flex items-center gap-1 group relative cursor-help" title="已掌握">
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] border border-emerald-600"></div>
      </div>
    );
  } else if (score === 1) {
    return (
      <div className="flex items-center gap-1 group relative cursor-help" title="部分掌握">
        <div className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-500 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-1/2 bg-amber-500"></div>
        </div>
      </div>
    );
  } else if (score === 0) {
    return (
      <div className="flex items-center gap-1 group relative cursor-help" title="需复习/答错">
        <div className="w-2.5 h-2.5 rounded-full bg-rose-100 border-2 border-rose-400"></div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 group relative cursor-help" title="未验证">
      <div className="w-2.5 h-2.5 rounded-full border-2 border-slate-300 dark:border-slate-600"></div>
    </div>
  );
};

interface CurriculumChecklistProps {
  leetcodeTasks: LeetcodeTask[];
  theoryTasks: TheoryTask[];
  onUpdateLeetcodeStatus: (id: string, status: LeetcodeTask["status"]) => void;
  onUpdateTheoryStatus: (id: string, status: TheoryTask["status"]) => void;
  onToggleMistakeLeetcode: (id: string) => void;
  onToggleMistakeTheory: (id: string) => void;
  onStartNote: (title: string, category: string, isLeetcode: boolean, seedContent?: string) => void;
  onAddLeetcodeTask: (task: LeetcodeTask) => void;
  onDeleteLeetcodeTask: (id: string) => void;
  onAddTheoryTask: (task: TheoryTask) => void;
  onDeleteTheoryTask: (id: string) => void;
  onTestMe?: (topic: string) => void;
  onStudyMaterialGenerated?: (taskId: string, material: StudyMaterial, isLeetcode: boolean) => void;
  onCodeDrillResult?: (taskId: string, passed: boolean, isLeetcode: boolean) => void;
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as any } }
};

const LIST_BATCH_SIZE = 30;

const sourceRoleLabel = {
  official_reference: "官方核验",
  foundation: "知识底座",
  interview_hotspot: "近期高频",
  review_outline: "复习提纲",
  curriculum_outline: "训练路线",
} as const;

function getTaskSourceBadges(task: TheoryTask) {
  const strongestByRole = new Map<string, NonNullable<TheoryTask["sourceBindings"]>[number]>();
  (task.sourceBindings || []).forEach((binding) => {
    const previous = strongestByRole.get(binding.sourceRole);
    if (!previous || binding.trustLevel > previous.trustLevel) strongestByRole.set(binding.sourceRole, binding);
  });
  return [...strongestByRole.values()].sort((a, b) => b.trustLevel - a.trustLevel);
}

export default function CurriculumChecklist({
  leetcodeTasks,
  theoryTasks,
  onUpdateLeetcodeStatus,
  onUpdateTheoryStatus,
  onToggleMistakeLeetcode,
  onToggleMistakeTheory,
  onStartNote,
  onAddLeetcodeTask,
  onDeleteLeetcodeTask,
  onAddTheoryTask,
  onDeleteTheoryTask,
  onTestMe,
  onStudyMaterialGenerated,
  onCodeDrillResult,
}: CurriculumChecklistProps) {
  const [activeSubTab, setActiveSubTab] = useState<"leetcode" | "theory" | "weak_points">("leetcode");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | LeetcodeTask["status"]>("All");
  const [showMistakesOnly, setShowMistakesOnly] = useState(false);
  const [visibleLeetcodeCount, setVisibleLeetcodeCount] = useState(LIST_BATCH_SIZE);
  const [visibleTheoryCount, setVisibleTheoryCount] = useState(LIST_BATCH_SIZE);
  const [visibleWeakPointCount, setVisibleWeakPointCount] = useState(LIST_BATCH_SIZE);

  // State for Add Custom Task Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newType, setNewType] = useState<"leetcode" | "theory">("leetcode");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newDifficulty, setNewDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [formError, setFormError] = useState("");

  // State for Completion Prompt
  const [completionPrompt, setCompletionPrompt] = useState<{ id: string, title: string, category: string, isLeetcode: boolean } | null>(null);
  const [codeDrillTask, setCodeDrillTask] = useState<{ id: string; title: string; category: string; isLeetcode: boolean; definition?: CodeDrillDefinition } | null>(null);
  const [showTrackImport, setShowTrackImport] = useState(false);
  const [showMlFoundations, setShowMlFoundations] = useState(true);
  const [examGenerator, setExamGenerator] = useState<{ scopeKind: "module" | "track"; scopeId?: string } | null>(null);

  const handleSyncTrainingSources = () => {
    const existingIds = new Set(theoryTasks.map((t) => t.id));
    let added = 0, skipped = 0;
    const catalog = UNIFIED_THEORY_CATALOG;
    for (const t of catalog) {
      if (!existingIds.has(t.id)) { onAddTheoryTask({ ...t, dateAdded: new Date().toISOString() }); existingIds.add(t.id); added++; }
      else { skipped++; }
    }
    alert(added === 0 ? "训练目录已是最新版本，来源绑定会由版本迁移自动补齐。" : `训练源同步完成：新增 ${added} 个缺失专题，保留 ${skipped} 个已有任务及其状态。`);
  };

  const [studyModal, setStudyModal] = useState<{ open: boolean; task: LeetcodeTask | TheoryTask; isLeetcode: boolean } | null>(null);
  const [studyMaterial, setStudyMaterial] = useState<StudyMaterial | null>(null);
  const [loadingStudy, setLoadingStudy] = useState(false);
  const [studyError, setStudyError] = useState<string | null>(null);

  const handleOpenStudy = async (task: LeetcodeTask | TheoryTask, isLeetcode: boolean, forceRefresh = false) => {
    const taskType: StudyMaterial["type"] = isLeetcode ? "algorithm" : "track" in task && task.track === "project_drill" ? "project" : "theory";
    const cacheKey = getLearningCardCacheKey({ taskId: task.id, taskType, teachingDepth: "beginner" });
    setStudyModal({ open: true, task, isLeetcode });
    setStudyMaterial(null);
    setStudyError(null);
    setLoadingStudy(true);
    let requestTimeout: number | undefined;
    try {
      if (!forceRefresh) {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const parsed: unknown = JSON.parse(cached);
          if (isCurrentLearningCard(parsed, { taskId: task.id, taskType, teachingDepth: "beginner" })) {
            setStudyMaterial(parsed);
            onStudyMaterialGenerated?.(task.id, parsed, isLeetcode);
            return;
          }
          localStorage.removeItem(cacheKey);
        }
      } else {
        localStorage.removeItem(cacheKey);
      }
      const controller = new AbortController();
      requestTimeout = window.setTimeout(() => controller.abort(), 130000);
      const res = await fetch("/api/generate-study-material", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          taskId: task.id,
          taskTitle: task.title,
          category: task.category,
          difficulty: (task as any).difficulty,
          isLeetcode,
          currentMasteryScore: task.masteryScore,
          tags: task.tags || [],
          track: "track" in task ? task.track : undefined,
          sourceRefs: task.sourceRefs || [],
          sourceBindings: task.sourceBindings || [],
          passCriteria: task.passCriteria,
          subtopics: "subtopics" in task ? task.subtopics || [] : [],
          derivationTargets: "derivationTargets" in task ? task.derivationTargets || [] : [],
          comparisonTargets: "comparisonTargets" in task ? task.comparisonTargets || [] : [],
          codeDrills: "codeDrills" in task ? task.codeDrills || [] : [],
          taskInterviewHooks: "interviewHooks" in task ? task.interviewHooks || [] : [],
          taskType,
          teachingDepth: "beginner",
          schemaVersion: 3,
          promptVersion: LEARNING_CARD_PROMPT_VERSION,
          knowledgeVersion: LEARNING_CARD_KNOWLEDGE_VERSION,
          forceRefresh,
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "生成失败");
      const data = (await res.json()) as StudyMaterial;
      localStorage.setItem(cacheKey, JSON.stringify(data));
      setStudyMaterial(data);
      onStudyMaterialGenerated?.(task.id, data, isLeetcode);
    } catch (err: any) {
      setStudyError(err.name === "AbortError"
        ? "生成请求超时，请重新生成。"
        : err.message || "学习卡生成失败，请重新生成。");
    } finally {
      if (requestTimeout !== undefined) window.clearTimeout(requestTimeout);
      setLoadingStudy(false);
    }
  };

  /** 用户允许的状态转换 */
  const ALLOWED_USER_TRANSITIONS: Record<string, string[]> = {
    Todo: ["Learning"],
    Learning: ["Reviewing", "Todo"],
    Reviewing: ["ReadyForExam", "Learning"],
    ReadyForExam: ["Reviewing"],  // can only go back to reviewing; Mastered requires system cert
    Interviewing: [],              // system-controlled
    Mastered: [],                  // system-controlled (demotion handled separately)
  };

  const getNextUserStatus = (status: LeetcodeTask["status"]): LeetcodeTask["status"] | null => {
    if (status === "Todo") return "Learning";
    if (status === "Learning") return "Reviewing";
    if (status === "Reviewing") return "ReadyForExam";
    if (status === "ReadyForExam") return "Reviewing";
    return null;
  };

  const handleStatusUpdate = (task: LeetcodeTask | TheoryTask, newStatus: string, isLeetcode: boolean, e?: React.MouseEvent | React.ChangeEvent) => {
    const current = task.status;
    const allowed = ALLOWED_USER_TRANSITIONS[current] || [];

    if (!allowed.includes(newStatus)) {
      if (newStatus === "Mastered") {
        alert("❌ 不能手动设为「已掌握」。\n\n必须通过 Level-3 高压追问 + 逻辑审查 + 延迟复测，由系统认证。");
      } else if (newStatus === "Interviewing") {
        alert("请通过「AI 追问」入口进入面试模式，系统会自动设置此状态。");
      } else {
        alert(`不允许从「${current}」直接跳转到「${newStatus}」。`);
      }
      return;
    }

    if (isLeetcode) {
      onUpdateLeetcodeStatus(task.id, newStatus as any);
    } else {
      onUpdateTheoryStatus(task.id, newStatus as any);
    }

    if (newStatus === "ReadyForExam") {
      // Trigger confetti — the student is ready for the real test
      let originX = 0.5, originY = 0.5;
      if (e && (e as React.MouseEvent).clientX) {
        const me = e as React.MouseEvent;
        originX = me.clientX / window.innerWidth;
        originY = me.clientY / window.innerHeight;
      }
      confetti({
        particleCount: 50,
        spread: 45,
        origin: { x: originX, y: originY },
        colors: ['#6366f1', '#8b5cf6', '#a78bfa']
      });

      setCompletionPrompt({
        id: task.id,
        title: task.title,
        category: task.category,
        isLeetcode
      });
      setTimeout(() => {
        setCompletionPrompt(current => current?.id === task.id ? null : current);
      }, 8000);
    }
  };

  const handleSubmitCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError("标题不能为空");
      return;
    }
    if (!newCategory.trim()) {
      setFormError("分类不能为空");
      return;
    }

    setFormError("");

    if (newType === "leetcode") {
      const customId = `custom-lc-${Date.now()}`;
      onAddLeetcodeTask({
        id: customId,
        title: newTitle.trim(),
        category: newCategory.trim(),
        difficulty: newDifficulty,
        status: "Todo",
      });
    } else {
      const customId = `custom-th-${Date.now()}`;
      onAddTheoryTask({
        id: customId,
        title: newTitle.trim(),
        category: newCategory.trim(),
        status: "Todo",
      });
    }

    // Reset
    setNewTitle("");
    setNewCategory("");
    setShowAddForm(false);
  };

  const filteredLeetcode = leetcodeTasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || task.status === statusFilter;
    const matchesMistake = !showMistakesOnly || (task.isMistake || task.status === "Reviewing");
    return matchesSearch && matchesStatus && matchesMistake;
  });

  const filteredTheory = theoryTasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.subtopics || []).some((item) => item.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (task.interviewHooks || []).some((hook) => hook.question.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "All" || task.status === statusFilter;
    const matchesMistake = !showMistakesOnly || (task.isMistake || task.status === "Reviewing");
    return matchesSearch && matchesStatus && matchesMistake;
  });

  const weakPoints = [
    ...leetcodeTasks.filter(t => t.isMistake || ["Reviewing", "ReadyForExam", "Interviewing"].includes(t.status) || t.masteryScore === 0).map(t => ({ ...t, isLeetcode: true, type: "leetcode" as const })),
    ...theoryTasks.filter(t => t.isMistake || ["Reviewing", "ReadyForExam", "Interviewing"].includes(t.status) || t.masteryScore === 0).map(t => ({ ...t, isLeetcode: false, type: "theory" as const }))
  ];

  useEffect(() => {
    setVisibleLeetcodeCount(LIST_BATCH_SIZE);
    setVisibleTheoryCount(LIST_BATCH_SIZE);
    setVisibleWeakPointCount(LIST_BATCH_SIZE);
  }, [activeSubTab, searchQuery, statusFilter, showMistakesOnly]);

  const visibleLeetcode = filteredLeetcode.slice(0, visibleLeetcodeCount);
  const mlFoundationTasks = filteredTheory.filter((task) => task.track === "ml_foundations");
  const nonMlTheoryTasks = filteredTheory.filter((task) => task.track !== "ml_foundations");
  const visibleTheory = nonMlTheoryTasks.slice(0, visibleTheoryCount);
  const visibleWeakPoints = weakPoints.slice(0, visibleWeakPointCount);

  const getDifficultyColor = (diff: LeetcodeTask["difficulty"]) => {
    switch (diff) {
      case "Easy":
        return "text-emerald-600 bg-emerald-50 border-emerald-100";
      case "Medium":
        return "text-amber-600 bg-amber-50 border-amber-100";
      case "Hard":
        return "text-rose-600 bg-rose-50 border-rose-100";
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "Todo":
        return "text-slate-400 bg-slate-100 border-slate-200";
      case "Learning":
        return "text-blue-600 bg-blue-50 border-blue-100";
      case "Reviewing":
        return "text-amber-600 bg-amber-50 border-amber-100";
      case "ReadyForExam":
        return "text-indigo-600 bg-indigo-50 border-indigo-100";
      case "Interviewing":
        return "text-purple-600 bg-purple-50 border-purple-100";
      case "Mastered":
        return "text-emerald-600 bg-emerald-50 border-emerald-100";
      default:
        return "text-slate-400 bg-slate-100 border-slate-200";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "Todo": return "待学习";
      case "Learning": return "学习中";
      case "Reviewing": return "复习中";
      case "ReadyForExam": return "待考核";
      case "Interviewing": return "考核中";
      case "Mastered": return "已掌握";
      default: return status;
    }
  };

  return (
    <motion.div
      className="space-y-6"
      id="checklist-panel"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Search and Filters Section */}
      <motion.div variants={fadeInUp} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Toggle between Leetcode, Theory, and Weak Points */}
        <div className="flex w-full md:w-auto overflow-x-auto bg-slate-100/50 dark:bg-slate-800/50 p-1 rounded-2xl border border-slate-200/50 dark:border-slate-700/50">
          <button
            onClick={() => setActiveSubTab("leetcode")}
            id="checklist-leetcode-tab"
            className={`shrink-0 px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === "leetcode"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            LeetCode 经典100
          </button>
          <button
            onClick={() => setActiveSubTab("theory")}
            id="checklist-theory-tab"
            className={`shrink-0 px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === "theory"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            大模型与深度学习理论
          </button>
          <button
            onClick={() => setActiveSubTab("weak_points")}
            id="checklist-weak-points-tab"
            className={`shrink-0 px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === "weak_points"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm flex items-center gap-1.5"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1.5"
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${activeSubTab === "weak_points" ? "fill-amber-500 text-amber-500" : ""}`} />
            薄弱点聚合
          </button>
        </div>

        {/* Inputs */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:max-w-3xl">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜索题目、算法知识点、大模型原理..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="search-input"
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-all text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Status Filter */}
          <div className="relative flex items-center bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl px-3 py-2 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 mr-2" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              id="status-filter-select"
              className="bg-transparent text-xs font-semibold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="All">所有状态</option>
              <option value="Todo">待学习</option>
              <option value="Learning">学习中</option>
              <option value="Reviewing">复习中</option>
              <option value="ReadyForExam">待考核</option>
              <option value="Mastered">已掌握</option>
            </select>
          </div>

          {/* Mistake filter */}
          {activeSubTab !== "weak_points" && (
            <button
              onClick={() => setShowMistakesOnly(!showMistakesOnly)}
              className={`flex items-center gap-1.5 border rounded-xl px-3 py-2 shrink-0 text-xs font-semibold transition-all ${
                showMistakesOnly
                  ? "bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-400"
                  : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${showMistakesOnly ? "fill-amber-500" : ""}`} />
              <span>只看薄弱点 (包含星标、复习中)</span>
            </button>
          )}
        </div>
      </motion.div>

      {/* Add Custom Task Form Panel */}
      <motion.div variants={fadeInUp} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-4 sm:p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-2">
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Plus className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h4 className="break-words text-sm font-bold text-slate-800">自定义备考需求 (Custom Requirements)</h4>
              <p className="text-xs text-slate-400">在此添加你想额外温习的 LeetCode 算法题或大模型最新理论知识点</p>
            </div>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={`w-full sm:w-auto px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 ${
              showAddForm
                ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-100"
            }`}
          >
            {showAddForm ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>取消</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>添加题目 / 知识点</span>
              </>
            )}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleSubmitCustomTask} className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-fade-in">
            {formError && (
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-semibold">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-slate-400 mb-1">需求类型</label>
                <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => { setNewType("leetcode"); setFormError(""); }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      newType === "leetcode" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    LeetCode 算法
                  </button>
                  <button
                    type="button"
                    onClick={() => { setNewType("theory"); setFormError(""); }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      newType === "theory" ? "bg-white text-emerald-600 shadow-xs" : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    大模型理论
                  </button>
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="block text-[11px] font-bold text-slate-400 mb-1">标题名称</label>
                <input
                  type="text"
                  placeholder={newType === "leetcode" ? "例如：152. 乘积最大子数组" : "例如：Mamba 2.0 状态空间模型原理解析"}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 text-slate-700 font-medium"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 mb-1">知识分类</label>
                <input
                  type="text"
                  placeholder={newType === "leetcode" ? "例如：子数组" : "例如：LLM 前沿架构"}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 text-slate-700 font-medium"
                />
              </div>

              {newType === "leetcode" ? (
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">难度星级</label>
                  <select
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 text-slate-700 font-bold"
                  >
                    <option value="Easy">Easy (简单)</option>
                    <option value="Medium">Medium (中等)</option>
                    <option value="Hard">Hard (困难)</option>
                  </select>
                </div>
              ) : (
                <div className="md:col-span-2"></div>
              )}

              <div className="md:col-span-1 flex items-end">
                <button
                  type="submit"
                  className="w-full py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 shadow-sm shadow-indigo-100 flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </motion.div>

      {/* Main Checklist View */}
      <motion.div variants={fadeInUp} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        {activeSubTab === "leetcode" && (
          /* LEETCODE SECTION */
          <div id="leetcode-checklist-container">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Code className="w-4 h-4 text-indigo-500" />
                  <span>LeetCode 热题大模型核心算法集</span>
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">大模型面试中最常考的数据结构与高频刷题清单</p>
              </div>
              <span className="text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2.5 py-1 rounded-full">
                已选 {filteredLeetcode.length} 题
              </span>
            </div>

            {filteredLeetcode.length === 0 ? (
              <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-sm">
                没有找到符合检索条件的 LeetCode 题目。
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto">
                {visibleLeetcode.map((task) => (
                  <div
                    key={task.id}
                    id={`task-${task.id}`}
                    className="p-4 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      {/* Checkbox button */}
                      <motion.button
                        whileTap={{ scale: 0.8 }}
                        onClick={(e) => {
                          const nextStatus =
                            getNextUserStatus(task.status);
                          if (nextStatus) handleStatusUpdate(task, nextStatus, true, e);
                        }}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                          task.status === "Mastered"
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : task.status === "Reviewing"
                            ? "bg-indigo-50 border-indigo-300 text-indigo-600"
                            : "border-slate-300 text-transparent hover:border-slate-400"
                        }`}
                      >
                        {task.status === "Mastered" ? (
                          <motion.svg
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </motion.svg>
                        ) : task.status === "Reviewing" ? (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"
                          ></motion.span>
                        ) : null}
                      </motion.button>

                      <div>
                        <h4 className={`text-sm font-semibold flex items-center gap-2 text-slate-800 ${task.status === "Mastered" ? "line-through text-slate-400" : ""}`}>
                          {task.title}
                          <MasteryDot score={task.masteryScore} />
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {task.category}
                          </span>
                          <span className={`text-[10px] font-bold border px-1.5 py-0.5 rounded ${getDifficultyColor(task.difficulty)}`}>
                            {task.difficulty}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2.5 self-end sm:self-auto sm:shrink-0">
                      {/* Mistake Toggle */}
                      <button
                        onClick={() => onToggleMistakeLeetcode(task.id)}
                        className={`p-1.5 border rounded-lg transition-all ${
                          task.isMistake
                            ? "bg-amber-50 border-amber-200 text-amber-500 hover:bg-amber-100"
                            : "bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100 hover:text-amber-500"
                        }`}
                        title={task.isMistake ? "取消错题/重点" : "标记为错题/重点"}
                      >
                        <Star className={`w-3.5 h-3.5 ${task.isMistake ? "fill-amber-500" : ""}`} />
                      </button>

                      {/* Status select dropdown */}
                      <div className="relative">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusUpdate(task, e.target.value, true, e)}
                          className={`text-xs font-bold px-2.5 py-1.5 border rounded-lg cursor-pointer focus:outline-none transition-colors ${getStatusBadgeColor(
                            task.status
                          )}`}
                        >
                          <option value="Todo">待学习</option>
                          <option value="Learning">学习中</option>
                          <option value="Reviewing">复习中</option>
                          <option value="ReadyForExam">待考核</option>
                          <option value="Interviewing" disabled>考核中 (系统)</option>
                          <option value="Mastered" disabled>已掌握 (系统)</option>
                        </select>
                      </div>

                      {/* External Link to LeetCode */}
                      <a
                        href={`https://leetcode.cn/problemset/all/?search=${encodeURIComponent(task.title.split('.')[0] || task.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="去 LeetCode 刷题"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">去刷题</span>
                      </a>

                      {/* Launch study card */}
                      <button
                        onClick={() => handleOpenStudy(task, true)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="去学习"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>

                      {/* Code drill */}
                      <button
                        onClick={() => setCodeDrillTask({ id: task.id, title: task.title, category: task.category, isLeetcode: true, definition: task.codeDrill })}
                        className="p-1.5 text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="手撕代码"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                      </button>

                      {/* Launch note taking */}
                      <button
                        onClick={() => onStartNote(task.title, task.category, true)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="生成本题的 LaTeX 笔记"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">写笔记</span>
                      </button>

                      {/* Delete button */}
                      <button
                        onClick={() => onDeleteLeetcodeTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 border border-slate-100 rounded-lg transition-all"
                        title="从路线中删除此题"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {visibleLeetcode.length < filteredLeetcode.length && (
                  <div className="p-4 text-center">
                    <button
                      onClick={() => setVisibleLeetcodeCount((count) => count + LIST_BATCH_SIZE)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600"
                    >
                      继续加载（{visibleLeetcode.length} / {filteredLeetcode.length}）
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {activeSubTab === "theory" && (
          /* THEORY SECTION */
          <div id="theory-checklist-container">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Star className="w-4 h-4 text-emerald-500" />
                  <span>算法岗核心理论训练地图</span>
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  统一任务目录 · {GRANDMASTER_TRACKS.length} 条路线 · 共 {TOTAL_UNIFIED_THEORY_TOPICS} 专题 · 多来源绑定，不重复建题
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setExamGenerator({ scopeKind: "module" })}
                  className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-[10px] font-bold text-indigo-600 transition-colors hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                >
                  <CheckSquare className="h-3 w-3" />
                  生成试卷
                </button>
                <button
                  onClick={() => setShowTrackImport(!showTrackImport)}
                  className="text-[10px] font-bold px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors flex items-center gap-1 shadow-sm"
                >
                  <Sparkles className="w-3 h-3" />
                  训练源
                </button>
                <span className="text-xs font-mono font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-full flex items-center gap-1">
                  已加入 <span className="text-sm">{theoryTasks.length}</span> / {TOTAL_UNIFIED_THEORY_TOPICS}
                </span>
              </div>
            </div>

            {/* Unified training source panel */}
            <AnimatePresence>
              {showTrackImport && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-purple-50/30 dark:bg-purple-900/5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">训练源状态</p>
                        <p className="text-[10px] text-slate-400">来源只增强统一任务，不会按仓库重复创建同名知识点。</p>
                      </div>
                      <button onClick={handleSyncTrainingSources} className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[10px] font-bold">同步训练源</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { id: "official", name: "官方论文 / 文档 / 源码", role: "事实核验", trust: 5, status: "按需检索", count: theoryTasks.filter((task) => task.sourceRefs?.length).length },
                        { id: "sklearn", name: "scikit-learn 官方文档", role: "传统算法原理与工程参数核验", trust: 4, status: "已绑定", count: theoryTasks.filter((task) => task.track === "ml_foundations" && task.sourceRefs?.some((ref) => ref.startsWith("sklearn-"))).length },
                        { id: "ml-outline", name: "传统机器学习面试目录", role: "范围与高频问题提纲", trust: 1, status: "待逐项核验", count: theoryTasks.filter((task) => task.track === "ml_foundations").length },
                        { id: "github-supplemental", name: "GitHub 补充训练源", role: "PyTorch、RAG、应用工程、安全与可观测性", trust: "3-5", status: "10 个来源已核验", count: theoryTasks.filter((task) => task.sourceBindings?.some((binding) => ["pytorch_official_tutorials", "happy_llm", "genai_for_beginners", "prompt_engineering_guide", "rag_from_scratch", "llama_index_official", "litellm", "gpu_puzzles", "langfuse", "owasp_llm_top10"].includes(binding.sourceId))).length },
                        { id: "foundation", name: "LLM Interview Note", role: "基础知识主干", trust: 3, status: "已绑定", count: theoryTasks.filter((task) => task.sourceBindings?.some((binding) => binding.sourceRole === "foundation")).length },
                        { id: "hotspot", name: "Junvate Intern Guide", role: "近期面试热点", trust: 3, status: "已绑定", count: theoryTasks.filter((task) => task.sourceBindings?.some((binding) => binding.sourceRole === "interview_hotspot")).length },
                        { id: "feishu", name: "Junvate 飞书笔记", role: "快速复习提纲", trust: 2, status: "待授权导入", count: 0 },
                        { id: "curriculum", name: "宗师工程训练路线", role: "训练阶段规划", trust: 2, status: "已同步", count: TOTAL_GRANDMASTER_TOPICS },
                      ].map((source) => (
                        <div key={source.id} className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{source.name}</p>
                            <span className="text-[10px] font-mono text-slate-400">T{source.trust}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1">{source.role} · {source.status}</p>
                          <p className="text-[10px] font-bold text-purple-600 dark:text-purple-400 mt-1">{source.count} 个任务绑定</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-[10px] text-amber-600 dark:text-amber-400">飞书正文未读取；需要用户主动提供 Markdown、PDF 或粘贴文本后才能建立 review_outline 知识块。</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {mlFoundationTasks.length > 0 && (
              <div className="border-b border-slate-100 bg-emerald-50/30 dark:border-slate-800 dark:bg-emerald-950/10">
                <div className="flex w-full items-center justify-between gap-4 px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setShowMlFoundations((value) => !value)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">机器学习基础</h4>
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        {mlFoundationTasks.filter((task) => task.status === "Mastered").length} / {mlFoundationTasks.length}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">传统机器学习、模型评估、特征工程与常见面试题</p>
                    <p className="mt-1 text-[10px] font-semibold text-emerald-600">16 个核心专题 · {ML_FOUNDATION_INTERVIEW_POINT_COUNT} 个面试考点</p>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExamGenerator({ scopeKind: "track", scopeId: "ml_foundations" })}
                      className="rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
                    >
                      生成 Track 试卷
                    </button>
                    <button type="button" onClick={() => setShowMlFoundations((value) => !value)} className="rounded-md p-2 hover:bg-emerald-100/70" title={showMlFoundations ? "收起" : "展开"}>
                      <ArrowRight className={`h-4 w-4 text-slate-400 transition-transform ${showMlFoundations ? "rotate-90" : ""}`} />
                    </button>
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {showMlFoundations && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-emerald-100 dark:border-emerald-900/40">
                      <div className="divide-y divide-emerald-100/70 dark:divide-emerald-900/30">
                        {mlFoundationTasks.map((task) => (
                          <div key={task.id} id={`task-${task.id}`} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex items-start gap-2">
                                <span className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${task.priority === "P0" ? "bg-rose-100 text-rose-700" : task.priority === "P1" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"}`}>{task.priority}</span>
                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{task.title}</p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center justify-end gap-2">
                              <span className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${getStatusBadgeColor(task.status)}`}>{getStatusLabel(task.status)}</span>
                              <button onClick={() => handleOpenStudy(task, false)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">开始训练</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {filteredTheory.length === 0 ? (
              <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-sm">
                没有找到符合检索条件的理论专题。
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto">
                {visibleTheory.map((task) => (
                  <div
                    key={task.id}
                    id={`task-${task.id}`}
                    className="p-4 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      {/* Checkbox button */}
                      <motion.button
                        whileTap={{ scale: 0.8 }}
                        onClick={(e) => {
                          const nextStatus =
                            getNextUserStatus(task.status);
                          if (nextStatus) handleStatusUpdate(task, nextStatus, false, e);
                        }}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                          task.status === "Mastered"
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : task.status === "Reviewing"
                            ? "bg-indigo-50 border-indigo-300 text-indigo-600"
                            : "border-slate-300 text-transparent hover:border-slate-400"
                        }`}
                      >
                        {task.status === "Mastered" ? (
                          <motion.svg
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </motion.svg>
                        ) : task.status === "Reviewing" ? (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"
                          ></motion.span>
                        ) : null}
                      </motion.button>

                      <div>
                        <h4 className={`text-sm font-semibold flex items-center gap-2 text-slate-800 ${task.status === "Mastered" ? "line-through text-slate-400" : ""}`}>
                          {task.title}
                          <MasteryDot score={task.masteryScore} />
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {task.category}
                          </span>
                          {getTaskSourceBadges(task).map((binding) => (
                            <span
                              key={binding.sourceRole}
                              title={`${binding.sourceId} · 可信度 T${binding.trustLevel}${binding.lastCheckedAt ? ` · 核查于 ${binding.lastCheckedAt}` : ""}`}
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${binding.sourceRole === "interview_hotspot" ? "bg-rose-50 text-rose-600 border-rose-100" : binding.trustLevel >= 4 ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-50 text-slate-500 border-slate-200"}`}
                            >
                              {sourceRoleLabel[binding.sourceRole]} · T{binding.trustLevel}{binding.sourceRole === "interview_hotspot" ? ` · W${task.interviewWeight || binding.freshnessWeight || 3}` : ""}
                            </span>
                          ))}
                          {task.competencyId && (
                            <span title="统一能力节点" className="text-[10px] font-mono text-indigo-500 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-md">
                              {task.competencyId}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2.5 self-end sm:self-auto sm:shrink-0">
                      {/* Mistake Toggle */}
                      <button
                        onClick={() => onToggleMistakeTheory(task.id)}
                        className={`p-1.5 border rounded-lg transition-all ${
                          task.isMistake
                            ? "bg-amber-50 border-amber-200 text-amber-500 hover:bg-amber-100"
                            : "bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100 hover:text-amber-500"
                        }`}
                        title={task.isMistake ? "取消错题/重点" : "标记为错题/重点"}
                      >
                        <Star className={`w-3.5 h-3.5 ${task.isMistake ? "fill-amber-500" : ""}`} />
                      </button>

                      {/* Status select dropdown */}
                      <div className="relative">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusUpdate(task, e.target.value, false, e)}
                          className={`text-xs font-bold px-2.5 py-1.5 border rounded-lg cursor-pointer focus:outline-none transition-colors ${getStatusBadgeColor(
                            task.status
                          )}`}
                        >
                          <option value="Todo">待学习</option>
                          <option value="Learning">学习中</option>
                          <option value="Reviewing">复习中</option>
                          <option value="ReadyForExam">待考核</option>
                          <option value="Interviewing" disabled>考核中 (系统)</option>
                          <option value="Mastered" disabled>已掌握 (系统)</option>
                        </select>
                      </div>

                      {/* External Link to Search */}
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(task.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="去搜索引擎查找此理论"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">查资料</span>
                      </a>

                      {/* Launch study card */}
                      <button
                        onClick={() => handleOpenStudy(task, false)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="去学习 — AI 生成学习卡"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">去学习</span>
                      </button>

                      {(task.passCriteria?.mustImplement?.length || /Attention|RoPE|LayerNorm|RMSNorm|KV Cache|LoRA|DPO|PPO|ReAct|代码|实现/i.test(task.title)) ? (
                        <button
                          onClick={() => setCodeDrillTask({ id: task.id, title: task.title, category: task.category, isLeetcode: false, definition: task.codeDrill })}
                          className="p-1.5 text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                          title="代码手撕与 AI 审查"
                        >
                          <Terminal className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">手撕</span>
                        </button>
                      ) : null}

                      {/* Launch note taking */}
                      <button
                        onClick={() => onStartNote(task.title, task.category, false)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 bg-slate-50 hover:bg-emerald-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="生成本专题的 LaTeX 笔记"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">写笔记</span>
                      </button>

                      {/* Delete button */}
                      <button
                        onClick={() => onDeleteTheoryTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 border border-slate-100 rounded-lg transition-all"
                        title="从路线中删除此专题"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {visibleTheory.length < nonMlTheoryTasks.length && (
                  <div className="p-4 text-center">
                    <button
                      onClick={() => setVisibleTheoryCount((count) => count + LIST_BATCH_SIZE)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600"
                    >
                      继续加载（{visibleTheory.length} / {nonMlTheoryTasks.length}）
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {activeSubTab === "weak_points" && (
          /* WEAK POINTS SECTION */
          <div id="weak-points-container">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-amber-50/50 dark:bg-amber-900/10 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  <span>薄弱点聚合 (需重点复习)</span>
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">自动聚合星标任务、AI面试诊断不足项与待复习知识点</p>
              </div>
              <div className="flex items-center gap-2">
                {onTestMe && weakPoints.length > 0 && (
                  <button
                    onClick={() => {
                      const allTopics = weakPoints.map(wp => wp.title).join(", ");
                      onTestMe(`综合复习以下薄弱点: ${allTopics}`);
                    }}
                    className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 dark:hover:bg-amber-900/60 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    一键追问突破
                  </button>
                )}
                <span className="text-xs font-mono font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-full">
                  共 {weakPoints.length} 项
                </span>
              </div>
            </div>

            {weakPoints.length === 0 ? (
              <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-sm">
                当前没有被标记为薄弱点的任务。
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto">
                {visibleWeakPoints.map((task) => (
                  <div
                    key={task.id}
                    className="p-4 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        <MasteryDot score={task.masteryScore} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                          <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">
                            {task.type === "leetcode" ? "LC" : "TH"}
                          </span>
                          {task.title}
                          {task.isMistake && <Star className="w-3 h-3 fill-amber-500 text-amber-500" />}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {task.category}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Launch note taking */}
                      <button
                        onClick={() => onStartNote(task.title, task.category, task.isLeetcode)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="生成笔记"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">复习沉淀</span>
                      </button>

                      {/* Request self-exam — go to Reviewing */}
                      <button
                        onClick={() => {
                          if (task.status === "Reviewing") {
                            handleStatusUpdate(task, "ReadyForExam", task.isLeetcode);
                          }
                          onTestMe?.(task.title);
                        }}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold"
                        title="进入待考核并开始重新追问；通过后由系统更新薄弱状态"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">重新考核</span>
                      </button>
                    </div>
                  </div>
                ))}
                {visibleWeakPoints.length < weakPoints.length && (
                  <div className="p-4 text-center">
                    <button
                      onClick={() => setVisibleWeakPointCount((count) => count + LIST_BATCH_SIZE)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600"
                    >
                      继续加载（{visibleWeakPoints.length} / {weakPoints.length}）
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* ── Learning Card v3 ── */}
      <AnimatePresence>
        {studyModal?.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            {loadingStudy ? (
              <div className="flex w-full max-w-xl flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white py-24 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
                <p className="text-sm font-medium text-slate-500">DeepSeek 正在生成初学者深度学习卡...</p>
              </div>
            ) : studyMaterial ? (
              <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="w-full max-w-5xl">
                <LearningCardRenderer
                  material={studyMaterial}
                  onInterview={onTestMe ? () => { onTestMe(studyModal.task.title); setStudyModal(null); } : undefined}
                  onNote={() => { onStartNote(studyModal.task.title, studyModal.task.category, studyModal.isLeetcode, studyMaterial.latexNoteSeed); setStudyModal(null); }}
                  onRegenerate={() => void handleOpenStudy(studyModal.task, studyModal.isLeetcode, true)}
                  onClose={() => setStudyModal(null)}
                />
              </motion.div>
            ) : studyError ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="w-full max-w-lg rounded-lg border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/60 dark:bg-slate-900"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">学习卡暂未生成</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{studyError}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="关闭"
                    onClick={() => setStudyModal(null)}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setStudyModal(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    关闭
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleOpenStudy(studyModal.task, studyModal.isLeetcode, true)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    重新生成
                  </button>
                </div>
              </motion.div>
            ) : null}
          </div>
        )}
      </AnimatePresence>

      {/* Completion Prompt Bubble */}
      <AnimatePresence>
        {completionPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-4 max-w-sm flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">已进入待考核</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                这不是掌握认证。先完成 LaTeX 沉淀，再接受 Level-3 追问。
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onStartNote(completionPrompt.title, completionPrompt.category, completionPrompt.isLeetcode);
                    setCompletionPrompt(null);
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  去写笔记
                </button>
                <button
                  onClick={() => setCompletionPrompt(null)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  暂不需要
                </button>
              </div>
            </div>
            <button
              onClick={() => setCompletionPrompt(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Code Drill Modal */}
      {codeDrillTask && (
        <CodeDrill
          isOpen={!!codeDrillTask}
          onClose={() => setCodeDrillTask(null)}
          taskTitle={codeDrillTask.title}
          taskCategory={codeDrillTask.category}
          taskId={codeDrillTask.id}
          definition={codeDrillTask.definition}
          onReviewComplete={(passed) => onCodeDrillResult?.(codeDrillTask.id, passed, codeDrillTask.isLeetcode)}
        />
      )}

      {examGenerator && (
        <ExamGeneratorModal
          tasks={theoryTasks}
          initialScopeKind={examGenerator.scopeKind}
          initialScopeId={examGenerator.scopeId}
          onClose={() => setExamGenerator(null)}
        />
      )}
    </motion.div>
  );
}
