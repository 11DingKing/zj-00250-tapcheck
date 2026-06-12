import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Play,
  FastForward,
} from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import { COMPLIANCE_RULES } from "@/utils/compliance";

function RuleItem({
  rule,
  passed,
  index,
}: {
  rule: (typeof COMPLIANCE_RULES)[number];
  passed: boolean;
  index: number;
}) {
  return (
    <div
      className="animate-fade-in-up flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-900 p-4"
      style={{ animationDelay: `${index * 80}ms`, animationFillMode: "both" }}
    >
      <div className="mt-0.5 shrink-0">
        {passed ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
        ) : (
          <XCircle className="h-5 w-5 text-red-400" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-xs text-zinc-400">
            {rule.id}
          </span>
          <span className={passed ? "text-emerald-400" : "text-red-400"}>
            {rule.label}
          </span>
        </div>
        <p className="mt-1 text-sm text-zinc-500">{rule.description}</p>
      </div>
    </div>
  );
}

export default function BatchResultPanel() {
  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const runBatchItemCheck = useCheckStore((s) => s.runBatchItemCheck);
  const runAllBatchChecks = useCheckStore((s) => s.runAllBatchChecks);

  const currentItem = batchWorkspace?.items[batchWorkspace.currentIndex];
  const result = currentItem?.result;
  const hasUnchecked = batchWorkspace?.items.some((i) => !i.checked) ?? false;

  if (!currentItem) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-zinc-500">请先导入截图</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <button
          onClick={runBatchItemCheck}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-6 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-white"
        >
          <Play className="h-4 w-4" />
          检查当前截图
        </button>
        {hasUnchecked && (
          <button
            onClick={runAllBatchChecks}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-6 py-3 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-700"
          >
            <FastForward className="h-4 w-4" />
            一键全部检查
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <div className="flex flex-col gap-3">
        {COMPLIANCE_RULES.map((rule, i) => (
          <RuleItem
            key={rule.id}
            rule={rule}
            passed={result[rule.key] as boolean}
            index={i}
          />
        ))}
      </div>

      <div
        className="animate-fade-in-up rounded-lg border border-zinc-800 bg-zinc-900 p-5 text-center"
        style={{
          animationDelay: `${COMPLIANCE_RULES.length * 80}ms`,
          animationFillMode: "both",
        }}
      >
        {result.overallPass ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-5 py-2.5">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <span className="text-lg font-semibold text-emerald-400">
              合规通过
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full bg-red-500/15 px-5 py-2.5">
            <ShieldAlert className="h-6 w-6 text-red-400" />
            <span className="text-lg font-semibold text-red-400">
              存在不合规项
            </span>
          </div>
        )}
      </div>

      {hasUnchecked && (
        <button
          onClick={runAllBatchChecks}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-700"
        >
          <FastForward className="h-4 w-4" />
          一键全部检查
        </button>
      )}
    </div>
  );
}
