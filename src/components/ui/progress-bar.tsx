import { cn } from "@/lib/utils";

interface ProgressBarProps {
  percent: number;
  className?: string;
  showLabel?: boolean;
}

export function ProgressBar({ percent, className, showLabel = true }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className={cn("space-y-1", className)}>
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500 ease-out",
            clamped >= 100 ? "bg-green-500" : clamped >= 75 ? "bg-indigo-500" : "bg-indigo-400",
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <div className="flex justify-between text-sm text-gray-500">
          <span>{clamped}% funded</span>
          {clamped >= 100 && <span className="text-green-600 font-medium">Goal Reached!</span>}
        </div>
      )}
    </div>
  );
}
