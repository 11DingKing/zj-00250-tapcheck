import {
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Image,
  AlertOctagon,
} from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import { COMPLIANCE_RULES } from "@/utils/compliance";
import BatchImageUploader from "@/components/BatchImageUploader";

type Severity = "emerald" | "amber" | "red";

function getSeverity(score: number): Severity {
  if (score === 0) return "emerald";
  if (score <= 2) return "amber";
  return "red";
}

function severityLabel(score: number): string {
  if (score === 0) return "合规";
  if (score <= 2) return "轻微";
  if (score <= 4) return "较重";
  return "严重";
}

const severityBadge: Record<Severity, string> = {
  emerald: "text-emerald-400 bg-emerald-500/15",
  amber: "text-amber-400 bg-amber-500/15",
  red: "text-red-400 bg-red-500/15",
};

const severityBarBg: Record<Severity, string> = {
  emerald: "bg-emerald-500/60",
  amber: "bg-amber-500/60",
  red: "bg-red-500/60",
};

const severityBarText: Record<Severity, string> = {
  emerald: "text-emerald-400",
  amber: "text-amber-400",
  red: "text-red-400",
};

export default function BatchSummaryPanel() {
  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const runAllBatchChecks = useCheckStore((s) => s.runAllBatchChecks);

  if (!batchWorkspace || batchWorkspace.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <Image className="h-12 w-12 text-zinc-700" />
        <p className="text-zinc-500">暂无截图数据</p>
        <BatchImageUploader />
      </div>
    );
  }

  const { items } = batchWorkspace;
  const checkedItems = items.filter((i) => i.checked);
  const uncheckedItems = items.filter((i) => !i.checked);
  const passCount = checkedItems.filter((i) => i.result?.overallPass).length;
  const failCount = checkedItems.filter((i) => !i.result?.overallPass).length;
  const pendingCount = uncheckedItems.length;

  const issueCounts: Record<string, number> = {};
  COMPLIANCE_RULES.forEach((rule) => {
    issueCounts[rule.id] = 0;
  });
  checkedItems.forEach((item) => {
    if (!item.result) return;
    COMPLIANCE_RULES.forEach((rule) => {
      if (!(item.result![rule.key] as boolean)) {
        issueCounts[rule.id] = (issueCounts[rule.id] || 0) + 1;
      }
    });
  });

  const sortedIssues = Object.entries(issueCounts)
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a);

  const sortedBySeverity = [...checkedItems].sort((a, b) => {
    if (!a.result || !b.result) return 0;
    const aFails = COMPLIANCE_RULES.filter(
      (r) => !(a.result![r.key] as boolean),
    ).length;
    const bFails = COMPLIANCE_RULES.filter(
      (r) => !(b.result![r.key] as boolean),
    ).length;
    return bFails - aFails;
  });

  const maxFailCount =
    sortedBySeverity.length > 0
      ? Math.max(
          ...sortedBySeverity.map((item) =>
            item.result
              ? COMPLIANCE_RULES.filter(
                  (r) => !(item.result![r.key] as boolean),
                ).length
              : 0,
          ),
        )
      : 0;

  const mostSevereItem =
    sortedBySeverity.length > 0 && maxFailCount > 0
      ? sortedBySeverity[0]
      : null;

  const maxCloseRatio = Math.max(
    0.003,
    ...checkedItems.map((i) => i.result?.closeBtnRatio ?? 0),
  );
  const maxHotspotRatio = Math.max(
    0.5,
    ...checkedItems.map((i) => i.result?.hotspotRatio ?? 0),
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {pendingCount > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
          <span className="text-sm text-amber-200">
            还有 {pendingCount} 张截图尚未检查
          </span>
          <button
            onClick={runAllBatchChecks}
            className="ml-auto rounded-md bg-amber-600/20 px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-600/30"
          >
            一键全部检查
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span className="text-sm text-zinc-400">合规通过</span>
          </div>
          <p className="mt-2 font-mono text-3xl text-emerald-400">
            {passCount}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-400" />
            <span className="text-sm text-zinc-400">存在不合规</span>
          </div>
          <p className="mt-2 font-mono text-3xl text-red-400">{failCount}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-zinc-400" />
            <span className="text-sm text-zinc-400">待检查</span>
          </div>
          <p className="mt-2 font-mono text-3xl text-zinc-400">
            {pendingCount}
          </p>
        </div>
      </div>

      {mostSevereItem && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
          <div className="flex items-center gap-3">
            <AlertOctagon className="h-6 w-6 shrink-0 text-red-400" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-red-300">
                最严重截图：{mostSevereItem.imageName}
              </p>
              <p className="mt-0.5 text-xs text-red-400/70">
                命中 {maxFailCount} 项不合规规则，关闭按钮占屏比{" "}
                {((mostSevereItem.result?.closeBtnRatio ?? 0) * 100).toFixed(2)}
                %，跳转热区占屏比{" "}
                {((mostSevereItem.result?.hotspotRatio ?? 0) * 100).toFixed(2)}%
              </p>
            </div>
            <img
              src={mostSevereItem.imageDataUrl}
              alt={mostSevereItem.imageName}
              className="h-14 w-10 shrink-0 rounded border-2 border-red-500/40 object-cover"
            />
          </div>
        </div>
      )}

      {sortedIssues.length > 0 && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
          <h3 className="mb-4 text-sm font-semibold text-zinc-300">
            高频问题 TOP
          </h3>
          <div className="space-y-3">
            {sortedIssues.map(([ruleId, count]) => {
              const rule = COMPLIANCE_RULES.find((r) => r.id === ruleId);
              if (!rule) return null;
              const pct =
                checkedItems.length > 0
                  ? (count / checkedItems.length) * 100
                  : 0;
              return (
                <div key={ruleId} className="flex items-center gap-3">
                  <span className="shrink-0 rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-xs text-red-400">
                    {ruleId}
                  </span>
                  <span className="min-w-0 flex-1 text-sm text-zinc-300 truncate">
                    {rule.label}
                  </span>
                  <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-red-400"
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <span className="shrink-0 font-mono text-sm text-red-400">
                    {count}/{checkedItems.length}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
        <h3 className="mb-4 text-sm font-semibold text-zinc-300">
          各截图问题清单
        </h3>
        <div className="space-y-3">
          {sortedBySeverity.map((item, idx) => {
            const failedRules = item.result
              ? COMPLIANCE_RULES.filter(
                  (r) => !(item.result![r.key] as boolean),
                )
              : [];
            const failScore = failedRules.length;
            const severity = getSeverity(failScore);
            const label = severityLabel(failScore);
            const isMostSevere =
              failScore > 0 && idx === 0 && failScore === maxFailCount;
            return (
              <div
                key={item.id}
                className={`flex items-start gap-3 rounded-lg border p-4 ${
                  isMostSevere
                    ? "border-red-500/30 bg-red-500/5"
                    : "border-zinc-800 bg-zinc-950"
                }`}
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-mono text-zinc-400">
                  {idx + 1}
                </div>
                <img
                  src={item.imageDataUrl}
                  alt={item.imageName}
                  className="h-16 w-12 shrink-0 rounded border border-zinc-700 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm text-zinc-200">
                      {item.imageName}
                    </span>
                    {item.result?.overallPass ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        合规
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${severityBadge[severity]}`}
                      >
                        <XCircle className="h-3 w-3" />
                        {label}
                      </span>
                    )}
                    {isMostSevere && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-400">
                        <AlertOctagon className="h-3 w-3" />
                        最严重
                      </span>
                    )}
                  </div>
                  {failedRules.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {failedRules.map((rule) => (
                        <span
                          key={rule.id}
                          className="rounded bg-red-500/10 px-1.5 py-0.5 font-mono text-xs text-red-400"
                        >
                          {rule.id} {rule.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-mono text-xs text-zinc-500">
                    关闭 {((item.result?.closeBtnRatio ?? 0) * 100).toFixed(2)}%
                  </span>
                  <span className="font-mono text-xs text-zinc-500">
                    热区 {((item.result?.hotspotRatio ?? 0) * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            );
          })}
          {uncheckedItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4 opacity-50"
            >
              <Clock className="h-5 w-5 shrink-0 text-zinc-500" />
              <img
                src={item.imageDataUrl}
                alt={item.imageName}
                className="h-16 w-12 shrink-0 rounded border border-zinc-700 object-cover"
              />
              <span className="text-sm text-zinc-400">{item.imageName}</span>
              <span className="ml-auto text-xs text-zinc-600">待检查</span>
            </div>
          ))}
        </div>
      </div>

      {checkedItems.length > 1 && (
        <>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="mb-4 text-sm font-semibold text-zinc-300">
              占屏比横向对比
            </h3>
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">关闭按钮占屏比</span>
                  <span className="text-xs text-zinc-600">阈值 ≥ 0.30%</span>
                </div>
                <div className="space-y-2">
                  {sortedBySeverity.map((item) => {
                    const ratio = item.result?.closeBtnRatio ?? 0;
                    const pct = (ratio * 100).toFixed(2);
                    const barWidth =
                      maxCloseRatio > 0 ? (ratio / maxCloseRatio) * 100 : 0;
                    const compliant = ratio >= 0.003;
                    return (
                      <div key={item.id} className="flex items-center gap-3">
                        <img
                          src={item.imageDataUrl}
                          alt={item.imageName}
                          className="h-8 w-6 shrink-0 rounded border border-zinc-700 object-cover"
                        />
                        <span className="w-24 shrink-0 truncate text-xs text-zinc-300">
                          {item.imageName}
                        </span>
                        <div className="flex-1 overflow-hidden rounded-full bg-zinc-800 h-6 relative">
                          <div
                            className={`h-full rounded-full transition-all ${compliant ? "bg-emerald-500/40" : "bg-red-500/40"}`}
                            style={{ width: `${Math.max(barWidth, 1)}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-px bg-amber-400/60"
                            style={{
                              left: `${(0.003 / maxCloseRatio) * 100}%`,
                            }}
                          />
                        </div>
                        <span
                          className={`shrink-0 font-mono text-xs ${compliant ? "text-emerald-400" : "text-red-400"}`}
                        >
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs text-zinc-400">跳转热区占屏比</span>
                  <span className="text-xs text-zinc-600">阈值 ≤ 50%</span>
                </div>
                <div className="space-y-2">
                  {sortedBySeverity.map((item) => {
                    const ratio = item.result?.hotspotRatio ?? 0;
                    const pct = (ratio * 100).toFixed(2);
                    const barWidth =
                      maxHotspotRatio > 0 ? (ratio / maxHotspotRatio) * 100 : 0;
                    const compliant = ratio <= 0.5;
                    return (
                      <div key={item.id} className="flex items-center gap-3">
                        <img
                          src={item.imageDataUrl}
                          alt={item.imageName}
                          className="h-8 w-6 shrink-0 rounded border border-zinc-700 object-cover"
                        />
                        <span className="w-24 shrink-0 truncate text-xs text-zinc-300">
                          {item.imageName}
                        </span>
                        <div className="flex-1 overflow-hidden rounded-full bg-zinc-800 h-6 relative">
                          <div
                            className={`h-full rounded-full transition-all ${compliant ? "bg-emerald-500/40" : "bg-red-500/40"}`}
                            style={{ width: `${Math.max(barWidth, 1)}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-px bg-amber-400/60"
                            style={{
                              left: `${(0.5 / maxHotspotRatio) * 100}%`,
                            }}
                          />
                        </div>
                        <span
                          className={`shrink-0 font-mono text-xs ${compliant ? "text-emerald-400" : "text-red-400"}`}
                        >
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="mb-4 text-sm font-semibold text-zinc-300">
              严重度对比
            </h3>
            <div className="space-y-3">
              {sortedBySeverity.map((item) => {
                const failScore = item.result
                  ? COMPLIANCE_RULES.filter(
                      (r) => !(item.result![r.key] as boolean),
                    ).length
                  : 0;
                const totalRules = COMPLIANCE_RULES.length;
                const barWidth =
                  totalRules > 0 ? (failScore / totalRules) * 100 : 0;
                const severity = getSeverity(failScore);
                const label = severityLabel(failScore);
                const isMostSevere =
                  failScore > 0 && failScore === maxFailCount;
                const failedRules = item.result
                  ? COMPLIANCE_RULES.filter(
                      (r) => !(item.result![r.key] as boolean),
                    )
                  : [];
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 rounded-lg border p-3 ${
                      isMostSevere
                        ? "border-red-500/30 bg-red-500/5"
                        : "border-zinc-800"
                    }`}
                  >
                    <img
                      src={item.imageDataUrl}
                      alt={item.imageName}
                      className="h-10 w-8 shrink-0 rounded border border-zinc-700 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="max-w-[140px] truncate text-xs text-zinc-300">
                          {item.imageName}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-xs ${severityBadge[severity]}`}
                        >
                          {label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 overflow-hidden rounded-full bg-zinc-800 h-3">
                          <div
                            className={`h-full rounded-full transition-all ${severityBarBg[severity]}`}
                            style={{
                              width: `${Math.max(barWidth, failScore === 0 ? 2 : 4)}%`,
                            }}
                          />
                        </div>
                        <span
                          className={`shrink-0 font-mono text-xs ${severityBarText[severity]}`}
                        >
                          {failScore}/{totalRules}
                        </span>
                      </div>
                      {failedRules.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {failedRules.map((rule) => (
                            <span
                              key={rule.id}
                              className="rounded bg-red-500/10 px-1 py-0.5 font-mono text-[10px] text-red-400"
                            >
                              {rule.id}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
            <h3 className="mb-4 text-sm font-semibold text-zinc-300">
              横向对比明细表
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="py-2 pr-4 text-left text-xs font-medium text-zinc-500">
                      截图
                    </th>
                    <th className="py-2 px-4 text-right text-xs font-medium text-zinc-500">
                      关闭按钮占比
                    </th>
                    <th className="py-2 px-4 text-right text-xs font-medium text-zinc-500">
                      跳转热区占比
                    </th>
                    <th className="py-2 px-4 text-center text-xs font-medium text-zinc-500">
                      严重度
                    </th>
                    <th className="py-2 px-4 text-center text-xs font-medium text-zinc-500">
                      不合规项数
                    </th>
                    <th className="py-2 pl-4 text-left text-xs font-medium text-zinc-500">
                      问题明细
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedBySeverity.map((item) => {
                    const failCount = item.result
                      ? COMPLIANCE_RULES.filter(
                          (r) => !(item.result![r.key] as boolean),
                        ).length
                      : 0;
                    const failedRules = item.result
                      ? COMPLIANCE_RULES.filter(
                          (r) => !(item.result![r.key] as boolean),
                        )
                      : [];
                    const closePct = item.result
                      ? (item.result.closeBtnRatio * 100).toFixed(2)
                      : "—";
                    const hotPct = item.result
                      ? (item.result.hotspotRatio * 100).toFixed(2)
                      : "—";
                    const closeCompliant =
                      item.result && item.result.closeBtnRatio >= 0.003;
                    const hotCompliant =
                      item.result && item.result.hotspotRatio <= 0.5;
                    const severity = getSeverity(failCount);
                    const label = severityLabel(failCount);
                    const isMostSevere =
                      failCount > 0 && failCount === maxFailCount;
                    return (
                      <tr
                        key={item.id}
                        className={`border-b border-zinc-800/50 ${isMostSevere ? "bg-red-500/10" : failCount > 0 ? "bg-red-500/5" : ""}`}
                      >
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2">
                            <img
                              src={item.imageDataUrl}
                              alt={item.imageName}
                              className="h-10 w-8 shrink-0 rounded border border-zinc-700 object-cover"
                            />
                            <span className="max-w-[120px] truncate text-xs text-zinc-300">
                              {item.imageName}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono ${
                            closeCompliant ? "text-emerald-400" : "text-red-400"
                          }`}
                        >
                          {closePct}%
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono ${
                            hotCompliant ? "text-emerald-400" : "text-red-400"
                          }`}
                        >
                          {hotPct}%
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-xs ${severityBadge[severity]}`}
                          >
                            {label}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          {failCount > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 font-mono text-xs text-red-400">
                              {failCount}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-xs text-emerald-400">
                              0
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-4">
                          {failedRules.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {failedRules.map((rule) => (
                                <span
                                  key={rule.id}
                                  className="rounded bg-red-500/10 px-1 py-0.5 font-mono text-xs text-red-400"
                                >
                                  {rule.id}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-emerald-400">
                              全部合规
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
