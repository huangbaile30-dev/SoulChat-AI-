import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import Icon from "./Icon";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
  showClose?: boolean;
}

/** 底部弹起的模态框，带毛玻璃遮罩 */
export default function Modal({
  open,
  onClose,
  title,
  children,
  className,
  showClose = true,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      {/* 遮罩 */}
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      {/* 内容卡片 */}
      <div
        className={cn(
          "relative w-full max-w-[420px] bg-surface rounded-t-3xl shadow-2xl animate-scale-in pb-safe-area-bottom",
          className
        )}
      >
        {/* 顶部拖动条 */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-outline-variant/50" />
        </div>
        {title && (
          <div className="flex items-center justify-between px-margin-page py-stack-sm">
            <h2 className="text-headline-sm font-headline-sm text-on-surface">{title}</h2>
            {showClose && (
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center text-outline hover:text-on-surface press-scale"
                aria-label="关闭"
              >
                <Icon name="close" size={20} />
              </button>
            )}
          </div>
        )}
        <div className="px-margin-page pb-stack-lg">{children}</div>
      </div>
    </div>
  );
}
