import { Check, Clock, Smartphone, Timer, Eye } from "lucide-react";
import { useCheckStore } from "@/store/useCheckStore";

const ITEMS = [
  {
    key: "autoCountdown" as const,
    label: "存在自动倒计时跳转",
    description: "开屏页设有自动倒计时跳转行为",
    icon: Clock,
  },
  {
    key: "shakeJump" as const,
    label: "存在摇一摇跳转",
    description: "开屏页设有摇一摇跳转行为",
    icon: Smartphone,
  },
  {
    key: "countdownOver3s" as const,
    label: "倒计时 ≥ 3秒",
    description: "若存在倒计时跳转，倒计时时长应不小于3秒",
    icon: Timer,
    dependsOn: "autoCountdown" as const,
  },
  {
    key: "closeButtonClear" as const,
    label: "关闭按钮清晰可辨",
    description: "关闭按钮应清晰可见，用户易于识别和点击",
    icon: Eye,
  },
];

export default function BatchBehaviorForm() {
  const batchWorkspace = useCheckStore((s) => s.batchWorkspace);
  const updateBatchBehavior = useCheckStore((s) => s.updateBatchBehavior);
  const currentItem = batchWorkspace?.items[batchWorkspace.currentIndex];

  if (!currentItem) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-zinc-800 p-4">
        <p className="text-sm text-zinc-500 text-center">请先导入截图</p>
      </div>
    );
  }

  const { behavior } = currentItem;

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-zinc-800 p-4">
      {ITEMS.map((item) => {
        if (
          "dependsOn" in item &&
          item.dependsOn &&
          !behavior[item.dependsOn]
        ) {
          return null;
        }

        const checked = behavior[item.key];
        const Icon = item.icon;

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => updateBatchBehavior({ [item.key]: !checked })}
            className="flex items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-zinc-700/50"
          >
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                checked
                  ? "border-zinc-500 bg-zinc-500 text-zinc-900"
                  : "border-zinc-600 bg-transparent"
              }`}
            >
              {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-zinc-400" />
                <span className="text-sm font-medium text-zinc-200">
                  {item.label}
                </span>
              </div>
              <span className="text-xs text-zinc-500">{item.description}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
