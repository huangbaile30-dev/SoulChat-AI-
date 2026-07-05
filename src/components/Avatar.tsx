import { useState } from "react";
import { cn } from "@/lib/utils";

interface AvatarProps {
  src: string;
  alt?: string;
  size?: number;
  rounded?: "full" | "lg" | "xl" | "2xl";
  className?: string;
  online?: boolean;
  ring?: boolean;
}

/** 头像组件，可带在线状态绿点，图片加载失败时显示占位符 */
export default function Avatar({
  src,
  alt = "",
  size = 44,
  rounded = "full",
  className,
  online,
  ring,
}: AvatarProps) {
  const [errored, setErrored] = useState(false);
  const radiusClass =
    rounded === "full"
      ? "rounded-full"
      : rounded === "lg"
      ? "rounded-lg"
      : rounded === "xl"
      ? "rounded-xl"
      : "rounded-2xl";

  // 占位符：显示首字母或图标
  const placeholder = (
    <div
      className={cn(
        "w-full h-full flex items-center justify-center bg-primary/10 text-primary font-headline-sm",
        radiusClass,
        ring && "border-2 border-white shadow-sm"
      )}
      style={{ fontSize: size * 0.4 }}
    >
      {alt ? alt.charAt(0).toUpperCase() : "·"}
    </div>
  );

  return (
    <div className={cn("relative flex-shrink-0", className)} style={{ width: size, height: size }}>
      <div
        className={cn(
          "w-full h-full overflow-hidden bg-surface-container-high",
          radiusClass,
          ring && "border-2 border-white shadow-sm"
        )}
      >
        {errored || !src ? (
          placeholder
        ) : (
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover"
            loading="lazy"
            draggable={false}
            onError={() => setErrored(true)}
          />
        )}
      </div>
      {online !== undefined && (
        <span
          className={cn(
            "absolute top-0 right-0 rounded-full border-2 border-surface",
            online ? "bg-green-500" : "bg-gray-400"
          )}
          style={{ width: size * 0.22, height: size * 0.22 }}
        />
      )}
    </div>
  );
}
