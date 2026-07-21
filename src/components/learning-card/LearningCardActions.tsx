import React from "react";
import { BookOpen, Play, RefreshCw, X } from "lucide-react";

export default function LearningCardActions({ onInterview, onNote, onRegenerate, onClose }: { onInterview?: () => void; onNote: () => void; onRegenerate: () => void; onClose: () => void }) {
  return (
    <footer className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
      {onInterview && <button onClick={onInterview} className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"><Play className="mr-1 inline h-3.5 w-3.5" />开始追问</button>}
      <button onClick={onNote} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"><BookOpen className="mr-1 inline h-3.5 w-3.5" />同步笔记</button>
      <button onClick={onRegenerate} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"><RefreshCw className="mr-1 inline h-3.5 w-3.5" />重新生成</button>
      <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" title="关闭"><X className="h-4 w-4" /></button>
    </footer>
  );
}
