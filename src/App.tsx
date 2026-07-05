import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import BottomNav from "@/components/BottomNav";
import Icon from "@/components/Icon";
import Splash from "@/pages/Splash";
import ProfileSetup from "@/pages/ProfileSetup";
import Moments from "@/pages/Moments";
import Messages from "@/pages/Messages";
import ChatDetail from "@/pages/ChatDetail";
import Profile from "@/pages/Profile";
import AgentManage from "@/pages/AgentManage";
import AgentForm from "@/pages/AgentForm";
import ApiSettings from "@/pages/ApiSettings";

/** 主应用壳：底部 Tab + 子路由出口（仅用于 3 个主 Tab） */
function AppShell() {
  return (
    <div className="relative h-full">
      <Outlet />
      <BottomNav />
    </div>
  );
}

/** 已注册守卫：未完善资料则跳转到 setup */
function RequireProfile({ children }: { children: React.ReactNode }) {
  const profile = useAppStore((s) => s.profile);
  if (!profile) return <Navigate to="/setup" replace />;
  return <>{children}</>;
}

export default function App() {
  const toast = useAppStore((s) => s.toast);
  const hideToast = useAppStore((s) => s.hideToast);
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/setup" element={<ProfileSetup />} />

        {/* 主 Tab 区（带底部导航） */}
        <Route
          path="/app"
          element={
            <RequireProfile>
              <AppShell />
            </RequireProfile>
          }
        >
          <Route index element={<Navigate to="/app/moments" replace />} />
          <Route path="moments" element={<Moments />} />
          <Route path="messages" element={<Messages />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* 全屏子页面（无底部导航） */}
        <Route
          path="/app/chat/:agentId"
          element={
            <RequireProfile>
              <ChatDetail />
            </RequireProfile>
          }
        />
        <Route
          path="/app/agents"
          element={
            <RequireProfile>
              <AgentManage />
            </RequireProfile>
          }
        />
        <Route
          path="/app/agents/new"
          element={
            <RequireProfile>
              <AgentForm />
            </RequireProfile>
          }
        />
        <Route
          path="/app/agents/:id/edit"
          element={
            <RequireProfile>
              <AgentForm />
            </RequireProfile>
          }
        />
        <Route
          path="/app/api-settings"
          element={
            <RequireProfile>
              <ApiSettings />
            </RequireProfile>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* 全局 Toast */}
      {toast && (
        <div
          onClick={hideToast}
          className="absolute inset-0 z-[200] flex items-center justify-center pointer-events-none"
        >
          <div className="pointer-events-auto bg-surface-container-high/95 backdrop-blur-md text-on-surface px-5 py-3 rounded-2xl shadow-2xl border border-outline-variant/30 flex items-center gap-2 animate-fade-in max-w-[80%]">
            <Icon name="info" size={18} className="text-primary shrink-0" />
            <span className="text-body-md font-body-md">{toast}</span>
          </div>
        </div>
      )}
    </Router>
  );
}
