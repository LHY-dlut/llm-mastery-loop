import React from "react";
import { PassCriteria } from "../../types";

export default function PassCriteriaSection({ criteria }: { criteria: PassCriteria }) {
  const groups = [
    ["解释", criteria.mustExplain], ["推导", criteria.mustDerive], ["比较", criteria.mustCompare],
    ["实现", criteria.mustImplement || []], ["取舍", criteria.mustDiscussTradeoff],
  ] as const;
  return <div className="space-y-3">{groups.filter(([, items]) => items.length).map(([label, items]) => (
    <div key={label}><p className="mb-1 text-[10px] font-bold text-emerald-600">必须{label}</p><ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">{items.map((item) => <li key={item}>✓ {item}</li>)}</ul></div>
  ))}</div>;
}
