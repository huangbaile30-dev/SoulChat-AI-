import { useEffect, useRef } from "react";

/** 自动滚动到底部的 hook，常用于聊天页 */
export function useAutoScroll<T>(dep: T) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [dep]);
  return ref;
}
