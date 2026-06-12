import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Layers,
} from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";

function formatTime(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function History() {
  const records = useCheckStore((s) => s.records);
  const batchRecords = useCheckStore((s) => s.batchRecords);
  const deleteRecord = useCheckStore((s) => s.deleteRecord);
  const deleteBatchRecord = useCheckStore((s) => s.deleteBatchRecord);
  const loadRecordToWorkspace = useCheckStore((s) => s.loadRecordToWorkspace);

  const hasNoData = records.length === 0 && batchRecords.length === 0;

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex items-center gap-4 border-b border-zinc-800 px-6 py-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" />
          返回工作台
        </Link>
        <h1 className="text-lg font-semibold tracking-tight">历史记录</h1>
        <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-400">
          单张 {records.length} 条 / 批量 {batchRecords.length} 条
        </span>
      </header>

      {hasNoData ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <Clock className="mx-auto mb-3 h-12 w-12 text-zinc-700" />
            <p className="text-zinc-500">暂无自查记录</p>
            <p className="mt-1 text-sm text-zinc-600">
              完成一次自查后，记录会自动保存在这里
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-6">
          {batchRecords.length > 0 && (
            <section className="mb-8">
              <div className="mb-4 flex items-center gap-2">
                <Layers className="h-5 w-5 text-emerald-400" />
                <h2 className="text-sm font-semibold text-zinc-300">
                  批量自查记录
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {batchRecords.map((record) => {
                  const checkedItems = record.items.filter((i) => i.checked);
                  const passCount = checkedItems.filter(
                    (i) => i.result?.overallPass,
                  ).length;
                  const failCount = checkedItems.filter(
                    (i) => !i.result?.overallPass,
                  ).length;
                  return (
                    <div
                      key={record.id}
                      className="group relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 transition-colors hover:border-zinc-700"
                    >
                      <div className="flex gap-1 overflow-hidden bg-zinc-800 p-2">
                        {record.items.slice(0, 4).map((item) => (
                          <img
                            key={item.id}
                            src={item.imageDataUrl}
                            alt={item.imageName}
                            className="h-16 w-12 shrink-0 rounded border border-zinc-700 object-cover"
                          />
                        ))}
                        {record.items.length > 4 && (
                          <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-xs text-zinc-400">
                            +{record.items.length - 4}
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {failCount === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                全部合规
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-red-400">
                                <ShieldAlert className="h-3.5 w-3.5" />
                                {failCount} 张不合规
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => deleteBatchRecord(record.id)}
                            className="rounded-md p-1.5 text-zinc-600 opacity-0 transition-all hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-2 truncate text-sm text-zinc-300">
                          {record.name}
                        </p>
                        <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
                          <span>{formatTime(record.createdAt)}</span>
                          <span>
                            通过 {passCount}/{checkedItems.length}
                          </span>
                        </div>
                        <Link
                          to="/batch"
                          className="mt-3 block w-full rounded-md bg-zinc-800 py-1.5 text-center text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100"
                        >
                          查看详情
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {records.length > 0 && (
            <section>
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <h2 className="text-sm font-semibold text-zinc-300">
                  单张自查记录
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {records.map((record) => (
                  <div
                    key={record.id}
                    className="group relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 transition-colors hover:border-zinc-700"
                  >
                    <div className="aspect-video overflow-hidden bg-zinc-800">
                      <img
                        src={record.imageDataUrl}
                        alt={record.imageName}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {record.result.overallPass ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              合规通过
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-red-400">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              存在不合规
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => deleteRecord(record.id)}
                          className="rounded-md p-1.5 text-zinc-600 opacity-0 transition-all hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 truncate text-sm text-zinc-300">
                        {record.imageName}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
                        <span>{formatTime(record.createdAt)}</span>
                        <span>
                          关闭按钮{" "}
                          {(record.result.closeBtnRatio * 100).toFixed(2)}% /
                          热区 {(record.result.hotspotRatio * 100).toFixed(2)}%
                        </span>
                      </div>
                      <Link
                        to="/"
                        onClick={() => loadRecordToWorkspace(record)}
                        className="mt-3 block w-full rounded-md bg-zinc-800 py-1.5 text-center text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100"
                      >
                        查看详情
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
