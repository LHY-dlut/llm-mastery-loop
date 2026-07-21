import React, { useEffect, useState } from "react";
import { Code, Loader2, CheckCircle2, AlertTriangle, X, Play } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CodeDrillDefinition } from "../types";
import { fetchWithTimeout } from "../utils/api";

interface CodeReview {
  passed: boolean;
  correctness: { score: number; feedback: string };
  complexity: { score: number; expected: string; actual: string; feedback: string };
  edgeCases: { score: number; missing: string[]; feedback: string };
  style: { score: number; feedback: string };
  overallFeedback: string;
  improvedCode?: string;
}

interface CodeDrillProps {
  isOpen: boolean;
  onClose: () => void;
  taskTitle: string;
  taskCategory: string;
  taskId: string;
  definition?: CodeDrillDefinition;
  onReviewComplete?: (passed: boolean) => void;
}

const STARTER_TEMPLATES: Record<string, string> = {
  Attention: `def scaled_dot_product_attention(Q, K, V, mask=None):
    """
    Q: (batch, heads, seq_len, d_k)
    K: (batch, heads, seq_len, d_k)
    V: (batch, heads, seq_len, d_v)
    """
    d_k = Q.shape[-1]
    # TODO: implement attention
    pass
`,
  RoPE: `def rope_encoding(x, theta=10000.0):
    """
    x: (batch, seq_len, d_model)
    Returns: position-encoded tensor
    """
    pass
`,
  RMSNorm: `def rms_norm(x, eps=1e-6):
    """
    x: (batch, seq_len, d_model)
    Implements Root Mean Square Layer Normalization
    """
    pass
`,
  "KV Cache": `class KVCache:
    def __init__(self):
        self.key = None
        self.value = None

    def append(self, key, value):
        # TODO: append along the sequence dimension without corrupting shape or dtype
        pass
`,
  LoRA: `def lora_linear(x, weight, lora_a, lora_b, alpha):
    """Frozen linear projection plus a scaled low-rank update."""
    # TODO: implement W_0 x + alpha/r * B A x
    pass
`,
  DPO: `def dpo_loss(policy_chosen, policy_rejected, ref_chosen, ref_rejected, beta=0.1):
    """Inputs are sequence log-probabilities with shape (batch,)."""
    # TODO: implement the numerically stable DPO objective
    pass
`,
  PPO: `def ppo_clipped_objective(logprob, old_logprob, advantage, clip_eps=0.2):
    # TODO: implement the clipped surrogate objective
    pass
`,
  ReAct: `def react_loop(model, tools, question, max_steps=8):
    trajectory = []
    # TODO: alternate reasoning, validated tool calls, observations, and termination
    pass
`,
  default: `def solution(input_data):
    """
    Implement your solution here.
    """
    pass
`,
};

function getStarter(taskTitle: string): string {
  for (const [key, tmpl] of Object.entries(STARTER_TEMPLATES)) {
    if (taskTitle.includes(key)) return tmpl;
  }
  return STARTER_TEMPLATES.default;
}

export default function CodeDrill({ isOpen, onClose, taskTitle, taskCategory, taskId, definition, onReviewComplete }: CodeDrillProps) {
  const [code, setCode] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [review, setReview] = useState<CodeReview | null>(null);
  const [error, setError] = useState("");

  const handleOpen = () => {
    setCode(definition?.skeleton || getStarter(taskTitle));
    setReview(null);
    setError("");
  };

  useEffect(() => {
    if (isOpen) handleOpen();
  }, [isOpen, taskId]);

  const handleSubmit = async () => {
    if (!code.trim()) { setError("请先编写代码"); return; }
    setReviewing(true);
    setError("");
    setReview(null);
    try {
      const res = await fetchWithTimeout("/api/code-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskTitle, taskCategory, code, codeDrill: definition }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Review failed");
      const data = await res.json();
      setReview(data);
      onReviewComplete?.(data.passed === true);
    } catch (err: any) {
      setError(err.message || "代码审查失败");
    } finally {
      setReviewing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[24px] shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col"
        >
          {/* Header */}
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-rose-50 dark:bg-rose-900/30 text-rose-600 rounded-lg">
                <Code className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100">代码手撕场</h3>
                <p className="text-[11px] text-slate-400">{taskTitle} · {taskCategory}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Code Editor */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800 min-h-0">
            {/* Left: Editor */}
            <div className="flex flex-col min-h-0">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase">{definition?.language || "Python"} Editor</span>
                <button onClick={handleOpen} className="text-[10px] text-indigo-500 hover:text-indigo-600 font-bold">重置模板</button>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="flex-1 p-4 font-mono text-xs bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none resize-none leading-relaxed"
                placeholder="在此编写代码..."
                spellCheck={false}
                style={{ minHeight: "300px" }}
              />
            </div>

            {/* Right: Review */}
            <div className="flex flex-col min-h-0 bg-slate-50/30 dark:bg-slate-900/50">
              <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase">AI 代码审查</span>
                <button
                  onClick={handleSubmit}
                  disabled={reviewing || !code.trim()}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-[10px] font-bold rounded-lg flex items-center gap-1 transition-colors"
                >
                  {reviewing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                  {reviewing ? "审查中..." : "提交审查"}
                </button>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {error && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800 rounded-xl text-xs text-rose-600 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {error}
                  </div>
                )}

                {review ? (
                  <>
                    <div className={`p-3 rounded-xl text-sm font-bold flex items-center gap-2 ${review.passed ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 border border-emerald-100 dark:border-emerald-800" : "bg-rose-50 dark:bg-rose-900/20 text-rose-600 border border-rose-100 dark:border-rose-800"}`}>
                      {review.passed ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                      {review.passed ? "通过审查" : "未通过 — 需要修改"}
                    </div>

                    <ScoreRow label="正确性" score={review.correctness.score} feedback={review.correctness.feedback} />
                    <ScoreRow label="复杂度" score={review.complexity.score} feedback={review.complexity.feedback} detail={`期望 O(${review.complexity.expected}) / 实际 O(${review.complexity.actual})`} />
                    <ScoreRow label="边界Case" score={review.edgeCases.score} feedback={review.edgeCases.feedback} detail={review.edgeCases.missing.length > 0 ? `缺失: ${review.edgeCases.missing.join(", ")}` : ""} />
                    <ScoreRow label="代码风格" score={review.style.score} feedback={review.style.feedback} />

                    {review.overallFeedback && (
                      <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl text-xs text-indigo-700 dark:text-indigo-300">
                        <span className="font-bold">总体评价：</span>{review.overallFeedback}
                      </div>
                    )}

                    {review.improvedCode && (
                      <details className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        <summary className="text-[10px] font-bold text-slate-500 cursor-pointer">参考实现</summary>
                        <pre className="mt-2 text-[10px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{review.improvedCode}</pre>
                      </details>
                    )}
                  </>
                ) : (
                  <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs">
                    <Code className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p>编写代码后点击「提交审查」</p>
                    <p className="mt-1 text-[10px]">DeepSeek 将检查正确性、复杂度、边界条件和代码风格</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

function ScoreRow({ label, score, feedback, detail }: { label: string; score: number; feedback: string; detail?: string }) {
  const color = score >= 4 ? "text-emerald-500" : score >= 2 ? "text-amber-500" : "text-rose-500";
  const bg = score >= 4 ? "bg-emerald-50 dark:bg-emerald-900/20" : score >= 2 ? "bg-amber-50 dark:bg-amber-900/20" : "bg-rose-50 dark:bg-rose-900/20";
  return (
    <div className={`p-2.5 rounded-xl ${bg} border border-slate-100 dark:border-slate-800/50`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-bold text-slate-500">{label}</span>
        <span className={`text-xs font-bold ${color}`}>{"★".repeat(score)}{"☆".repeat(5 - score)}</span>
      </div>
      <p className="text-[11px] text-slate-600 dark:text-slate-400">{feedback}</p>
      {detail && <p className="text-[10px] text-slate-400 mt-0.5">{detail}</p>}
    </div>
  );
}
