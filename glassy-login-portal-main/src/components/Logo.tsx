import { CheckSquare } from "lucide-react";

export function Logo({ size = 48, animated = false }: { size?: number; animated?: boolean }) {
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl gradient-primary ${animated ? "animate-logo-pop animate-logo-glow" : ""}`}
      style={{ width: size, height: size }}
    >
      <CheckSquare
        className="text-white"
        style={{ width: size * 0.55, height: size * 0.55 }}
        strokeWidth={2.5}
      />
    </div>
  );
}
