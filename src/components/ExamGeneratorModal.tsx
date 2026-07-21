import React, { useMemo, useState } from "react";
import { Download, FileArchive, FileText, Loader2, RefreshCw, ShieldCheck, X } from "lucide-react";
import { CompiledExamPackage, ExamBlueprint, ExamLevel, ExamScopeKind, GeneratedExam, TheoryTask } from "../types";

interface ExamGeneratorModalProps {
  tasks: TheoryTask[];
  initialScopeKind?: ExamScopeKind;
  initialScopeId?: string;
  onClose: () => void;
}

type GenerationResult = {
  exam: GeneratedExam;
  status: CompiledExamPackage;
  cached?: boolean;
};

const levelLabels: Record<ExamLevel, string> = {
  foundation: "基础巩固卷",
  standard: "标准专题卷",
  grandmaster: "宗师挑战卷",
};

const trackLabels: Record<string, string> = {
  ml_foundations: "机器学习基础",
  llm_fundamentals: "大模型与深度学习基础",
  llama_family: "LLaMA 架构",
  deepseek_family: "DeepSeek 与 MoE",
  pretraining_cpt: "预训练与持续训练",
  sft_merging: "SFT、PEFT 与模型合并",
  rl_foundations: "强化学习基础",
  post_training_rl: "后训练与 RLHF",
  agent_engineering: "Agent 与 RAG 工程",
  project_drill: "项目实战",
};

const defaultsForScope = (scopeKind: ExamScopeKind) => scopeKind === "track"
  ? { durationMinutes: 150, totalScore: 150, questionCount: 24 }
  : { durationMinutes: 90, totalScore: 100, questionCount: 18 };

const ratiosForLevel = (level: ExamLevel) => level === "foundation"
  ? { basic: 60, intermediate: 35, advanced: 5 }
  : level === "grandmaster"
  ? { basic: 10, intermediate: 40, advanced: 50 }
  : { basic: 30, intermediate: 50, advanced: 20 };

const historyKey = "vibe_exam_history_v1";

export default function ExamGeneratorModal({ tasks, initialScopeKind = "module", initialScopeId, onClose }: ExamGeneratorModalProps) {
  const modules = useMemo(() => [...new Set(tasks.map((task) => task.category))].sort((a, b) => a.localeCompare(b, "zh-CN")), [tasks]);
  const tracks = useMemo(() => [...new Set(tasks.map((task) => task.track).filter((value): value is string => Boolean(value)))], [tasks]);
  const initialKind = initialScopeKind === "track" && tracks.length ? "track" : "module";
  const [scopeKind, setScopeKind] = useState<ExamScopeKind>(initialKind);
  const [scopeId, setScopeId] = useState(initialScopeId || (initialKind === "track" ? tracks[0] : modules[0]) || "");
  const [level, setLevel] = useState<ExamLevel>("standard");
  const initialDefaults = defaultsForScope(initialKind);
  const [durationMinutes, setDurationMinutes] = useState(initialDefaults.durationMinutes);
  const [totalScore, setTotalScore] = useState(initialDefaults.totalScore);
  const [questionCount, setQuestionCount] = useState(initialDefaults.questionCount);
  const [typeRatios, setTypeRatios] = useState({ objective: 30, calculation: 25, reasoning: 30, engineering: 15 });
  const [includeWeaknesses, setIncludeWeaknesses] = useState(true);
  const [detailedSolutions, setDetailedSolutions] = useState(true);
  const [questionSeed, setQuestionSeed] = useState(() => new Date().toISOString().slice(0, 10).replaceAll("-", ""));
  const [stage, setStage] = useState<"idle" | "generating" | "compiling">("idle");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState("");
  const [showSolutionPreview, setShowSolutionPreview] = useState(false);

  const scopeOptions = scopeKind === "track" ? tracks : modules;
  const selectedTasks = useMemo(() => tasks.filter((task) => scopeKind === "track" ? task.track === scopeId : task.category === scopeId), [tasks, scopeKind, scopeId]);
  const weaknessLabels = [...new Set(selectedTasks.flatMap((task) => task.weaknessReasons || []))];
  const ratioSum = Object.values(typeRatios).reduce((sum, value) => sum + value, 0);
  const scopeLabel = scopeKind === "track" ? (trackLabels[scopeId] || scopeId) : scopeId;

  const changeScopeKind = (next: ExamScopeKind) => {
    const options = next === "track" ? tracks : modules;
    const defaults = defaultsForScope(next);
    setScopeKind(next);
    setScopeId(options[0] || "");
    setDurationMinutes(defaults.durationMinutes);
    setTotalScore(defaults.totalScore);
    setQuestionCount(defaults.questionCount);
    setResult(null);
  };

  const updateRatio = (key: keyof typeof typeRatios, value: number) => setTypeRatios((current) => ({ ...current, [key]: Math.max(0, Math.min(100, value)) }));

  const generate = async () => {
    if (!selectedTasks.length || ratioSum !== 100) return;
    setError("");
    setResult(null);
    setStage("generating");
    try {
      const blueprint: ExamBlueprint = {
        scopeKind,
        scopeId,
        examLevel: level,
        title: `${scopeLabel} - ${levelLabels[level]}`,
        durationMinutes,
        totalScore,
        questionCount,
        typeRatios,
        difficultyRatios: ratiosForLevel(level),
        includeWeaknesses,
        detailedSolutions,
        questionSeed,
      };
      const response = await fetch("/api/exams/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprint,
          weaknesses: weaknessLabels,
          tasks: selectedTasks.map((task) => ({
            id: task.id,
            title: task.title,
            category: task.category,
            status: task.status,
            track: task.track,
            competencyId: task.competencyId,
            tags: task.tags,
            subtopics: task.subtopics,
            derivationTargets: task.derivationTargets,
            comparisonTargets: task.comparisonTargets,
            codeDrills: task.codeDrills,
            weaknessReasons: task.weaknessReasons,
            passCriteria: task.passCriteria,
            sourceRefs: task.sourceRefs,
            sourceBindings: task.sourceBindings,
          })),
        }),
      });
      const generated = await response.json();
      if (!response.ok) throw new Error(generated.error || generated.validation?.errors?.join("；") || "试卷生成失败");
      let compiled = generated.status as CompiledExamPackage;
      if (compiled.status !== "compiled") {
        setStage("compiling");
        const compileResponse = await fetch(`/api/exams/${generated.exam.id}/compile`, { method: "POST" });
        compiled = await compileResponse.json();
        if (!compileResponse.ok) throw new Error((compiled as CompiledExamPackage & { error?: string }).error || "LaTeX 编译失败");
      }
      const nextResult = { exam: generated.exam as GeneratedExam, status: compiled as CompiledExamPackage, cached: generated.cached };
      setResult(nextResult);
      const previous = (() => { try { return JSON.parse(localStorage.getItem(historyKey) || "[]"); } catch { return []; } })();
      localStorage.setItem(historyKey, JSON.stringify([{ id: nextResult.exam.id, title: nextResult.exam.title, seed: nextResult.exam.questionSeed, generatedAt: nextResult.exam.generatedAt }, ...previous.filter((item: any) => item.id !== nextResult.exam.id)].slice(0, 100)));
    } catch (caught: any) {
      setError(caught.message || "生成失败");
    } finally {
      setStage("idle");
    }
  };

  const reseed = () => {
    setQuestionSeed(String(Date.now()));
    setResult(null);
    setShowSolutionPreview(false);
  };

  const examPreviews = result?.status.previewUrls.filter((url) => url.includes("/exam/")) || [];
  const solutionPreviews = result?.status.previewUrls.filter((url) => url.includes("/solutions/")) || [];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-lg bg-white shadow-2xl dark:bg-slate-900">
        <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-[10px] font-bold uppercase text-indigo-600">Exam Package Generator</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">生成模块化 LaTeX 试卷</h2>
            <p className="mt-1 text-xs text-slate-500">试卷与答案分离，AI 只生成结构化题目，固定模板负责排版。</p>
          </div>
          <button onClick={onClose} className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="关闭"><X className="h-5 w-5" /></button>
        </header>

        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_1.2fr]">
          <section className="space-y-5">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">出卷粒度</label>
              <div className="mt-2 grid grid-cols-2 rounded-md bg-slate-100 p-1 dark:bg-slate-800">
                {(["module", "track"] as ExamScopeKind[]).map((kind) => <button key={kind} onClick={() => changeScopeKind(kind)} className={`rounded px-3 py-2 text-xs font-bold ${scopeKind === kind ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-700" : "text-slate-500"}`}>{kind === "module" ? "模块专题卷" : "Track 综合卷"}</button>)}
              </div>
            </div>

            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">选择{scopeKind === "track" ? " Track" : "模块"}
              <select value={scopeId} onChange={(event) => { setScopeId(event.target.value); setResult(null); }} className="mt-2 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                {scopeOptions.map((option) => <option key={option} value={option}>{scopeKind === "track" ? (trackLabels[option] || option) : option}</option>)}
              </select>
            </label>
            <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800">覆盖 {selectedTasks.length} 个训练任务{weaknessLabels.length ? `，检测到 ${weaknessLabels.length} 类个人薄弱点` : ""}</p>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">试卷级别</label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(Object.keys(levelLabels) as ExamLevel[]).map((item) => <button key={item} onClick={() => { setLevel(item); setResult(null); }} className={`rounded-md border px-2 py-2 text-xs font-bold ${level === item ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30" : "border-slate-200 text-slate-500 dark:border-slate-700"}`}>{levelLabels[item]}</button>)}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <NumberField label="时间（分钟）" value={durationMinutes} min={30} max={180} onChange={setDurationMinutes} />
              <NumberField label="总分" value={totalScore} min={40} max={200} onChange={setTotalScore} />
              <NumberField label="题量" value={questionCount} min={4} max={24} onChange={setQuestionCount} />
            </div>

            <div>
              <div className="flex items-center justify-between"><label className="text-xs font-bold text-slate-700 dark:text-slate-200">题型比例</label><span className={`text-xs font-bold ${ratioSum === 100 ? "text-emerald-600" : "text-rose-600"}`}>{ratioSum}%</span></div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <NumberField label="选择与判断" value={typeRatios.objective} min={0} max={100} onChange={(value) => updateRatio("objective", value)} suffix="%" />
                <NumberField label="填空与计算" value={typeRatios.calculation} min={0} max={100} onChange={(value) => updateRatio("calculation", value)} suffix="%" />
                <NumberField label="推导与简答" value={typeRatios.reasoning} min={0} max={100} onChange={(value) => updateRatio("reasoning", value)} suffix="%" />
                <NumberField label="工程案例" value={typeRatios.engineering} min={0} max={100} onChange={(value) => updateRatio("engineering", value)} suffix="%" />
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2"><input type="checkbox" checked={includeWeaknesses} onChange={(event) => setIncludeWeaknesses(event.target.checked)} /> 加入个人薄弱知识点</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={detailedSolutions} onChange={(event) => setDetailedSolutions(event.target.checked)} /> 生成详细教学解析与分步评分</label>
            </div>

            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">随机种子
              <input value={questionSeed} onChange={(event) => { setQuestionSeed(event.target.value); setResult(null); }} className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800" />
            </label>

            <button disabled={stage !== "idle" || ratioSum !== 100 || !selectedTasks.length} onClick={generate} className="flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
              {stage !== "idle" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              {stage === "generating" ? "正在生成结构化试题..." : stage === "compiling" ? "正在编译 PDF..." : "生成试卷与答案"}
            </button>
            {error && <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700">{error}</div>}
          </section>

          <section className="min-h-[520px] border-t border-slate-200 pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0 dark:border-slate-800">
            {!result ? (
              <div className="flex h-full min-h-[480px] items-center justify-center text-center text-sm text-slate-400"><div><FileArchive className="mx-auto mb-3 h-10 w-10" /><p>生成后在这里预览和下载考试包</p><p className="mt-1 text-xs">答案 PDF 与空白试卷完全分离</p></div></div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300"><ShieldCheck className="h-5 w-5" /><p className="font-bold">编译完成</p></div>
                  <h3 className="mt-2 font-bold text-slate-900 dark:text-white">{result.exam.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{result.exam.questionCount} 题 · {result.exam.totalScore} 分 · {result.exam.durationMinutes} 分钟 · Seed {result.exam.questionSeed}</p>
                  <p className="mt-1 text-xs text-slate-500">空白卷 {result.status.examPages} 页 · 答案解析 {result.status.solutionPages} 页</p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">空白试卷预览</p>
                  <div className="grid grid-cols-3 gap-2">{examPreviews.map((url) => <img key={url} src={url} alt="空白试卷页面预览" className="aspect-[0.707] w-full rounded border border-slate-200 object-cover object-top dark:border-slate-700" />)}</div>
                </div>

                <div>
                  <button onClick={() => setShowSolutionPreview((value) => !value)} className="text-xs font-bold text-indigo-600">{showSolutionPreview ? "隐藏答案预览" : "完成练习后显示答案预览"}</button>
                  {showSolutionPreview && <div className="mt-2 grid grid-cols-3 gap-2">{solutionPreviews.map((url) => <img key={url} src={url} alt="答案解析页面预览" className="aspect-[0.707] w-full rounded border border-amber-200 object-cover object-top" />)}</div>}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <DownloadLink href={result.status.files.examPdf} label="空白试卷 PDF" />
                  <DownloadLink href={result.status.files.solutionsPdf} label="答案解析 PDF" />
                  <DownloadLink href={result.status.files.examTex} label="试卷 LaTeX" />
                  <DownloadLink href={result.status.files.solutionsTex} label="答案 LaTeX" />
                  <DownloadLink href={result.status.files.package} label="下载全部 ZIP" wide />
                </div>
                <button onClick={reseed} className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"><RefreshCw className="h-3.5 w-3.5" />使用新随机种子再生成一套</button>

                <div className="rounded-md bg-slate-50 p-3 dark:bg-slate-800">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">自动检查</p>
                  <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-500">{result.status.validation.checks.map((check) => <span key={check.name} className={check.passed ? "text-emerald-600" : "text-rose-600"}>{check.passed ? "✓" : "×"} {check.name}</span>)}</div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function NumberField({ label, value, min, max, suffix, onChange }: { label: string; value: number; min: number; max: number; suffix?: string; onChange: (value: number) => void }) {
  return <label className="text-[11px] font-semibold text-slate-500">{label}<div className="relative mt-1"><input type="number" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full rounded-md border border-slate-200 px-2 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />{suffix && <span className="absolute right-2 top-2 text-xs text-slate-400">{suffix}</span>}</div></label>;
}

function DownloadLink({ href, label, wide = false }: { href?: string; label: string; wide?: boolean }) {
  return <a href={href || "#"} className={`flex items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 ${wide ? "col-span-2" : ""}`}><Download className="h-3.5 w-3.5" />{label}</a>;
}
