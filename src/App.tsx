import React, { lazy, Suspense, useState, useEffect, useRef } from "react";
import { LayoutDashboard, BookOpenCheck, Sparkles, FileCode2, AlertTriangle, ShieldCheck, Award, Download, Upload, Settings, MessageSquareText } from "lucide-react";
import { motion } from "motion/react";

// ── Version constants ──
const APP_VERSION = "2.1.0";
const STORAGE_SCHEMA_VERSION = 6;
const THEORY_CATALOG_VERSION = "2026.07.11-github-sources-v1";
const STORAGE_KEYS = ["vibe_settings", "vibe_leetcode_tasks", "vibe_theory_tasks", "vibe_theory_meta", "vibe_study_logs", "vibe_study_plan", "vibe_daily_loop", "vibe_job_postings", "vibe_target_profiles", "vibe_vault_metadata"];

function mergeLeetcodeTasks(defaults: LeetcodeTask[], stored: LeetcodeTask[]): LeetcodeTask[] {
  const storedById = new Map(stored.map((task) => [task.id, task]));
  const mergedDefaults = defaults.map((task) => {
    const saved = storedById.get(task.id);
    return saved ? { ...task, ...saved, id: task.id, title: task.title, category: task.category, difficulty: task.difficulty } : task;
  });
  const defaultIds = new Set(defaults.map((task) => task.id));
  return [...mergedDefaults, ...stored.filter((task) => !defaultIds.has(task.id))];
}

/** Merge new default tasks with stored user data — preserves status/notes/stars */
function mergeTheoryTasks(defaults: TheoryTask[], stored: TheoryTask[]): TheoryTask[] {
  const statusRank: Record<TaskStatus, number> = { Todo: 0, Learning: 1, Reviewing: 2, ReadyForExam: 3, Interviewing: 4, Mastered: 5 };
  const managedSourceIds = new Set(defaults.flatMap((task) => (task.sourceBindings || []).map((binding) => binding.sourceId)));
  const storedById = new Map<string, TheoryTask>();
  stored.forEach((task) => {
    const canonicalId = getCanonicalTaskId(task.id);
    const previous = storedById.get(canonicalId);
    if (!previous) {
      storedById.set(canonicalId, { ...task, id: canonicalId });
      return;
    }
    const stronger = statusRank[task.status] > statusRank[previous.status] ? task : previous;
    storedById.set(canonicalId, {
      ...previous,
      ...stronger,
      id: canonicalId,
      note: [...new Set([previous.note, task.note].filter(Boolean))].join("\n\n") || undefined,
      weaknessReasons: [...new Set([...(previous.weaknessReasons || []), ...(task.weaknessReasons || [])])],
      sourceRefs: [...new Set([...(previous.sourceRefs || []), ...(task.sourceRefs || [])])],
      sourceBindings: Array.from(new Map([...(previous.sourceBindings || []), ...(task.sourceBindings || [])].map((binding) => [`${binding.sourceId}:${binding.sourceTopicId || binding.refId || "root"}`, binding])).values()),
    });
  });
  const mergedDefaults = defaults.map((dt) => {
    const saved = storedById.get(dt.id);
    if (!saved) return dt;
    return {
      ...dt,
      status: saved.status,
      isMistake: saved.isMistake,
      masteryScore: saved.masteryScore,
      note: saved.note,
      lastReviewedAt: saved.lastReviewedAt,
      nextReviewAt: saved.nextReviewAt,
      reviewSchedule: saved.reviewSchedule,
      dateAdded: saved.dateAdded,
      weaknessReasons: saved.weaknessReasons,
      passCriteria: saved.passCriteria || dt.passCriteria,
      masteryEvidence: saved.masteryEvidence,
      codeDrillPassed: saved.codeDrillPassed,
      codeDrill: saved.codeDrill || dt.codeDrill,
      projectDefensePassed: saved.projectDefensePassed,
      latestDiagnosis: saved.latestDiagnosis,
      sourceRefs: saved.sourceRefs || dt.sourceRefs,
      competencyId: dt.competencyId || saved.competencyId,
      hotspotTags: [...new Set([...(dt.hotspotTags || []), ...(saved.hotspotTags || [])])],
      interviewWeight: dt.interviewWeight || saved.interviewWeight,
      sourceBindings: Array.from(new Map([
        ...(dt.sourceBindings || []),
        ...(saved.sourceBindings || []).filter((binding) => !managedSourceIds.has(binding.sourceId)),
      ].map((binding) => [`${binding.sourceId}:${binding.sourceTopicId || binding.refId || "root"}`, binding])).values()),
    };
  });
  const defaultIds = new Set(defaults.map((t) => t.id));
  const customTasks = [...storedById.values()].filter((t) => !defaultIds.has(t.id));
  return [...mergedDefaults, ...customTasks];
}

/** Locale-aware date string (YYYY-MM-DD in Asia/Shanghai) */
function todayStr(): string {
  return getLocalDateString();
}

// Types and presets
import { InterviewDiagnosis, LeetcodeTask, TheoryTask, StudyLog, StudyMaterial, StudyPlan, NoteVerificationStatus, ObsidianExportMetadata, TaskStatus, REVIEW_INTERVALS, DEMOTION_GRACE_DAYS } from "./types";
import { PRESET_LEETCODE_TASKS } from "./data";
import { pickVaultDirectory, loadDirectoryHandle, disconnectVault, getVaultMetadata, checkHandlePermission } from "./vaultConnector";

// Modular Components
const Dashboard = lazy(() => import("./components/Dashboard"));
const CurriculumChecklist = lazy(() => import("./components/CurriculumChecklist"));
const PlanGenerator = lazy(() => import("./components/PlanGenerator"));
const LatexStudio = lazy(() => import("./components/LatexStudio"));
const MockInterview = lazy(() => import("./components/MockInterview"));
const SettingsModal = lazy(() => import("./components/SettingsModal"));
import { AppSettings } from "./types";
import { applyDiagnosis } from "./masteryEngine";
import { applySourceBindings, getCanonicalTaskId, SOURCE_CATALOG_VERSION } from "./sourceBindings";
import { findBestMatchingTask } from "./taskMatching";
import { getLocalDateString } from "./utils/date";
import { UNIFIED_THEORY_CATALOG } from "./theoryCatalog";
import { clearLearningCardCache } from "./learningCardCache";

const getCompleteTheoryCatalog = (): TheoryTask[] => UNIFIED_THEORY_CATALOG;

const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  defaultStudyHours: 4,
  targetRole: "大模型算法工程师",
};

function TabLoading() {
  return (
    <div className="flex min-h-[320px] items-center justify-center text-sm font-medium text-slate-400">
      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-500" />
      正在加载训练模块...
    </div>
  );
}

function getNextNoteStatus(current: NoteVerificationStatus): NoteVerificationStatus {
  const order: NoteVerificationStatus[] = [
    "ai_draft",
    "user_reviewed",
    "skeptic_checked",
    "export_ready",
    "exported",
  ];
  const index = order.indexOf(current);
  return index >= 0 && index < order.length - 1 ? order[index + 1] : current;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "checklist" | "plan" | "latex_studio" | "mock_interview">("dashboard");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // State with LocalStorage fallbacks
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [leetcodeTasks, setLeetcodeTasks] = useState<LeetcodeTask[]>([]);
  const [theoryTasks, setTheoryTasks] = useState<TheoryTask[]>([]);
  const [logs, setLogs] = useState<StudyLog[]>([]);
  const [currentPlan, setCurrentPlan] = useState<StudyPlan | null>(null);

  // Connection indicator
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  // ── Obsidian Vault 连接状态 ──
  const [vaultHandle, setVaultHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [vaultMetadata, setVaultMetadata] = useState<ReturnType<typeof getVaultMetadata>>(null);
  const [vaultConnected, setVaultConnected] = useState(false);

  // Prepopulated state to carry notes from Checklist to LaTeX studio
  const [prepopulatedNote, setPrepopulatedNote] = useState<{
    title: string;
    category: string;
    isLeetcode: boolean;
    seedContent?: string;
  } | null>(null);

  const [prepopulatedMockTopic, setPrepopulatedMockTopic] = useState<string | null>(null);

  // Daily loop tracking state
  const [dailyLoop, setDailyLoop] = useState<{
    date: string;
    leetcode: number;
    theory: number;
    mock: number;
    latex: number;
  }>({
    date: todayStr(),
    leetcode: 0,
    theory: 0,
    mock: 0,
    latex: 0,
  });

  // On mount: load from LocalStorage or initialize with defaults
  useEffect(() => {
    // 0. Settings
    const savedSettings = localStorage.getItem("vibe_settings");
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(parsed);
        document.documentElement.classList.toggle("dark", parsed.darkMode);
      } catch {
        localStorage.removeItem("vibe_settings");
      }
    }

    // 1. LeetCode Tasks
    const savedLeetcode = localStorage.getItem("vibe_leetcode_tasks");
    let storedLeetcode: LeetcodeTask[] = [];
    if (savedLeetcode) {
      try { storedLeetcode = JSON.parse(savedLeetcode); } catch { /* ignore corrupt data */ }
    }
    const parsedLeetcode = mergeLeetcodeTasks(PRESET_LEETCODE_TASKS, storedLeetcode);
    setLeetcodeTasks(parsedLeetcode);
    localStorage.setItem("vibe_leetcode_tasks", JSON.stringify(parsedLeetcode));

    // 2. Theory Tasks — merge new defaults with stored user data
    const completeDefaultTheory = getCompleteTheoryCatalog();
    const theoryMeta = localStorage.getItem("vibe_theory_meta");
    let storedTheoryTasks: TheoryTask[] = [];
    const rawTheory = localStorage.getItem("vibe_theory_tasks");
    if (rawTheory) {
      try { storedTheoryTasks = JSON.parse(rawTheory); } catch { /* ignore corrupt data */ }
    }

    const needsMigration = !theoryMeta ||
      (() => { try { const m = JSON.parse(theoryMeta); return m.catalogVersion !== THEORY_CATALOG_VERSION || m.sourceCatalogVersion !== SOURCE_CATALOG_VERSION || m.schemaVersion !== STORAGE_SCHEMA_VERSION; } catch { return true; } })();

    // Always reconcile with the canonical catalog. Version flags control messaging,
    // but stale local data can never replace newly shipped catalog entries.
    const merged = mergeTheoryTasks(completeDefaultTheory, storedTheoryTasks);
    setTheoryTasks(merged);
    localStorage.setItem("vibe_theory_tasks", JSON.stringify(merged));
    localStorage.setItem("vibe_theory_meta", JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      catalogVersion: THEORY_CATALOG_VERSION,
      sourceCatalogVersion: SOURCE_CATALOG_VERSION,
      totalDefaultTopics: completeDefaultTheory.length,
      migratedAt: todayStr(),
    }));
    if (needsMigration && storedTheoryTasks.length > 0) {
      const newCount = Math.max(0, merged.length - storedTheoryTasks.length);
      if (newCount > 0) {
        setTimeout(() => {
          alert(`📚 训练路线已更新：新增 ${newCount} 个专题。你的学习进度和笔记已保留。`);
        }, 2000);
      }
    }

    // 3. Study Logs
    const savedLogs = localStorage.getItem("vibe_study_logs");
    if (savedLogs) {
      try { setLogs(JSON.parse(savedLogs)); } catch { localStorage.removeItem("vibe_study_logs"); }
    }

    // 4. Custom Study Plan
    const savedPlan = localStorage.getItem("vibe_study_plan");
    if (savedPlan) {
      try { setCurrentPlan(JSON.parse(savedPlan)); } catch { localStorage.removeItem("vibe_study_plan"); }
    }

    // 5. Daily Loop
    const savedLoop = localStorage.getItem("vibe_daily_loop");
    const today = todayStr();
    if (savedLoop) {
      try {
        const parsed = JSON.parse(savedLoop);
        if (parsed.date === today) setDailyLoop(parsed);
        else setDailyLoop({ date: today, leetcode: 0, theory: 0, mock: 0, latex: 0 });
      } catch {
        localStorage.removeItem("vibe_daily_loop");
      }
    }

    // 6. Delayed review check — auto-demote overdue Mastered tasks
    const checkReviewDue = <T extends LeetcodeTask | TheoryTask>(tasks: T[]): { updated: T[]; demoted: number } => {
      const today = todayStr();
      let demoted = 0;
      const updated = tasks.map((t) => {
        if (t.status === "Mastered" && t.reviewSchedule?.nextReviewAt) {
          const dueDate = new Date(t.reviewSchedule.nextReviewAt);
          const graceDate = new Date(dueDate);
          graceDate.setDate(graceDate.getDate() + DEMOTION_GRACE_DAYS);
          if (new Date(today) > graceDate) {
            demoted++;
            return { ...t, status: "Reviewing" as TaskStatus, isMistake: true } as T;
          }
        }
        return t;
      });
      return { updated, demoted };
    };

    const lcResult = checkReviewDue(parsedLeetcode);
    const savedTh = (() => { try { const r = localStorage.getItem("vibe_theory_tasks"); return r ? JSON.parse(r) : []; } catch { return []; } })();
    const thResult = checkReviewDue(savedTh);
    if (thResult.demoted > 0) { setTheoryTasks(thResult.updated as TheoryTask[]); saveTheoryToStorage(thResult.updated as TheoryTask[]); }
    if (lcResult.demoted > 0) { setLeetcodeTasks(lcResult.updated as LeetcodeTask[]); saveLeetcodeToStorage(lcResult.updated as LeetcodeTask[]); }
    if (lcResult.demoted + thResult.demoted > 0) {
      setTimeout(() => {
        alert(`⏰ 延迟复测提醒：${lcResult.demoted + thResult.demoted} 个已掌握知识点超过复测期限，已自动降级为「复习中」。请尽快回炉。`);
      }, 1000);
    }

    // 7. Query API Key configurations on mount
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        setHasApiKey(data.hasApiKey);
      })
      .catch(() => {
        setHasApiKey(false);
      });
  }, []);

  // Sync state changes to LocalStorage
  const saveLeetcodeToStorage = (updated: LeetcodeTask[]) => {
    setLeetcodeTasks(updated);
    localStorage.setItem("vibe_leetcode_tasks", JSON.stringify(updated));
  };

  const saveTheoryToStorage = (updated: TheoryTask[]) => {
    setTheoryTasks(updated);
    localStorage.setItem("vibe_theory_tasks", JSON.stringify(updated));
  };

  const saveLogsToStorage = (updated: StudyLog[]) => {
    setLogs(updated);
    localStorage.setItem("vibe_study_logs", JSON.stringify(updated));
  };

  // State modifiers
  const handleAddLeetcodeTask = (task: LeetcodeTask) => {
    const updated = [...leetcodeTasks, task];
    saveLeetcodeToStorage(updated);
  };

  const handleDeleteLeetcodeTask = (id: string) => {
    const updated = leetcodeTasks.filter((t) => t.id !== id);
    saveLeetcodeToStorage(updated);
  };

  const handleAddTheoryTask = (task: TheoryTask) => {
    const updated = [...theoryTasks, applySourceBindings(task)];
    saveTheoryToStorage(updated);
  };

  const handleDeleteTheoryTask = (id: string) => {
    const updated = theoryTasks.filter((t) => t.id !== id);
    saveTheoryToStorage(updated);
  };

  const updateDailyLoop = (key: "leetcode" | "theory" | "mock" | "latex", increment: number = 1) => {
    setDailyLoop((prev) => {
      const today = todayStr();
      const next = prev.date === today ? { ...prev, [key]: prev[key] + increment } : { date: today, leetcode: 0, theory: 0, mock: 0, latex: 0, [key]: increment };
      localStorage.setItem("vibe_daily_loop", JSON.stringify(next));
      return next;
    });
  };

  /** Initiate review schedule when a task is first mastered */
  const withReviewSchedule = <T extends LeetcodeTask | TheoryTask>(t: T, newStatus: TaskStatus): T => {
    if (newStatus !== "Mastered") return { ...t, status: newStatus };
    // If already has a schedule, just update lastReviewedAt
    if (t.reviewSchedule) {
      const newCount = t.reviewSchedule.reviewCount + 1;
      const nextIdx = Math.min(newCount, REVIEW_INTERVALS.length - 1);
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + REVIEW_INTERVALS[nextIdx]);
      return {
        ...t,
        status: newStatus,
        lastReviewedAt: todayStr(),
        nextReviewAt: getLocalDateString(nextDate),
        reviewSchedule: {
          ...t.reviewSchedule,
          reviewCount: newCount,
          nextReviewIndex: nextIdx,
          lastReviewedAt: todayStr(),
          nextReviewAt: getLocalDateString(nextDate),
        },
      };
    }
    // First time mastering
    const firstReview = new Date();
    firstReview.setDate(firstReview.getDate() + REVIEW_INTERVALS[0]);
    return {
      ...t,
      status: newStatus,
      lastReviewedAt: todayStr(),
      nextReviewAt: getLocalDateString(firstReview),
      reviewSchedule: {
        reviewCount: 0,
        nextReviewIndex: 0,
        lastReviewedAt: todayStr(),
        nextReviewAt: getLocalDateString(firstReview),
        masteredAt: todayStr(),
      },
    };
  };

  const handleUpdateLeetcodeStatus = (id: string, status: TaskStatus) => {
    if (status === "Mastered") {
      alert("Mastered 只能由证据状态引擎授予。");
      return;
    }
    const updated = leetcodeTasks.map((t) => (t.id === id ? withReviewSchedule(t, status) : t));
    saveLeetcodeToStorage(updated);
  };

  const handleUpdateTheoryStatus = (id: string, status: TaskStatus) => {
    if (status === "Mastered") {
      alert("Mastered 只能由证据状态引擎授予。");
      return;
    }
    const updated = theoryTasks.map((t) => (t.id === id ? withReviewSchedule(t, status) : t));
    saveTheoryToStorage(updated);
  };

  const handleToggleMistakeLeetcode = (id: string) => {
    const updated = leetcodeTasks.map((t) => (t.id === id ? { ...t, isMistake: !t.isMistake } : t));
    saveLeetcodeToStorage(updated);
  };

  const handleToggleMistakeTheory = (id: string) => {
    const updated = theoryTasks.map((t) => (t.id === id ? { ...t, isMistake: !t.isMistake } : t));
    saveTheoryToStorage(updated);
  };

  const resolveTargetTaskId = (topic: string, preferredTaskId?: string) => {
    if (preferredTaskId) return preferredTaskId;
    return findBestMatchingTask([...leetcodeTasks, ...theoryTasks], topic)?.id;
  };

  const handleInterviewStart = (topic: string, taskId?: string) => {
    const targetTaskId = resolveTargetTaskId(topic, taskId);
    if (!targetTaskId) return;
    const nextLc = leetcodeTasks.map((task) => task.id === targetTaskId ? { ...task, status: "Interviewing" as TaskStatus } : task);
    const nextTheory = theoryTasks.map((task) => task.id === targetTaskId ? { ...task, status: "Interviewing" as TaskStatus } : task);
    if (nextLc.some((task, index) => task !== leetcodeTasks[index])) saveLeetcodeToStorage(nextLc);
    if (nextTheory.some((task, index) => task !== theoryTasks[index])) saveTheoryToStorage(nextTheory);
  };

  const handleInterviewDiagnosis = (topic: string, diagnosis: InterviewDiagnosis, taskId?: string) => {
    const targetTaskId = resolveTargetTaskId(topic, taskId);
    let masteredLeetcode = false;
    let masteredTheory = false;
    const nextLc = leetcodeTasks.map((task) => {
      if (!targetTaskId || task.id !== targetTaskId) return task;
      const evaluated = applyDiagnosis(task, diagnosis, logs);
      if (evaluated.status === "Mastered") masteredLeetcode = true;
      return evaluated.status === "Mastered" ? withReviewSchedule(evaluated, "Mastered") : evaluated;
    });
    const nextTheory = theoryTasks.map((task) => {
      if (!targetTaskId || task.id !== targetTaskId) return task;
      const evaluated = applyDiagnosis(task, diagnosis, logs);
      if (evaluated.status === "Mastered") masteredTheory = true;
      return evaluated.status === "Mastered" ? withReviewSchedule(evaluated, "Mastered") : evaluated;
    });
    saveLeetcodeToStorage(nextLc);
    saveTheoryToStorage(nextTheory);
    updateDailyLoop("mock");
    if (masteredLeetcode) updateDailyLoop("leetcode");
    if (masteredTheory) updateDailyLoop("theory");
  };

  const handleStudyMaterialGenerated = (taskId: string, material: StudyMaterial, isLeetcode: boolean) => {
    const sourceRefs = material.citations.map((citation) => citation.id).filter(Boolean);
    if (isLeetcode) {
      saveLeetcodeToStorage(leetcodeTasks.map((task) => task.id === taskId ? { ...task, passCriteria: material.passCriteria, codeDrill: material.codeDrill, sourceRefs } : task));
    } else {
      saveTheoryToStorage(theoryTasks.map((task) => task.id === taskId ? { ...task, passCriteria: material.passCriteria, codeDrill: material.codeDrill, sourceRefs } : task));
    }
  };

  const handleCodeDrillResult = (taskId: string, passed: boolean, isLeetcode: boolean) => {
    const updateTask = <T extends LeetcodeTask | TheoryTask>(task: T): T => task.id !== taskId ? task : {
      ...task,
      codeDrillPassed: passed,
      status: passed ? task.status : "Reviewing",
      isMistake: passed ? task.isMistake : true,
      weaknessReasons: passed ? task.weaknessReasons : Array.from(new Set([...(task.weaknessReasons || []), "code_cannot_write" as const])),
    };
    if (isLeetcode) saveLeetcodeToStorage(leetcodeTasks.map(updateTask));
    else saveTheoryToStorage(theoryTasks.map(updateTask));
  };

  const handleAddLog = (log: StudyLog) => {
    const exists = logs.some((item) => item.id === log.id);
    const updated = exists ? logs.map((item) => item.id === log.id ? log : item) : [...logs, log];
    saveLogsToStorage(updated);

    if (!exists && log.latexCode && log.latexCode.trim().length > 0) {
      updateDailyLoop("latex");
    }

    // Also automatically tick off corresponding checklist tasks if title matches
    const lcMatch = leetcodeTasks.find((t) => t.title.includes(log.title) || log.title.includes(t.title));
    if (lcMatch && lcMatch.status !== "Mastered") {
      handleUpdateLeetcodeStatus(lcMatch.id, "ReadyForExam");
    }

    const thMatch = theoryTasks.find((t) => t.title.includes(log.title) || log.title.includes(t.title));
    if (thMatch && thMatch.status !== "Mastered") {
      handleUpdateTheoryStatus(thMatch.id, "ReadyForExam");
    }
  };

  const handleDeleteLog = (id: string) => {
    const updated = logs.filter((l) => l.id !== id);
    saveLogsToStorage(updated);
  };

  // ── Obsidian 导出相关 ──

  const handleUpdateLogExportStatus = (id: string, newStatus: NoteVerificationStatus, metadata?: ObsidianExportMetadata) => {
    const updated = logs.map((l) =>
      l.id === id
        ? {
            ...l,
            exportStatus: newStatus,
            exportMetadata: metadata || l.exportMetadata,
            lastExportedAt: newStatus === "exported" ? new Date().toISOString() : l.lastExportedAt,
          }
        : l
    );
    saveLogsToStorage(updated);
  };

  const handleAdvanceLogStatus = (id: string) => {
    const log = logs.find((l) => l.id === id);
    if (!log) return;
    const nextStatus = getNextNoteStatus(log.exportStatus || "ai_draft");
    if ((nextStatus === "skeptic_checked" || nextStatus === "export_ready") && log.logicCheckPassed !== true) {
      alert("必须先通过当前版本笔记的 Skeptic Check，才能推进到审查或导出状态。");
      return;
    }
    if (nextStatus === "exported") {
      alert("请使用导出按钮完成实际写入；系统只会在导出成功后标记为已导出。");
      return;
    }
    handleUpdateLogExportStatus(id, nextStatus);
  };

  const handleExportSingleNote = async (id: string) => {
    const log = logs.find((l) => l.id === id);
    if (!log) return;
    const { exportSingleNote } = await import("./obsidianExport");
    exportSingleNote(log, log.exportMetadata);
    // Mark as exported
    handleUpdateLogExportStatus(id, "exported");
  };

  const handleExportVault = async () => {
    // If connected to a local vault, write directly
    if (vaultHandle && vaultConnected) {
      const { syncExportReadyToVault } = await import("./obsidianExport");
      const results = await syncExportReadyToVault(vaultHandle, logs);
      const succeeded = results.filter((r) => r.success).length;
      const failed = results.filter((r) => !r.success).length;
      alert(
        `同步完成！\n成功写入 ${succeeded} 篇笔记${failed > 0 ? `\n失败 ${failed} 篇` : ""}`
      );
      // Mark synced logs as exported
      const updated = logs.map((l) => {
        if (l.exportStatus === "export_ready") {
          return { ...l, exportStatus: "exported" as NoteVerificationStatus, lastExportedAt: new Date().toISOString() };
        }
        return l;
      });
      saveLogsToStorage(updated);
      return;
    }
    // Fallback: download ZIP
    try {
      const { downloadObsidianVault } = await import("./obsidianExport");
      await downloadObsidianVault(logs);
    } catch (err: any) {
      alert("导出 Obsidian Vault 失败: " + err.message);
    }
  };

  // ── Vault 连接管理 ──

  const handleConnectVault = async () => {
    const handle = await pickVaultDirectory();
    if (handle) {
      setVaultHandle(handle);
      setVaultConnected(true);
      setVaultMetadata(getVaultMetadata());
    }
  };

  const handleDisconnectVault = async () => {
    disconnectVault();
    setVaultHandle(null);
    setVaultConnected(false);
    setVaultMetadata(null);
  };

  const handleExportSingleNoteToVault = async (id: string) => {
    const log = logs.find((l) => l.id === id);
    if (!log) return;

    // Prefer direct vault write if connected
    if (vaultHandle && vaultConnected) {
      const { writeSingleNoteToVault } = await import("./obsidianExport");
      const result = await writeSingleNoteToVault(vaultHandle, log, log.exportMetadata);
      if (result.success) {
        handleUpdateLogExportStatus(id, "exported");
        alert(`已写入 Vault:\n${result.filePath}`);
      } else {
        alert(`写入失败:\n${result.error}`);
      }
      return;
    }
    // Fallback
    const { exportSingleNote } = await import("./obsidianExport");
    exportSingleNote(log, log.exportMetadata);
    handleUpdateLogExportStatus(id, "exported");
  };

  // Restore vault connection on mount
  useEffect(() => {
    (async () => {
      const handle = await loadDirectoryHandle();
      if (handle) {
        const hasPermission = await checkHandlePermission(handle);
        if (hasPermission) {
          setVaultHandle(handle);
          setVaultConnected(true);
          setVaultMetadata(getVaultMetadata());
        } else {
          // Permission lost, clear stale handle
          disconnectVault();
        }
      }
    })();
  }, []);

  const handleSavePlan = (plan: StudyPlan) => {
    setCurrentPlan(plan);
    localStorage.setItem("vibe_study_plan", JSON.stringify(plan));
  };

  const handleSettingsChange = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem("vibe_settings", JSON.stringify(newSettings));
    document.documentElement.classList.toggle("dark", newSettings.darkMode);
  };

  const handleClearData = () => {
    // Only clear our own keys — not the entire domain localStorage
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    Object.keys(localStorage)
      .filter((key) => key.startsWith("study_material:") || key.startsWith("coach_feedback_"))
      .forEach((key) => localStorage.removeItem(key));
    disconnectVault();
    setVaultHandle(null);
    setVaultConnected(false);
    setVaultMetadata(null);
    setLeetcodeTasks(PRESET_LEETCODE_TASKS);
    const defaults = getCompleteTheoryCatalog();
    setTheoryTasks(defaults);
    setLogs([]);
    setCurrentPlan(null);
    setSettings(DEFAULT_SETTINGS);
    setDailyLoop({ date: todayStr(), leetcode: 0, theory: 0, mock: 0, latex: 0 });
    localStorage.setItem("vibe_leetcode_tasks", JSON.stringify(PRESET_LEETCODE_TASKS));
    localStorage.setItem("vibe_theory_tasks", JSON.stringify(defaults));
    localStorage.setItem("vibe_theory_meta", JSON.stringify({ schemaVersion: STORAGE_SCHEMA_VERSION, catalogVersion: THEORY_CATALOG_VERSION, sourceCatalogVersion: SOURCE_CATALOG_VERSION, totalDefaultTopics: defaults.length, migratedAt: todayStr() }));
    localStorage.setItem("vibe_settings", JSON.stringify(DEFAULT_SETTINGS));
    document.documentElement.classList.remove("dark");
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportData = () => {
    const data = {
      appVersion: APP_VERSION,
      storageSchemaVersion: STORAGE_SCHEMA_VERSION,
      theoryCatalogVersion: THEORY_CATALOG_VERSION,
      sourceCatalogVersion: SOURCE_CATALOG_VERSION,
      leetcodeTasks,
      theoryTasks,
      logs,
      currentPlan,
      settings,
      dailyLoop,
      jobPostings: (() => { try { return JSON.parse(localStorage.getItem("vibe_job_postings") || "[]"); } catch { return []; } })(),
      targetProfiles: (() => { try { return JSON.parse(localStorage.getItem("vibe_target_profiles") || "[]"); } catch { return []; } })(),
      vaultMetadata: (() => { try { return JSON.parse(localStorage.getItem("vibe_vault_metadata") || "null"); } catch { return null; } })(),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vibe-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (Array.isArray(data.leetcodeTasks)) saveLeetcodeToStorage(mergeLeetcodeTasks(PRESET_LEETCODE_TASKS, data.leetcodeTasks));
        if (Array.isArray(data.theoryTasks)) {
          const defaults = getCompleteTheoryCatalog();
          saveTheoryToStorage(mergeTheoryTasks(defaults, data.theoryTasks));
        }
        if (Array.isArray(data.logs)) saveLogsToStorage(data.logs);
        if (Object.prototype.hasOwnProperty.call(data, "currentPlan")) {
          setCurrentPlan(data.currentPlan || null);
          if (data.currentPlan) localStorage.setItem("vibe_study_plan", JSON.stringify(data.currentPlan));
          else localStorage.removeItem("vibe_study_plan");
        }
        if (data.settings) handleSettingsChange(data.settings);
        if (data.dailyLoop) {
          setDailyLoop(data.dailyLoop);
          localStorage.setItem("vibe_daily_loop", JSON.stringify(data.dailyLoop));
        }
        if (Array.isArray(data.jobPostings)) localStorage.setItem("vibe_job_postings", JSON.stringify(data.jobPostings));
        if (Array.isArray(data.targetProfiles)) localStorage.setItem("vibe_target_profiles", JSON.stringify(data.targetProfiles));
        if (data.vaultMetadata) localStorage.setItem("vibe_vault_metadata", JSON.stringify(data.vaultMetadata));
        alert("数据恢复成功！页面将刷新以重新加载岗位雷达和全部缓存状态。");
        window.location.reload();
      } catch (error) {
        alert("无效的备份文件格式！");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Switch tabs while pre-populating note
  const handleStartNote = (title: string, category: string, isLeetcode: boolean, seedContent?: string) => {
    setPrepopulatedNote({ title, category, isLeetcode, seedContent });
    setActiveTab("latex_studio");
  };

  const handleTestMe = (topic: string) => {
    setPrepopulatedMockTopic(topic);
    setActiveTab("mock_interview");
  };

  const handleRefreshCatalog = () => {
    const defaults = getCompleteTheoryCatalog();
    const merged = mergeTheoryTasks(defaults, theoryTasks);
    saveTheoryToStorage(merged);
    localStorage.setItem("vibe_theory_meta", JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      catalogVersion: THEORY_CATALOG_VERSION,
      sourceCatalogVersion: SOURCE_CATALOG_VERSION,
      totalDefaultTopics: defaults.length,
      migratedAt: todayStr(),
    }));
    alert(`训练目录已核对：${merged.length} 个理论/项目专题，用户状态与证据已保留。`);
  };

  const handleRebuildStudyCache = async () => {
    const cleared = clearLearningCardCache("legacy");
    await fetch("/api/study-cache/clear", { method: "POST" }).catch(() => undefined);
    alert(`旧版学习卡已失效，共清理 ${cleared} 条；用户任务、笔记、面试记录和 MasteryEvidence 未改动。`);
  };

  const handleClearStudyCache = async () => {
    const cleared = clearLearningCardCache("all");
    await fetch("/api/study-cache/clear", { method: "POST" }).catch(() => undefined);
    alert(`已仅清除学习卡缓存 ${cleared} 条，其他训练数据保持不变。`);
  };

  const handleRestoreDefaultCatalog = () => {
    if (!window.confirm("恢复默认课程会重置任务状态，但保留学习日志、计划和设置。是否继续？")) return;
    const defaults = getCompleteTheoryCatalog();
    saveLeetcodeToStorage(PRESET_LEETCODE_TASKS);
    saveTheoryToStorage(defaults);
    localStorage.setItem("vibe_theory_meta", JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      catalogVersion: THEORY_CATALOG_VERSION,
      sourceCatalogVersion: SOURCE_CATALOG_VERSION,
      totalDefaultTopics: defaults.length,
      migratedAt: todayStr(),
    }));
    alert("默认课程已恢复，学习日志与个人设置未改动。");
  };

  return (
    <div className="min-h-screen bg-[#fbfbfd] dark:bg-[#121212] text-slate-800 dark:text-slate-100 font-sans flex flex-col antialiased transition-colors">
      {/* Top Banner: Key status */}
      {hasApiKey === false && (
        <div id="key-warning-banner" className="bg-amber-500 text-white text-xs font-semibold px-4 py-2 text-center flex items-center justify-center gap-2 relative z-50 shadow-sm animate-fade-in print:hidden">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            DeepSeek API Key 未配置。请在本地 `.env` 文件中设置 **DEEPSEEK_API_KEY**。
          </span>
        </div>
      )}

      {/* Main Header */}
      <header className="bg-white/70 dark:bg-[#121212]/70 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 py-3 sm:py-4 px-4 sm:px-6 sticky top-0 z-40 transition-colors print:hidden">
        <div className="relative max-w-7xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          {/* Logo Title */}
          <div className="flex min-w-0 items-center gap-3 pr-12 sm:pr-0">
            <div className="w-10 h-10 shrink-0 bg-black dark:bg-white rounded-[14px] flex items-center justify-center text-white dark:text-black shadow-sm">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex min-w-0 items-center gap-1.5">
                <span className="truncate">Vibe LLM Job Prep</span>
                <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-700">
                  v{APP_VERSION}
                </span>
              </h1>
              <p className="truncate text-[11px] text-slate-400 font-medium tracking-tight">大模型算法求职自律路线图 & LaTeX 笔记生成器</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav role="tablist" aria-label="主功能" className="flex w-full sm:w-auto max-w-full items-center gap-1 overflow-x-auto bg-slate-100/80 dark:bg-slate-800/80 p-1.5 rounded-full border border-slate-200/50 dark:border-slate-700/50 shadow-inner">
            <button
              onClick={() => setActiveTab("dashboard")}
              id="tab-dashboard"
              role="tab"
              aria-selected={activeTab === "dashboard"}
              aria-controls="panel-dashboard"
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "dashboard"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>数据大盘</span>
            </button>

            <button
              onClick={() => setActiveTab("checklist")}
              id="tab-checklist"
              role="tab"
              aria-selected={activeTab === "checklist"}
              aria-controls="panel-checklist"
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "checklist"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>高频备考纲要</span>
            </button>

            <button
              onClick={() => setActiveTab("plan")}
              id="tab-plan"
              role="tab"
              aria-selected={activeTab === "plan"}
              aria-controls="panel-plan"
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "plan"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>定制路线图</span>
            </button>

            <button
              onClick={() => setActiveTab("latex_studio")}
              id="tab-latex_studio"
              role="tab"
              aria-selected={activeTab === "latex_studio"}
              aria-controls="panel-latex_studio"
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "latex_studio"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>LaTeX 笔记工坊</span>
            </button>

            <button
              onClick={() => setActiveTab("mock_interview")}
              id="tab-mock_interview"
              role="tab"
              aria-selected={activeTab === "mock_interview"}
              aria-controls="panel-mock_interview"
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "mock_interview"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>模拟面试</span>
            </button>
          </nav>

          {/* Settings Control in header */}
          <div className="absolute right-0 top-0 sm:static flex items-center gap-2 font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center justify-center p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-700 transition-colors"
              title="全局设置"
            >
              <Settings className="w-4 h-4" />
            </button>
            <input
              type="file"
              accept=".json"
              ref={fileInputRef}
              onChange={handleImportData}
              className="hidden"
            />
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main data-active-tab={activeTab} className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Suspense key={activeTab} fallback={<TabLoading />}>
          {activeTab === "dashboard" && (
            <motion.div
              key="dashboard"
              id="panel-dashboard"
              role="tabpanel"
              aria-labelledby="tab-dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <Dashboard
                leetcodeTasks={leetcodeTasks}
                theoryTasks={theoryTasks}
                logs={logs}
                dailyLoop={dailyLoop}
                onNavigateToTab={(tab: any) => setActiveTab(tab)}
              />
            </motion.div>
          )}

          {activeTab === "checklist" && (
            <motion.div
              key="checklist"
              id="panel-checklist"
              role="tabpanel"
              aria-labelledby="tab-checklist"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <CurriculumChecklist
                leetcodeTasks={leetcodeTasks}
                theoryTasks={theoryTasks}
                onUpdateLeetcodeStatus={handleUpdateLeetcodeStatus}
                onUpdateTheoryStatus={handleUpdateTheoryStatus}
                onToggleMistakeLeetcode={handleToggleMistakeLeetcode}
                onToggleMistakeTheory={handleToggleMistakeTheory}
                onStartNote={handleStartNote}
                onAddLeetcodeTask={handleAddLeetcodeTask}
                onDeleteLeetcodeTask={handleDeleteLeetcodeTask}
                onAddTheoryTask={handleAddTheoryTask}
                onDeleteTheoryTask={handleDeleteTheoryTask}
                onTestMe={handleTestMe}
                onStudyMaterialGenerated={handleStudyMaterialGenerated}
                onCodeDrillResult={handleCodeDrillResult}
              />
            </motion.div>
          )}

          {activeTab === "plan" && (
            <motion.div
              key="plan"
              id="panel-plan"
              role="tabpanel"
              aria-labelledby="tab-plan"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <PlanGenerator currentPlan={currentPlan} onSavePlan={handleSavePlan} settings={settings} />
            </motion.div>
          )}

          {activeTab === "latex_studio" && (
            <motion.div
              key="latex_studio"
              id="panel-latex_studio"
              role="tabpanel"
              aria-labelledby="tab-latex_studio"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <LatexStudio
                logs={logs}
                onAddLog={handleAddLog}
                onDeleteLog={handleDeleteLog}
                prepopulatedNote={prepopulatedNote}
                onClearPrepopulatedNote={() => setPrepopulatedNote(null)}
                onTestMe={(topic: string) => {
                  setPrepopulatedMockTopic(topic);
                  setActiveTab("mock_interview");
                }}
                onUpdateExportStatus={handleUpdateLogExportStatus}
                onAdvanceStatus={handleAdvanceLogStatus}
                onExportSingleNote={handleExportSingleNoteToVault}
                vaultConnected={vaultConnected}
                vaultName={vaultMetadata?.vaultName}
              />
            </motion.div>
          )}

          {activeTab === "mock_interview" && (
            <motion.div
              key="mock_interview"
              id="panel-mock_interview"
              role="tabpanel"
              aria-labelledby="tab-mock_interview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <MockInterview
                hasApiKey={!!hasApiKey}
                leetcodeTasks={leetcodeTasks}
                theoryTasks={theoryTasks}
                initialTopic={prepopulatedMockTopic}
                onClearInitialTopic={() => setPrepopulatedMockTopic(null)}
                onInterviewStart={handleInterviewStart}
                onMockInterviewComplete={handleInterviewDiagnosis}
              />
            </motion.div>
          )}
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="bg-[#fbfbfd] dark:bg-[#121212] py-8 mt-auto text-center text-slate-400 dark:text-slate-500 text-xs print:hidden">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-medium">
          <p>© 2026 Vibe LLM Job Prep & LaTeX Planner. All rights reserved.</p>
          <p className="flex items-center gap-1">
            <span>Powered by</span>
            <span className="text-slate-600 dark:text-slate-400 font-bold flex items-center gap-0.5">
              <Sparkles className="w-3 h-3 text-blue-500" />
              DeepSeek
            </span>
          </p>
        </div>
      </footer>

      <Suspense fallback={null}>
      {isSettingsOpen && <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSettingsChange={handleSettingsChange}
        hasApiKey={hasApiKey}
        onExport={handleExportData}
        onImportClick={() => {
          setIsSettingsOpen(false);
          fileInputRef.current?.click();
        }}
        onClearData={handleClearData}
        onExportVault={handleExportVault}
        vaultExportCount={logs.filter((l) => l.exportStatus === "export_ready" || l.exportStatus === "exported").length}
        vaultConnected={vaultConnected}
        vaultName={vaultMetadata?.vaultName}
        vaultLastSync={vaultMetadata?.lastSyncAt}
        onConnectVault={handleConnectVault}
        onDisconnectVault={handleDisconnectVault}
        onRefreshCatalog={handleRefreshCatalog}
        onRebuildStudyCache={handleRebuildStudyCache}
        onClearStudyCache={handleClearStudyCache}
        onRestoreDefaultCatalog={handleRestoreDefaultCatalog}
        appVersion={APP_VERSION}
      />}
      </Suspense>
    </div>
  );
}
