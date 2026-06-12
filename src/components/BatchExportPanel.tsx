import { useState } from "react";
import { Download, ChevronDown } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";
import { COMPLIANCE_RULES } from "@/utils/compliance";

type ExportFormat = "txt" | "json" | "csv";

function generateTxtReport(): string {
  const batchWorkspace = useCheckStore.getState().batchWorkspace;
  if (!batchWorkspace || batchWorkspace.items.length === 0) return "";

  const { items } = batchWorkspace;
  const checkedItems = items.filter((i) => i.checked);
  const passCount = checkedItems.filter((i) => i.result?.overallPass).length;
  const failCount = checkedItems.filter((i) => !i.result?.overallPass).length;
  const now = new Date().toLocaleString("zh-CN");

  const lines: string[] = [];
  lines.push("═══════════════════════════════════════════");
  lines.push("         开屏合规自查 · 批量检查报告");
  lines.push("═══════════════════════════════════════════");
  lines.push(`报告时间：${now}`);
  lines.push(`批次名称：${batchWorkspace.name}`);
  lines.push(`截图总数：${items.length}`);
  lines.push(`已检查数：${checkedItems.length}`);
  lines.push(`合规通过：${passCount}`);
  lines.push(`存在不合规：${failCount}`);
  lines.push(`待检查：${items.length - checkedItems.length}`);
  lines.push("");

  checkedItems.forEach((item, idx) => {
    lines.push(`───────────────────────────────────────────`);
    lines.push(`[${idx + 1}] ${item.imageName}`);
    lines.push(
      `  状态：${item.result?.overallPass ? "✅ 合规通过" : "❌ 存在不合规"}`,
    );
    lines.push(
      `  关闭按钮占屏比：${((item.result?.closeBtnRatio ?? 0) * 100).toFixed(2)}%`,
    );
    lines.push(
      `  跳转热区占屏比：${((item.result?.hotspotRatio ?? 0) * 100).toFixed(2)}%`,
    );
    lines.push(`  规则明细：`);
    COMPLIANCE_RULES.forEach((rule) => {
      const passed = item.result?.[rule.key] as boolean;
      lines.push(`    ${passed ? "✅" : "❌"} ${rule.id} ${rule.label}`);
    });
    const failedRules = COMPLIANCE_RULES.filter(
      (r) => !(item.result?.[r.key] as boolean),
    );
    if (failedRules.length > 0) {
      lines.push(`  不合规项：${failedRules.map((r) => r.id).join(", ")}`);
    }
    lines.push("");
  });

  if (checkedItems.length > 1) {
    lines.push(`═══════════════════════════════════════════`);
    lines.push(`           横向对比汇总`);
    lines.push(`═══════════════════════════════════════════`);
    lines.push(
      "截图名称".padEnd(25) +
        "关闭按钮占比".padEnd(14) +
        "热区占比".padEnd(14) +
        "不合规项数".padEnd(10) +
        "问题",
    );
    lines.push("-".repeat(80));
    checkedItems.forEach((item) => {
      const closePct =
        ((item.result?.closeBtnRatio ?? 0) * 100).toFixed(2) + "%";
      const hotPct = ((item.result?.hotspotRatio ?? 0) * 100).toFixed(2) + "%";
      const failCount = COMPLIANCE_RULES.filter(
        (r) => !(item.result?.[r.key] as boolean),
      ).length;
      const failedIds = COMPLIANCE_RULES.filter(
        (r) => !(item.result?.[r.key] as boolean),
      )
        .map((r) => r.id)
        .join(",");
      lines.push(
        item.imageName.slice(0, 24).padEnd(25) +
          closePct.padEnd(14) +
          hotPct.padEnd(14) +
          String(failCount).padEnd(10) +
          (failedIds || "全部合规"),
      );
    });
  }

  lines.push("");
  lines.push("═══════════════════════════════════════════");
  lines.push("  报告由「开屏合规自查工具」自动生成");
  lines.push("═══════════════════════════════════════════");

  return lines.join("\n");
}

function generateJsonReport(): string {
  const batchWorkspace = useCheckStore.getState().batchWorkspace;
  if (!batchWorkspace || batchWorkspace.items.length === 0) return "";

  const { items } = batchWorkspace;
  const checkedItems = items.filter((i) => i.checked);
  const passCount = checkedItems.filter((i) => i.result?.overallPass).length;
  const failCount = checkedItems.filter((i) => !i.result?.overallPass).length;

  const report = {
    reportTime: new Date().toISOString(),
    batchName: batchWorkspace.name,
    summary: {
      totalItems: items.length,
      checkedCount: checkedItems.length,
      passCount,
      failCount,
      pendingCount: items.length - checkedItems.length,
    },
    items: checkedItems.map((item) => {
      const failedRules = COMPLIANCE_RULES.filter(
        (r) => !(item.result?.[r.key] as boolean),
      );
      return {
        imageName: item.imageName,
        overallPass: item.result?.overallPass ?? false,
        closeBtnRatio: +((item.result?.closeBtnRatio ?? 0) * 100).toFixed(2),
        hotspotRatio: +((item.result?.hotspotRatio ?? 0) * 100).toFixed(2),
        failedRules: failedRules.map((r) => ({
          id: r.id,
          label: r.label,
        })),
        rules: COMPLIANCE_RULES.map((rule) => ({
          id: rule.id,
          label: rule.label,
          passed: !!(item.result?.[rule.key] as boolean),
        })),
      };
    }),
  };

  return JSON.stringify(report, null, 2);
}

function generateCsvReport(): string {
  const batchWorkspace = useCheckStore.getState().batchWorkspace;
  if (!batchWorkspace || batchWorkspace.items.length === 0) return "";

  const checkedItems = batchWorkspace.items.filter((i) => i.checked);
  const headers = [
    "截图名称",
    "整体是否合规",
    "关闭按钮占屏比(%)",
    "跳转热区占屏比(%)",
    "不合规项数",
    "不合规规则",
    ...COMPLIANCE_RULES.map((r) => `${r.id} ${r.label}`),
  ];

  const rows = checkedItems.map((item) => {
    const failedRules = COMPLIANCE_RULES.filter(
      (r) => !(item.result?.[r.key] as boolean),
    );
    return [
      item.imageName,
      item.result?.overallPass ? "合规" : "不合规",
      ((item.result?.closeBtnRatio ?? 0) * 100).toFixed(2),
      ((item.result?.hotspotRatio ?? 0) * 100).toFixed(2),
      String(failedRules.length),
      failedRules.map((r) => r.id).join(";"),
      ...COMPLIANCE_RULES.map((rule) =>
        (item.result?.[rule.key] as boolean) ? "通过" : "未通过",
      ),
    ];
  });

  const csvContent = [
    headers.map((h) => `"${h}"`).join(","),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
    ),
  ].join("\n");

  return "\uFEFF" + csvContent;
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BatchExportPanel() {
  const [open, setOpen] = useState(false);

  const dateStr = new Date().toISOString().slice(0, 10);

  const handleExport = (format: ExportFormat) => {
    setOpen(false);
    switch (format) {
      case "txt": {
        const report = generateTxtReport();
        if (report)
          downloadFile(
            report,
            `批量自查报告_${dateStr}.txt`,
            "text/plain;charset=utf-8",
          );
        break;
      }
      case "json": {
        const report = generateJsonReport();
        if (report)
          downloadFile(
            report,
            `批量自查报告_${dateStr}.json`,
            "application/json;charset=utf-8",
          );
        break;
      }
      case "csv": {
        const report = generateCsvReport();
        if (report)
          downloadFile(
            report,
            `批量自查报告_${dateStr}.csv`,
            "text/csv;charset=utf-8",
          );
        break;
      }
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-1">
        <button
          onClick={() => handleExport("txt")}
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100"
        >
          <Download className="h-3.5 w-3.5" />
          导出报告
        </button>
        <button
          onClick={() => setOpen(!open)}
          className="inline-flex items-center rounded-md bg-zinc-800 px-1.5 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100"
        >
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      </div>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-10 w-40 rounded-lg border border-zinc-700 bg-zinc-900 py-1 shadow-xl">
          <button
            onClick={() => handleExport("txt")}
            className="flex w-full items-center gap-2 px-3 py-2 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5 text-zinc-500" />
            TXT 文本报告
          </button>
          <button
            onClick={() => handleExport("json")}
            className="flex w-full items-center gap-2 px-3 py-2 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5 text-zinc-500" />
            JSON 结构化
          </button>
          <button
            onClick={() => handleExport("csv")}
            className="flex w-full items-center gap-2 px-3 py-2 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5 text-zinc-500" />
            CSV 表格
          </button>
        </div>
      )}
    </div>
  );
}
