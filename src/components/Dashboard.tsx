import React, { useState, useEffect } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, LineChart, Line, Legend, CartesianGrid } from "recharts";
import { ActivityCalendar } from "react-activity-calendar";
import { ArrowRight, Award, BrainCircuit, CheckCircle2, Flame, Hourglass, ShieldAlert, Sparkles, TrendingUp } from "lucide-react";
import { StudyLog, LeetcodeTask, TheoryTask, DailyLoop } from "../types";
import { motion } from "motion/react";
import JobRadar from "./JobRadar";
import { getLocalDateString } from "../utils/date";
import { fetchWithTimeout } from "../utils/api";

/** Calculate priority score for today's recommendation */
function computePriority(
  t: LeetcodeTask | TheoryTask,
  marketDemand: number = 1,
  targetCompany: number = 1
): number {
  const status = t.status;
  // Only consider actionable states
  if (status === "Mastered" || status === "Interviewing") return -1;

  const baseInterview = (t as any).interviewWeight ?? 3;
  const weakness = status === "Reviewing" || t.isMistake ? 5 : status === "ReadyForExam" ? 4 : status === "Learning" ? 3 : 2;
  const prereqImpact = 1; // simplified
  const urgency = t.reviewSchedule?.nextReviewAt
    ? (new Date(t.reviewSchedule.nextReviewAt) < new Date() ? 5 : 1)
    : 1;

  return (
    baseInterview * 0.30 +
    marketDemand * 0.25 +
    targetCompany * 0.25 +
    weakness * 0.15 +
    prereqImpact * 0.05 +
    urgency
  );
}

function getNextStep(
  leetcodeTasks: LeetcodeTask[],
  theoryTasks: TheoryTask[]
): { task: LeetcodeTask | TheoryTask; isLeetcode: boolean; reason: string } | null {
  const all: Array<{ task: LeetcodeTask | TheoryTask; isLeetcode: boolean; score: number }> = [];

  for (const t of leetcodeTasks) {
    const s = computePriority(t);
    if (s > 0) all.push({ task: t, isLeetcode: true, score: s });
  }
  for (const t of theoryTasks) {
    const s = computePriority(t);
    if (s > 0) all.push({ task: t, isLeetcode: false, score: s });
  }

  all.sort((a, b) => b.score - a.score);
  if (all.length === 0) return null;

  const best = all[0];
  let reason = "";
  if (best.task.isMistake) reason = "标记为薄弱点，优先回炉";
  else if (best.task.status === "ReadyForExam") reason = "已沉淀待考核，只差临门一脚";
  else if (best.task.status === "Reviewing") reason = "复习中，建议趁热打铁";
  else if (best.task.reviewSchedule?.nextReviewAt) reason = `复测期限将至`;
  else reason = "高优先级训练项";

  return { task: best.task, isLeetcode: best.isLeetcode, reason };
}

interface DashboardProps {
  leetcodeTasks: LeetcodeTask[];
  theoryTasks: TheoryTask[];
  logs: StudyLog[];
  dailyLoop: DailyLoop;
  onNavigateToTab: (tab: string) => void;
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
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as any } }
};

export default function Dashboard({ leetcodeTasks, theoryTasks, logs, dailyLoop, onNavigateToTab }: DashboardProps) {
  const [coachFeedback, setCoachFeedback] = useState<{
    assessment: string;
    recommendations: string[];
    criticalFlaws: string[];
    nextAction: string;
  } | null>(null);
  const [loadingCoach, setLoadingCoach] = useState(false);
  const [coachError, setCoachError] = useState("");

  // Weekly Report
  const [weeklyReport, setWeeklyReport] = useState<any>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const fetchWeeklyReport = async () => {
    setLoadingReport(true);
    try {
      const res = await fetchWithTimeout("/api/weekly-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leetcodeTasks, theoryTasks, logs,
          dailyLoop: { leetcode: dailyLoop?.leetcode, theory: dailyLoop?.theory, mock: dailyLoop?.mock },
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(()=>({}))).error || "生成失败");
      const data = await res.json();
      setWeeklyReport(data);
    } catch (err: any) {
      alert("周战报生成失败: " + err.message);
    } finally {
      setLoadingReport(false);
    }
  };

  // Statistics calculations
  const totalLeetcode = leetcodeTasks.length;
  const completedLeetcode = leetcodeTasks.filter((t) => t.status === "Mastered").length;
  const reviewingLeetcode = leetcodeTasks.filter((t) => ["Reviewing", "ReadyForExam", "Interviewing"].includes(t.status)).length;
  const leetcodePercent = totalLeetcode > 0 ? Math.round((completedLeetcode / totalLeetcode) * 100) : 0;

  const totalTheory = theoryTasks.length;
  const completedTheory = theoryTasks.filter((t) => t.status === "Mastered").length;
  const reviewingTheory = theoryTasks.filter((t) => ["Reviewing", "ReadyForExam", "Interviewing"].includes(t.status)).length;
  const theoryPercent = totalTheory > 0 ? Math.round((completedTheory / totalTheory) * 100) : 0;

  const totalStudyHours = logs.reduce((sum, log) => sum + log.studyHours, 0);

  // Calculate study streak
  const calculateStreak = () => {
    if (logs.length === 0) return 0;
    const uniqueDates = Array.from(new Set(logs.map((l) => l.date))).sort();
    let streak = 0;
    let todayStr = getLocalDateString();

    // Simple streak calculation
    let currentCheck = new Date();
    while (true) {
      const checkStr = getLocalDateString(currentCheck);
      if (uniqueDates.includes(checkStr)) {
        streak++;
        currentCheck.setDate(currentCheck.getDate() - 1);
      } else {
        // If they haven't logged today yet, check yesterday to keep the streak alive
        if (checkStr === todayStr && streak === 0) {
          currentCheck.setDate(currentCheck.getDate() - 1);
          continue;
        }
        break;
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();

  // Today's Next Step
  const nextStep = getNextStep(leetcodeTasks, theoryTasks);

  // Data for charts
  // 1. Weekly study hours (last 7 days of logs)
  const getWeeklyHoursData = () => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      const dayName = d.toLocaleDateString("zh-CN", { weekday: "short" });
      const hours = logs.filter((l) => l.date === dateStr).reduce((sum, l) => sum + l.studyHours, 0);
      last7Days.push({ day: dayName, date: dateStr, 小时: hours });
    }
    return last7Days;
  };

  const chartDataWeekly = getWeeklyHoursData();

  // Weekly tasks data
  const getWeeklyTasksData = () => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      const dayName = d.toLocaleDateString("zh-CN", { weekday: "short" });

      const dayLogs = logs.filter((l) => l.date === dateStr);
      const leetcodeCount = dayLogs.filter(l => l.isLeetcode).length;
      const theoryCount = dayLogs.filter(l => !l.isLeetcode).length;

      last7Days.push({ day: dayName, date: dateStr, 代码刷题数: leetcodeCount, 理论学习数: theoryCount });
    }
    return last7Days;
  };

  const chartDataTasks = getWeeklyTasksData();

  // 2. Subject Balance Distribution (Leetcode vs Theory)
  const chartDataBalance = [
    { name: "LeetCode算法", value: completedLeetcode + reviewingLeetcode * 0.5, color: "#6366f1" },
    { name: "大模型与DL理论", value: completedTheory + reviewingTheory * 0.5, color: "#10b981" },
  ];

  // 3. Activity Calendar Data
  const getCalendarData = () => {
    const today = new Date();
    // 默认展示过去 365 天的数据
    const data = [];
    const logsByDate = logs.reduce((acc, log) => {
      acc[log.date] = (acc[log.date] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    for (let i = 365; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = getLocalDateString(d);
      const count = logsByDate[dateStr] || 0;
      let level = 0;
      if (count === 1) level = 1;
      else if (count === 2) level = 2;
      else if (count === 3) level = 3;
      else if (count >= 4) level = 4;
      data.push({ date: dateStr, count, level });
    }
    return data;
  };

  const calendarData = getCalendarData();

  // Fetch AI Coaching Feedback
  const fetchCoachFeedback = async (forceRefresh = false) => {
    // Try to load cached coach feedback to avoid unnecessary API calls
    const weaknessRevision = [...leetcodeTasks, ...theoryTasks].filter((task) => task.isMistake || task.status === "Reviewing").length;
    const cacheKey = `coach_feedback_v2_${completedLeetcode}_${completedTheory}_${logs.length}_${weaknessRevision}`;
    if (!forceRefresh) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed.recommendations) && Array.isArray(parsed.criticalFlaws) && typeof parsed.nextAction === "string") {
            setCoachFeedback(parsed);
            return;
          }
          localStorage.removeItem(cacheKey);
        } catch (e) {
          localStorage.removeItem(cacheKey);
        }
      }
    }

    setLoadingCoach(true);
    setCoachError("");
    try {
      // Limit logs sent to the API to avoid massive bodies, send last 5 logs
      const recentLogs = logs.slice(-5).map(l => ({
        date: l.date,
        title: l.title,
        category: l.category,
        hours: l.studyHours,
        isLeetcode: l.isLeetcode
      }));

      const weakPoints = [
        ...leetcodeTasks.filter(t => t.isMistake || ["Reviewing", "ReadyForExam", "Interviewing"].includes(t.status) || t.masteryScore === 0).map(t => ({ title: t.title, type: "leetcode", weaknessReasons: t.weaknessReasons || [], criticalFlaws: t.latestDiagnosis?.criticalFlaws || [] })),
        ...theoryTasks.filter(t => t.isMistake || ["Reviewing", "ReadyForExam", "Interviewing"].includes(t.status) || t.masteryScore === 0).map(t => ({ title: t.title, type: "theory", weaknessReasons: t.weaknessReasons || [], criticalFlaws: t.latestDiagnosis?.criticalFlaws || [] }))
      ];

      const response = await fetchWithTimeout("/api/analyze-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completedLeetcodeCount: completedLeetcode,
          completedTheoryCount: completedTheory,
          totalLeetcodeCount: totalLeetcode,
          totalTheoryCount: totalTheory,
          logs: recentLogs,
          weakPoints: weakPoints.slice(0, 10), // Limit to top 10 weak points
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "服务请求失败，请稍后重试");
      }

      const data = await response.json();
      setCoachFeedback(data);
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (err: any) {
      setCoachError(err.message || "无法加载教练建议，请检查网络或 DeepSeek API Key");
    } finally {
      setLoadingCoach(false);
    }
  };

  useEffect(() => {
    // Automatically fetch feedback on load if we have data and no coach feedback
    if ((completedLeetcode > 0 || completedTheory > 0 || logs.length > 0) && !coachFeedback) {
      fetchCoachFeedback();
    }
  }, [completedLeetcode, completedTheory, logs]);

  return (
    <motion.div
      className="space-y-8"
      id="dashboard-tab-content"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Top Full-width: AI Job Coach Dashboard Widget */}
      <motion.div variants={fadeInUp} id="ai-coach-panel" className="bg-slate-900 dark:bg-black text-white rounded-[24px] p-6 sm:p-8 relative overflow-hidden shadow-sm border border-slate-800 dark:border-slate-800/50">
        <div className="absolute top-0 right-0 p-8 text-indigo-400/10 pointer-events-none">
          <Sparkles className="w-48 h-48" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-500/20 text-indigo-300 rounded-lg border border-indigo-500/20">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">Grandmaster Diagnosis</span>
            </div>
            <h3 className="text-2xl font-bold tracking-tight">训练诊断与下一步</h3>
            <p className="text-slate-400 text-sm">
              只依据任务状态、结构化面试诊断和学习日志识别硬伤，不给虚假完成感。
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row md:w-auto">
            <button
              onClick={() => fetchCoachFeedback(true)}
              disabled={loadingCoach}
              id="refresh-coach-btn"
              className="px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-100 disabled:bg-slate-800 disabled:text-slate-400 font-medium text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
            {loadingCoach ? (
              <>
                <svg className="animate-spin h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>分析备考数据中...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>刷新训练诊断</span>
              </>
            )}
            </button>
            <button
              onClick={fetchWeeklyReport}
              disabled={loadingReport}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-400 text-white font-medium text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
            {loadingReport ? (
              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <Award className="w-4 h-4" />
            )}
              <span>周训练战报</span>
            </button>
          </div>
        </div>

        {loadingCoach ? (
          <div className="space-y-4 py-6 border-t border-slate-800">
            <div className="h-4 bg-slate-800 rounded w-1/3 animate-pulse"></div>
            <div className="h-4 bg-slate-800 rounded w-full animate-pulse"></div>
            <div className="h-4 bg-slate-800 rounded w-5/6 animate-pulse"></div>
            <div className="h-4 bg-slate-800 rounded w-2/3 animate-pulse"></div>
          </div>
        ) : coachError ? (
          <div className="p-4 bg-red-950/40 border border-red-800/40 rounded-2xl text-red-300 text-sm text-center">
            {coachError}。配置好您的 Secrets API 密钥或添加学习内容后即可一键获取专业评级。
          </div>
        ) : coachFeedback ? (
          <div className="border-t border-slate-800/60 pt-6 mt-2 space-y-6">
            {/* Assessment */}
            <div className="bg-slate-800/40 rounded-2xl p-5 border border-slate-800/50">
              <h4 className="text-sm font-bold text-indigo-300 mb-2">当前阶段诊断评级:</h4>
              <p className="text-slate-200 text-sm leading-relaxed">{coachFeedback.assessment}</p>
            </div>

            {/* Recommendations */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {coachFeedback.recommendations.map((rec, i) => (
                <div key={i} className="bg-slate-800/30 p-4 rounded-xl border border-slate-800/40 flex items-start gap-3">
                  <div className="w-6 h-6 flex items-center justify-center bg-indigo-500/20 text-indigo-300 rounded-full font-mono text-xs font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-medium">{rec}</p>
                </div>
              ))}
            </div>

            {coachFeedback.criticalFlaws.length > 0 && (
              <div className="pt-3 border-t border-slate-800/40">
                <p className="text-[10px] font-bold text-rose-400 uppercase mb-2">当前硬伤</p>
                <div className="flex flex-wrap gap-2">
                  {coachFeedback.criticalFlaws.map((flaw) => <span key={flaw} className="text-xs px-2.5 py-1 bg-rose-950/50 border border-rose-800/50 text-rose-300 rounded-lg">{flaw}</span>)}
                </div>
              </div>
            )}
            <div className="pt-3 border-t border-slate-800/40 flex items-start gap-2">
              <ArrowRight className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div><p className="text-[10px] font-bold text-amber-300 uppercase">唯一下一步</p><p className="text-sm text-slate-200">{coachFeedback.nextAction}</p></div>
            </div>
          </div>
        ) : (
          <div className="border-t border-slate-800/40 pt-8 text-center py-6 text-slate-400 text-sm">
            当前没有足够训练证据。完成一次学习卡、Skeptic Check 和模拟面试后再生成诊断。
          </div>
        )}

        {/* Weekly Report */}
        {weeklyReport && (
          <div className="border-t border-slate-800/40 pt-4 mt-4 space-y-3">
            <h4 className="text-sm font-bold text-amber-300 flex items-center gap-2"><Award className="w-4 h-4" /> 周训练战报 ({weeklyReport.weekStart} ~ {weeklyReport.weekEnd})</h4>
            {weeklyReport.passedLevel3?.length > 0 && <div className="text-xs text-slate-300">✅ 本周掌握: {weeklyReport.passedLevel3.join("、")}</div>}
            {weeklyReport.demotedTasks?.length > 0 && <div className="text-xs text-rose-400">⚠️ 降级: {weeklyReport.demotedTasks.join("、")}</div>}
            {weeklyReport.topFlaws?.length > 0 && (
              <div className="p-3 bg-rose-900/20 border border-rose-800/40 rounded-xl">
                <span className="text-[10px] font-bold text-rose-400">TOP 硬伤</span>
                <ul className="mt-1 space-y-0.5">{weeklyReport.topFlaws.map((f:string,i:number)=><li key={i} className="text-xs text-rose-300">{i+1}. {f}</li>)}</ul>
              </div>
            )}
            {weeklyReport.mustReview?.length > 0 && <div><span className="text-[10px] font-bold text-indigo-400">下周回炉</span><div className="flex flex-wrap gap-1 mt-1">{weeklyReport.mustReview.map((t:string,i:number)=><span key={i} className="text-[10px] bg-indigo-900/40 text-indigo-300 px-2 py-0.5 rounded">{t}</span>)}</div></div>}
            <p className="text-xs text-slate-400 italic">{weeklyReport.overallAssessment}</p>
          </div>
        )}
      </motion.div>

      {/* ── Job Radar ── */}
      <JobRadar leetcodeTasks={leetcodeTasks} theoryTasks={theoryTasks} />

      {/* ── Today's Next Step ── */}
      {nextStep && (
        <motion.div variants={fadeInUp} className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 backdrop-blur-xl p-5 rounded-[24px] border border-indigo-200 dark:border-indigo-800/50 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">今日唯一下一步</p>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{nextStep.task.title}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{nextStep.reason} · {nextStep.isLeetcode ? "算法" : "理论"} · 优先级 {nextStep.task.status}</p>
            </div>
            <button
              onClick={() => onNavigateToTab("checklist")}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors shrink-0"
            >
              去训练
            </button>
          </div>
        </motion.div>
      )}

      {/* Daily Minimal Loop Card */}
      <motion.div variants={fadeInUp} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-5 sm:p-6 rounded-[24px] border border-emerald-100 dark:border-emerald-900/50 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <Sparkles className="w-24 h-24 text-emerald-500" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-500" />
              <span>今日闭环 (Daily Loop)</span>
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              不要贪多，每天稳扎稳打完成这 4 件事，形成备考飞轮。
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto">
            <div
              onClick={() => onNavigateToTab("checklist")}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${dailyLoop?.leetcode > 0 ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800' : 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700 hover:border-indigo-300'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">做 1 题</span>
                {dailyLoop?.leetcode > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">算法训练</div>
            </div>

            <div
              onClick={() => onNavigateToTab("checklist")}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${dailyLoop?.theory > 0 ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800' : 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700 hover:border-indigo-300'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">学 1 点</span>
                {dailyLoop?.theory > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">理论复习</div>
            </div>

            <div
              onClick={() => onNavigateToTab("mock_interview")}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${dailyLoop?.mock > 0 ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800' : 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700 hover:border-indigo-300'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">考 1 次</span>
                {dailyLoop?.mock > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">AI 追问</div>
            </div>

            <div
              onClick={() => onNavigateToTab("latex_studio")}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${dailyLoop?.latex > 0 ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800' : 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700 hover:border-indigo-300'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">写 1 篇</span>
                {dailyLoop?.latex > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">LaTeX 沉淀</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Upper Cards: Stats Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: LeetCode Progress */}
        <motion.div variants={fadeInUp} id="stat-leetcode-card" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1 rounded-full">
              LeetCode
            </span>
          </div>
          <div className="space-y-2">
            <h3 className="text-3xl font-bold text-slate-800 dark:text-slate-100">{completedLeetcode} / {totalLeetcode}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium tracking-tight">已通关经典必刷题</p>
          </div>
          {/* Progress bar */}
          <div className="mt-4 pt-2">
            <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500 mb-1.5 font-mono">
              <span>完成率</span>
              <span>{leetcodePercent}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${leetcodePercent}%` }}
              />
            </div>
          </div>
        </motion.div>

        {/* Card 2: Theory Progress */}
        <motion.div variants={fadeInUp} id="stat-theory-card" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1 rounded-full">
              LLM/DL理论
            </span>
          </div>
          <div className="space-y-2">
            <h3 className="text-3xl font-bold text-slate-800 dark:text-slate-100">{completedTheory} / {totalTheory}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium tracking-tight">理论知识专题掌握</p>
          </div>
          {/* Progress bar */}
          <div className="mt-4 pt-2">
            <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500 mb-1.5 font-mono">
              <span>掌握度</span>
              <span>{theoryPercent}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${theoryPercent}%` }}
              />
            </div>
          </div>
        </motion.div>

        {/* Card 3: Total hours */}
        <motion.div variants={fadeInUp} id="stat-hours-card" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
              <Hourglass className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2.5 py-1 rounded-full">
              学习投入
            </span>
          </div>
          <div className="space-y-2">
            <h3 className="text-3xl font-bold text-slate-800 dark:text-slate-100">{totalStudyHours} H</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium tracking-tight">累计专注复习时长</p>
          </div>
          <div className="mt-4 text-xs text-slate-400 dark:text-slate-500 font-medium pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            <span>继续保持复习节奏！</span>
          </div>
        </motion.div>

        {/* Card 4: Study Streak */}
        <motion.div variants={fadeInUp} id="stat-streak-card" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-xl">
              <Flame className="w-6 h-6 animate-pulse" />
            </div>
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 px-2.5 py-1 rounded-full">
              连续坚持
            </span>
          </div>
          <div className="space-y-2">
            <h3 className="text-3xl font-bold text-slate-800 dark:text-slate-100">{currentStreak} 天</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium tracking-tight">连续自律天数</p>
          </div>
          <div className="mt-4 text-xs text-slate-400 dark:text-slate-500 font-medium pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>自律是收获Offer的基石</span>
          </div>
        </motion.div>
      </div>

      {/* Middle Grid: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Study hours trend (Area Chart) */}
        <motion.div variants={fadeInUp} id="hours-chart-panel" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">近七日专注趋势</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">每日实际记录的学习时长变化</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-700/50 font-mono">
              <span className="w-2 h-2 bg-indigo-500 rounded-full inline-block"></span>
              <span>复习时长 (小时)</span>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartDataWeekly} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", borderRadius: "12px", border: "none" }}
                  labelStyle={{ color: "#94a3b8", fontWeight: "bold" }}
                  itemStyle={{ color: "#fff" }}
                />
                <Area type="monotone" dataKey="小时" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorHours)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Column 2: Subject Distribution (Donut Pie Chart) */}
        <motion.div variants={fadeInUp} id="balance-chart-panel" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">备考科目均衡度</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">算法代码 vs. 大模型理论比例</p>
          </div>

          <div className="h-44 relative flex items-center justify-center my-4">
            {completedLeetcode === 0 && completedTheory === 0 && reviewingLeetcode === 0 && reviewingTheory === 0 ? (
              <div className="text-center text-slate-400 text-xs py-10">
                暂无足够数据，请先前往清单记录进度
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartDataBalance}
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartDataBalance.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
            {/* Center Stat */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">已击破专题</span>
              <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                {completedLeetcode + completedTheory}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs p-2 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full"></span>
                <span className="text-slate-600 dark:text-slate-300 font-medium">LeetCode 算法题</span>
              </div>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">{completedLeetcode} 题</span>
            </div>
            <div className="flex items-center justify-between text-xs p-2 bg-emerald-50/50 dark:bg-emerald-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                <span className="text-slate-600 dark:text-slate-300 font-medium">LLM / 深度学习理论</span>
              </div>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">{completedTheory} 专题</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Task Trend Line Chart */}
      <motion.div variants={fadeInUp} id="tasks-chart-panel" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">过去 7 天学习进度走势</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">每日代码刷题数与理论学习进度对比</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-700/50 font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-indigo-500 rounded-full inline-block"></span>
              <span>代码刷题</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-emerald-500 rounded-full inline-block"></span>
              <span>理论学习</span>
            </div>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartDataTasks} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" opacity={0.3} className="dark:stroke-slate-700" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#1e293b", borderRadius: "12px", border: "none" }}
                labelStyle={{ color: "#94a3b8", fontWeight: "bold" }}
                itemStyle={{ color: "#fff" }}
              />
              <Line type="monotone" name="代码刷题" dataKey="代码刷题数" stroke="#6366f1" strokeWidth={3} dot={{ fill: "#6366f1", r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
              <Line type="monotone" name="理论学习" dataKey="理论学习数" stroke="#10b981" strokeWidth={3} dot={{ fill: "#10b981", r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Bottom Activity Calendar */}
      <motion.div variants={fadeInUp} id="activity-heatmap-panel" className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">学习贡献热力图</h3>
          <p className="text-xs text-slate-400 dark:text-slate-500">持续打卡，点亮你的备考之旅</p>
        </div>
        <div className="flex justify-center overflow-x-auto pb-4">
          <ActivityCalendar
            data={calendarData as any}
            theme={{
              light: ['#f1f5f9', '#c7d2fe', '#818cf8', '#4f46e5', '#312e81'],
              dark: ['#1e293b', '#3730a3', '#4338ca', '#4f46e5', '#818cf8']
            }}
            labels={{
              legend: {
                less: '少',
                more: '多'
              },
              months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
              weekdays: ['日', '一', '二', '三', '四', '五', '六']
            }}
            showWeekdayLabels
          />
        </div>
      </motion.div>

    </motion.div>
  );
}
