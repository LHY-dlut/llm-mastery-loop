import React, { useState, useEffect } from "react";
import { Calendar, ChevronDown, ChevronUp, Clock, Compass, Cpu, HelpCircle, LayoutGrid, Plus, Save, Sparkles, UserCheck } from "lucide-react";
import { StudyPlan, AppSettings } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { getLocalDateString } from "../utils/date";
import { fetchWithTimeout } from "../utils/api";

interface PlanGeneratorProps {
  currentPlan: StudyPlan | null;
  onSavePlan: (plan: StudyPlan) => void;
  settings?: AppSettings;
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

export default function PlanGenerator({ currentPlan, onSavePlan, settings }: PlanGeneratorProps) {
  const [durationDays, setDurationDays] = useState(30);
  const [dailyHours, setDailyHours] = useState(settings?.defaultStudyHours || 4);
  const [currentLeetcodeLevel, setCurrentLeetcodeLevel] = useState("Intermediate");
  const [currentMlLevel, setCurrentMlLevel] = useState("Beginner");
  const [focusAreas, setFocusAreas] = useState(settings?.targetRole || "");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [expandedWeeks, setExpandedWeeks] = useState<number[]>([1]);
  const containsChinese = (value: string) => /[\u3400-\u9fff]/.test(value);
  const legacyEnglishPlan = !!currentPlan && currentPlan.language !== "zh-CN" && (
    !containsChinese(currentPlan.overallStrategy) ||
    currentPlan.weeks.filter((week) => !containsChinese(week.title)).length > currentPlan.weeks.length / 2
  );

  useEffect(() => {
    if (settings) {
      if (!focusAreas) setFocusAreas(settings.targetRole);
    }
  }, [settings]);

  useEffect(() => {
    if (!currentPlan) return;
    setDurationDays(currentPlan.durationDays);
    setDailyHours(currentPlan.dailyHours);
  }, [currentPlan?.createdDate]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError("");

    try {
      const response = await fetchWithTimeout("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationDays,
          dailyHours,
          currentLeetcodeLevel,
          currentMlLevel,
          focusAreas,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "模型生成失败，请确认 DeepSeek API Key 是否已正确配置");
      }

      const data = await response.json();
      if (!data.weeks || data.weeks.length === 0) {
        throw new Error("返回的数据格式不正确，请稍后再试");
      }

      const newPlan: StudyPlan = {
        weeks: data.weeks,
        overallStrategy: data.overallStrategy,
        durationDays,
        dailyHours,
        createdDate: getLocalDateString(),
        language: "zh-CN",
      };

      onSavePlan(newPlan);
      // Auto-expand first week
      setExpandedWeeks([1]);
    } catch (err: any) {
      setError(err.message || "请求服务器出错，请稍后再试");
    } finally {
      setGenerating(false);
    }
  };

  const toggleWeek = (weekNum: number) => {
    if (expandedWeeks.includes(weekNum)) {
      setExpandedWeeks(expandedWeeks.filter((w) => w !== weekNum));
    } else {
      setExpandedWeeks([...expandedWeeks, weekNum]);
    }
  };

  return (
    <motion.div
      className="grid grid-cols-1 lg:grid-cols-3 gap-8"
      id="plan-panel"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Configuration Column */}
      <motion.div variants={fadeInUp} className="lg:col-span-1 space-y-6">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Compass className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 tracking-tight">定制备考配置器</h3>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-6 leading-relaxed">
            输入您的备考周期、每天投入小时数与当前基础，DeepSeek 将结合大模型工程岗位要求，为您科学平衡算法题与数学理论。
          </p>

          <form onSubmit={handleGenerate} className="space-y-4">
            {/* Study Duration */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-1.5 uppercase tracking-wider">
                备考周期 (天)
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  id="duration-select"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value={15}>15 天 (极限冲刺计划)</option>
                  <option value={30}>30 天 (高效强化计划)</option>
                  <option value={60}>60 天 (系统化进阶计划)</option>
                  <option value={90}>90 天 (黄金储备通关)</option>
                </select>
              </div>
            </div>

            {/* Daily commitment */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-1.5 uppercase tracking-wider">
                每日可复习时间 (小时)
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={dailyHours}
                  onChange={(e) => setDailyHours(Number(e.target.value))}
                  id="hours-select"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value={2}>每日 2 小时 (半工半读)</option>
                  <option value={4}>每日 4 小时 (标准高效)</option>
                  <option value={6}>每日 6 小时 (极限负荷)</option>
                  <option value={8}>每日 8 小时 (全天候闭关)</option>
                </select>
              </div>
            </div>

            {/* Leetcode current level */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-1.5 uppercase tracking-wider">
                LeetCode 算法基础
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={currentLeetcodeLevel}
                  onChange={(e) => setCurrentLeetcodeLevel(e.target.value)}
                  id="leetcode-level-select"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Beginner">零基础 (10题以下，代码能力差)</option>
                  <option value="Intermediate">有基础 (刷过50-100题，熟悉基本算法)</option>
                  <option value="Advanced">有经验 (100题以上，能独立写出基本DP)</option>
                </select>
              </div>
            </div>

            {/* DL theory current level */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-1.5 uppercase tracking-wider">
                大模型与深度学习储备
              </label>
              <div className="relative">
                <Cpu className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={currentMlLevel}
                  onChange={(e) => setCurrentMlLevel(e.target.value)}
                  id="theory-level-select"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Beginner">初学者 (懂Python，不懂Transformer推导)</option>
                  <option value="Intermediate">进阶中 (手写过BP/自注意力，欠缺量化对齐工程)</option>
                  <option value="Advanced">资深 (精通Attention推导，熟悉FlashAttn、DPO等)</option>
                </select>
              </div>
            </div>

            {/* Specific focus areas */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-1.5 uppercase tracking-wider">
                重点强化领域 (可选)
              </label>
              <textarea
                placeholder="例如：主攻 Transformer 数学、对齐技术如 DPO 细节，或 LeetCode 中的动态规划、单调栈"
                value={focusAreas}
                onChange={(e) => setFocusAreas(e.target.value)}
                id="focus-areas-textarea"
                rows={3}
                className="w-full p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            {/* Action button */}
            <button
              type="submit"
              disabled={generating}
              id="generate-plan-btn"
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              {generating ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>定制大模型复习方案中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-indigo-200" />
                  <span>生成个性化备考路线图</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs text-center leading-relaxed font-semibold">
              {error}
            </div>
          )}
          {legacyEnglishPlan && (
            <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-700 dark:text-amber-300 text-xs leading-relaxed font-semibold">
              当前路线由旧版英文 Prompt 生成。原周期和每日时长已带入配置器，点击“生成个性化备考路线图”即可替换为中文版。
            </div>
          )}
        </div>
      </motion.div>

      {/* Plan Render Column */}
      <motion.div variants={fadeInUp} className="lg:col-span-2">
        {currentPlan ? (
          <div className="space-y-6">
            {/* Strategy Header */}
            <div className="bg-slate-900 dark:bg-black text-white p-6 rounded-[24px] relative overflow-hidden border border-slate-800 dark:border-slate-800/50 shadow-sm">
              <div className="absolute top-0 right-0 p-6 opacity-5">
                <Sparkles className="w-32 h-32" />
              </div>
              <div className="relative z-10 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold tracking-wider uppercase bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20">
                    大模型岗位战略编排
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    创建日期：{currentPlan.createdDate}
                  </span>
                </div>
                <h3 className="text-lg font-bold">自适应复习总方针</h3>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  {currentPlan.overallStrategy}
                </p>
                <div className="flex gap-4 pt-2.5 text-xs text-slate-400 font-semibold font-mono border-t border-slate-800/80 mt-1">
                  <div>
                    周期：<span className="text-white">{currentPlan.durationDays} 天</span>
                  </div>
                  <div>
                    强度：<span className="text-white">每日 {currentPlan.dailyHours} 小时</span>
                  </div>
                  <div>
                    节奏：<span className="text-white">共 {currentPlan.weeks.length} 周次</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Weeks Accordion */}
            <div className="space-y-4" id="weeks-accordion">
              {currentPlan.weeks.map((wk) => {
                const isExpanded = expandedWeeks.includes(wk.week);
                return (
                  <div
                    key={wk.week}
                    id={`week-panel-${wk.week}`}
                    className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-100 dark:border-slate-800 rounded-[24px] overflow-hidden shadow-sm hover:border-slate-200 dark:hover:border-slate-700 transition-colors"
                  >
                    {/* Header */}
                    <button
                      onClick={() => toggleWeek(wk.week)}
                      className="w-full px-5 py-4 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 font-mono font-bold text-sm flex items-center justify-center border border-indigo-100 dark:border-indigo-800 shrink-0">
                          W{wk.week}
                        </span>
                        <div className="text-left">
                          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">{wk.title}</h4>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold">
                            本周规划：{wk.leetcodeTasks.length} 个算法专题 · {wk.theoryTasks.length} 个理论专题
                          </p>
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      )}
                    </button>

                    {/* Content */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="p-5 border-t border-slate-100 dark:border-slate-800 space-y-4"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* LeetCode List */}
                            <div className="space-y-2.5">
                              <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                                <span>算法攻坚清单</span>
                              </h5>
                              <div className="space-y-1.5">
                                {wk.leetcodeTasks.map((t, idx) => (
                                  <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50 text-xs text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
                                    {t}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Theory List */}
                            <div className="space-y-2.5">
                              <h5 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                                <span>理论内功修炼</span>
                              </h5>
                              <div className="space-y-1.5">
                                {wk.theoryTasks.map((t, idx) => (
                                  <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50 text-xs text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
                                    {t}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Tips panel */}
                          {wk.tips && (
                            <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100/50 dark:border-indigo-800/50 text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed flex items-start gap-2 font-medium">
                              <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />
                              <span>{wk.tips}</span>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-slate-50/80 dark:bg-slate-900/30 backdrop-blur border border-dashed border-slate-200 dark:border-slate-800 rounded-[24px] p-12 text-center h-full flex flex-col items-center justify-center min-h-[400px]">
            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-[14px] flex items-center justify-center mb-4 border border-indigo-100 dark:border-indigo-800">
              <Compass className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">生成您的备考路线图</h4>
            <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm leading-relaxed mb-6">
              还没有制定计划！请在左侧配置您的复习偏好并点击生成。AI 将实时规划一条科学的复习链路。
            </p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
