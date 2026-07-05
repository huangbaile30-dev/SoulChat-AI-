import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import Icon from "./Icon";

interface TabItem {
  to: string;
  label: string;
  icon: string;
  matchPrefix: string;
}

const TABS: TabItem[] = [
  { to: "/app/moments", label: "朋友圈", icon: "explore", matchPrefix: "/app/moments" },
  { to: "/app/messages", label: "消息", icon: "chat_bubble", matchPrefix: "/app/messages" },
  { to: "/app/profile", label: "我的", icon: "person", matchPrefix: "/app/profile" },
];

/** 底部三 Tab 导航栏（毛玻璃 + 安全区） */
export default function BottomNav() {
  return (
    <nav className="absolute bottom-0 left-0 w-full z-50 bg-surface/80 glass-bar border-t-[0.5px] border-outline-variant/30 flex justify-around items-center pt-2 pb-safe-area-bottom h-[83px]">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center justify-center transition-all duration-100 press-scale",
              isActive ? "text-primary" : "text-outline hover:opacity-80"
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon name={tab.icon} size={24} fill={isActive} weight={isActive ? 500 : 400} />
              <span className="text-caption font-label-bold mt-1">{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
