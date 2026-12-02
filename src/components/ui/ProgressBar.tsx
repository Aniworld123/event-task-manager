import { DEFAULT_EVENT_COLOR } from "@/lib/constants";

interface ProgressBarProps {
  value: number;
  color?: string;
  className?: string;
}

export default function ProgressBar({ value, color, className = "" }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-orange-100/70 ${className}`}>
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${clamped}%`, backgroundColor: color ?? DEFAULT_EVENT_COLOR }}
      />
    </div>
  );
}
