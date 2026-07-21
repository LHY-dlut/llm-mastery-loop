import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, User, Bot, AlertTriangle, Play, Loader2, Sparkles, BarChart3, Mic, MicOff, Code, PenTool, Layers } from "lucide-react";
import { motion } from "motion/react";

interface Message {
  role: "user" | "model";
  content: string;
}

// Ensure TypeScript knows about window.SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

import { InterviewDiagnosis, LeetcodeTask, TheoryTask } from "../types";
import { findBestMatchingTask } from "../taskMatching";
import { fetchWithTimeout } from "../utils/api";

export default function MockInterview({
  hasApiKey,
  leetcodeTasks = [],
  theoryTasks = [],
  initialTopic,
  onClearInitialTopic,
  onInterviewStart,
  onMockInterviewComplete,
}: {
  hasApiKey: boolean;
  leetcodeTasks?: LeetcodeTask[];
  theoryTasks?: TheoryTask[];
  initialTopic?: string | null;
  onClearInitialTopic?: () => void;
  onInterviewStart?: (topic: string, taskId?: string) => void;
  onMockInterviewComplete?: (topic: string, diagnosis: InterviewDiagnosis, taskId?: string) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [topic, setTopic] = useState("");
  const [interviewMode, setInterviewMode] = useState<"level1" | "level2" | "level3" | "full" | "project">("level1");

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
      // Let state update before starting
      setTimeout(() => {
        handleStart(initialTopic);
      }, 100);
      if (onClearInitialTopic) {
        onClearInitialTopic();
      }
    }
  }, [initialTopic]);
  const [inputValue, setInputValue] = useState("");
  const [isInterviewStarted, setIsInterviewStarted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<InterviewDiagnosis | null>(null);

  // Expression Optimization States
  const [optimizedTexts, setOptimizedTexts] = useState<Record<number, string>>({});
  const [optimizingIndex, setOptimizingIndex] = useState<number | null>(null);

  // Speech Recognition States
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const hotspotCandidates = theoryTasks
    .filter((task) => task.status !== "Mastered" && (task.interviewWeight || 0) >= 4)
    .slice()
    .sort((a, b) => (b.interviewWeight || 0) - (a.interviewWeight || 0) || Number(!!b.isMistake) - Number(!!a.isMistake))
    .slice(0, 3);

  const resolveTask = (candidateTopic: string) => {
    return findBestMatchingTask([...leetcodeTasks, ...theoryTasks], candidateTopic);
  };

  const taskRequestContext = (candidateTopic: string) => {
    const task = resolveTask(candidateTopic);
    if (!task) return { passCriteria: undefined, taskContext: undefined };
    return {
      passCriteria: task.passCriteria,
      taskContext: {
        taskId: task.id,
        title: task.title,
        category: task.category,
        tags: task.tags || [],
        track: "track" in task ? task.track : undefined,
        competencyId: "competencyId" in task ? task.competencyId : undefined,
        interviewWeight: task.interviewWeight || 3,
        hotspotTags: "hotspotTags" in task ? task.hotspotTags || [] : [],
        subtopics: "subtopics" in task ? task.subtopics || [] : [],
        derivationTargets: "derivationTargets" in task ? task.derivationTargets || [] : [],
        comparisonTargets: "comparisonTargets" in task ? task.comparisonTargets || [] : [],
        taskInterviewHooks: "interviewHooks" in task ? task.interviewHooks || [] : [],
        sourceRefs: task.sourceRefs || [],
        sourceBindings: task.sourceBindings || [],
      },
    };
  };

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, evaluation]);

  useEffect(() => {
    // Initialize speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'zh-CN';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setInputValue((prev) => prev + finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error !== 'no-speech') {
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error("Failed to start speech recognition", e);
      }
    }
  }, [isListening]);


  const handleStart = async (overrideTopic?: string | React.MouseEvent) => {
    const finalTopic = typeof overrideTopic === "string" ? overrideTopic : topic;
    if (!finalTopic.trim()) return;
    setIsInterviewStarted(true);
    onInterviewStart?.(finalTopic, resolveTask(finalTopic)?.id);
    setEvaluation(null);
    const initialMessages: Message[] = [{ role: "user", content: `你好，面试官。我已经准备好开始关于 ${finalTopic} 的模拟面试了。请自我介绍并提出第一个问题。` }];
    setMessages(initialMessages);

    setIsLoading(true);
    try {
      const response = await fetchWithTimeout("/api/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: initialMessages, topic: finalTopic, mode: interviewMode, ...taskRequestContext(finalTopic) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setMessages([...initialMessages, { role: "model", content: data.reply }]);
    } catch (error: any) {
      alert("Failed to start interview: " + error.message);
      setIsInterviewStarted(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading || evaluation) return;

    const userMessage = inputValue.trim();
    setInputValue("");

    const newMessages: Message[] = [...messages, { role: "user", content: userMessage }];
    setMessages(newMessages);

    setIsLoading(true);
    try {
      const response = await fetchWithTimeout("/api/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, topic, mode: interviewMode, ...taskRequestContext(topic) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setMessages([...newMessages, { role: "model", content: data.reply }]);
    } catch (error: any) {
      alert("Error sending message: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEvaluate = async () => {
    if (messages.length < 2) return;

    setIsLoading(true);
    try {
      const response = await fetchWithTimeout("/api/evaluate-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, topic, mode: interviewMode, ...taskRequestContext(topic) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setEvaluation(data);
      onMockInterviewComplete?.(topic, data as InterviewDiagnosis, resolveTask(topic)?.id);
    } catch (error: any) {
      alert("Failed to evaluate interview: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptimize = async (index: number, rawInput: string) => {
    try {
      setOptimizingIndex(index);
      // provide some context if available
      const context = messages.slice(0, index).map(m => `${m.role === 'user' ? 'Candidate' : 'Interviewer'}: ${m.content}`).join('\\n');

      const response = await fetchWithTimeout("/api/optimize-expression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawInput, topic, context }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setOptimizedTexts(prev => ({ ...prev, [index]: data.optimizedText }));
    } catch (error: any) {
      alert("Failed to optimize expression: " + error.message);
    } finally {
      setOptimizingIndex(null);
    }
  };

  const handleRestart = () => {
    setIsInterviewStarted(false);
    setMessages([]);
    setTopic("");
    setInputValue("");
    setEvaluation(null);
  };

  if (!hasApiKey) {
    return (
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 rounded-[24px] border border-amber-200 dark:border-amber-900 shadow-sm text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">未配置 DeepSeek API Key</h2>
        <p className="text-slate-500 dark:text-slate-400">
          模拟面试功能使用 DeepSeek 模型。请在本地 <code>.env</code> 文件中配置 <strong>DEEPSEEK_API_KEY</strong>。
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-200px)]">
      {/* Header */}
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">AI 模拟面试 (Thinking Mode)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Powered by DeepSeek</p>
          </div>
        </div>
        {isInterviewStarted && (
          <div className="flex gap-2">
            {!evaluation && (
              <button
                onClick={handleEvaluate}
                disabled={isLoading || messages.length < 2}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BarChart3 className="w-4 h-4" />}
                结束并出具报告
              </button>
            )}
            <button
              onClick={handleRestart}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg font-semibold text-xs transition-colors"
            >
              重新开始
            </button>
          </div>
        )}
      </div>

      {/* Content Area */}
      {!isInterviewStarted ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="max-w-md w-full space-y-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">准备好开始了吗？</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              输入你想面试的岗位或技术主题（例如：Transformer 架构原理、大模型微调 SFT、或是 LeetCode 动态规划），AI 面试官将对你进行一对一技术考察。
            </p>
            {/* Interview Mode Selector */}
            <div className="grid grid-cols-5 gap-1.5">
              {([
                { key: "level1", label: "L1概念", icon: <PenTool className="w-3 h-3" />, desc: "概念解释" },
                { key: "level2", label: "L2推导", icon: <Code className="w-3 h-3" />, desc: "公式对比" },
                { key: "level3", label: "L3工程", icon: <Layers className="w-3 h-3" />, desc: "工程边界" },
                { key: "project", label: "项目答辩", icon: <BarChart3 className="w-3 h-3" />, desc: "架构指标" },
                { key: "full", label: "完整面试", icon: <Sparkles className="w-3 h-3" />, desc: "逐级深入" },
              ] as const).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setInterviewMode(m.key)}
                  className={`p-2 rounded-xl text-center transition-all border ${
                    interviewMode === m.key
                      ? "bg-indigo-50 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-600 text-indigo-700 dark:text-indigo-300"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 mb-0.5">{m.icon}<span className="text-[10px] font-bold">{m.label}</span></div>
                  <div className="text-[8px] text-slate-400">{m.desc}</div>
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <input
                type="text"
                placeholder="例如：Transformer 注意力机制..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
              />
              <button
                onClick={handleStart}
                disabled={!topic.trim() || isLoading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                <span>开始面试</span>
              </button>

              {hotspotCandidates.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-left">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">近期高频训练</p>
                  <div className="flex flex-wrap gap-2">
                    {hotspotCandidates.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setTopic(task.title)}
                        className="max-w-full rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-left text-[10px] font-semibold text-rose-700 transition-colors hover:border-rose-300 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                        title={`${task.hotspotTags?.join(" / ") || "近期面试热点"} · 训练权重 ${task.interviewWeight || 3}`}
                      >
                        W{task.interviewWeight || 3} · {task.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Start from Mistake Book */}
              {(() => {
                const mistakes = [
                  ...(leetcodeTasks || []).filter((t) => t.isMistake).map((t) => `[算法] ${t.title}`),
                  ...(theoryTasks || []).filter((t) => t.isMistake).map((t) => `[理论] ${t.title}`)
                ];
                if (mistakes.length > 0) {
                  return (
                    <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">或者，从你的错题本/重点中抽查：</p>
                      <button
                        onClick={() => {
                          const mistakesTopic = `错题本综合抽查：\n${mistakes.join("\n")}`;
                          setTopic(mistakesTopic);
                          handleStart(mistakesTopic);
                        }}
                        disabled={isLoading}
                        className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors text-sm"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>自动抽考 {mistakes.length} 个重点</span>
                      </button>
                    </div>
                  );
                }
                return null;
              })()}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 ${msg.role === "user" ? "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300" : "bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400"}`}>
                  {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={`max-w-[75%] flex flex-col gap-2 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                  <div className={`p-4 rounded-[16px] whitespace-pre-wrap text-sm leading-relaxed ${msg.role === "user" ? "bg-indigo-600 text-white rounded-tr-sm" : "bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-sm"}`}>
                    {msg.content}
                  </div>

                  {/* Optimize Expression Feature for User Messages */}
                  {msg.role === "user" && (
                    <div className="flex flex-col items-end gap-2 w-full mt-1">
                      {!optimizedTexts[idx] && (
                        <button
                          onClick={() => handleOptimize(idx, msg.content)}
                          disabled={optimizingIndex === idx || isLoading}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          {optimizingIndex === idx ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                          )}
                          <span>AI 优化表达</span>
                        </button>
                      )}

                      {/* Render Optimized Text if available */}
                      {optimizedTexts[idx] && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="w-full max-w-[90%] bg-indigo-50/80 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/50 rounded-xl p-4 text-left"
                        >
                          <div className="flex items-center gap-1.5 mb-2 text-indigo-700 dark:text-indigo-400 font-semibold text-xs uppercase tracking-wider">
                            <Sparkles className="w-3.5 h-3.5" />
                            高分表达示范
                          </div>
                          <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                            {optimizedTexts[idx]}
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            {isLoading && (
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-[16px] bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-500 rounded-tl-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-xs font-medium">DeepSeek 思考中...</span>
                </div>
              </div>
            )}
            {evaluation && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`mt-8 p-6 border rounded-[20px] ${evaluation.result === "pass" ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800" : "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800"}`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm ${evaluation.result === "pass" ? "bg-emerald-500" : "bg-rose-500"}`}>
                    L{evaluation.levelReached}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">结构化诊断报告</h3>
                    <p className={`text-sm font-medium ${evaluation.result === "pass" ? "text-emerald-600" : "text-rose-600"}`}>
                      {evaluation.result === "pass" ? "本轮通过" : evaluation.result === "partial" ? "部分通过" : "未通过"}
                      {evaluation.failedAt ? ` · 失败于 ${evaluation.failedAt}` : ""}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {([
                      ["公式推导", evaluation.scores.mathDerivation],
                      ["理论解释", evaluation.scores.theoryExplanation],
                      ["工程判断", evaluation.scores.engineeringJudgment],
                      ["面试表达", evaluation.scores.articulation],
                    ] as const).map(([label, score]) => (
                      <div key={label} className="p-2.5 bg-white/70 dark:bg-slate-900/50 rounded-xl border border-slate-200/70 dark:border-slate-700">
                        <p className="text-[10px] text-slate-400">{label}</p>
                        <p className={`text-lg font-bold ${score >= 80 ? "text-emerald-600" : "text-rose-600"}`}>{score}</p>
                      </div>
                    ))}
                  </div>

                  <div className={`p-3 rounded-xl border text-xs font-medium ${evaluation.referenceTrustSatisfied ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300" : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"}`}>
                    {evaluation.referenceTrustSatisfied
                      ? "判卷依据包含已核验的官方参考，可进入 MasteryEvidence 认证。"
                      : "缺少已核验的官方参考：本轮诊断可用于回炉，但不能授予 Mastered。"}
                  </div>

                  {evaluation.criticalFlaws.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-rose-700 dark:text-rose-300 mb-2">严重硬伤</h4>
                      {evaluation.criticalFlaws.map((flaw) => <p key={flaw} className="text-sm text-rose-700 dark:text-rose-300">• {flaw}</p>)}
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">Pass Criteria 判定</h4>
                    <div className="space-y-1.5">
                      {evaluation.passCriteriaResults.map((item) => (
                        <div key={item.criterion} className="flex items-start gap-2 text-xs">
                          <span className={item.passed ? "text-emerald-600" : "text-rose-600"}>{item.passed ? "通过" : "未过"}</span>
                          <span className="text-slate-700 dark:text-slate-300">{item.criterion}</span>
                          <span className="text-slate-400">{item.evidence}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {evaluation.weaknessReasons.map((reason) => (
                      <span key={reason} className="px-2 py-1 bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 rounded-lg text-[10px] font-bold">
                        {reason}
                      </span>
                    ))}
                    <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-[10px] font-bold">
                      下一步：{evaluation.nextReviewAction}
                    </span>
                  </div>

                  {evaluation.evaluationCitations && evaluation.evaluationCitations.length > 0 && (
                    <details className="text-xs text-slate-500 dark:text-slate-400">
                      <summary className="cursor-pointer font-bold">判卷资料 {evaluation.evaluationCitations.length} 条</summary>
                      <div className="mt-2 space-y-1">
                        {evaluation.evaluationCitations.map((citation) => (
                          <p key={citation.chunkId}>{citation.verified ? "已核验" : "待核验"} · T{citation.trustLevel} · {citation.title}</p>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </motion.div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          {!evaluation && (
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleListening}
                    disabled={isLoading}
                    className={`px-4 rounded-xl flex items-center justify-center transition-colors disabled:opacity-50 ${isListening ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}`}
                    title={isListening ? "停止录音" : "开始语音输入"}
                  >
                    {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                  </button>
                )}
                <input
                  type="text"
                  placeholder={isListening ? "正在聆听..." : "输入你的回答..."}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isLoading}
                  className="px-6 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-semibold flex items-center justify-center transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
