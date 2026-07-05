import { cn } from "@/lib/utils";

interface IconProps {
  name: string;
  className?: string;
  size?: number;
  fill?: boolean;
  weight?: number;
}

/**
 * Material Symbols Outlined 图标封装
 * 通过 fontVariationSettings 控制 FILL 态
 */
export default function Icon({
  name,
  className,
  size = 24,
  fill = false,
  weight = 400,
}: IconProps) {
  return (
    <span
      className={cn("material-symbols-outlined", className)}
      style={{
        fontSize: `${size}px`,
        fontVariationSettings: `'FILL' ${fill ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${
          size <= 20 ? 20 : 24
        }`,
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
