import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** 玻璃拟态卡片：rgba(255,255,255,0.7) + backdrop-blur(20px) */
export default function GlassCard({ children, className, ...rest }: GlassCardProps) {
  return (
    <div className={cn("glass-card rounded-2xl shadow-ios-soft", className)} {...rest}>
      {children}
    </div>
  );
}
