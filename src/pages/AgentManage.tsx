import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useAppStore } from "@/store/useAppStore";
import type { Agent, Personality } from "@/services/types";
import { cn } from "@/lib/utils";

const PERSONALITY_LABEL: Record<Personality, string> = {
  cold_rational: "高冷理性",
  easygoing: "感性随和",
  abstract_humorous: "抽象幽默",
  custom: "自定义",
};

const PERSONALITY_ICON: Record<Personality, string> = {
  cold_rational: "psychology",
  easygoing: "auto_awesome",
  abstract_humorous: "palette",
  custom: "more_horiz",
};

const PERSONALITY_COLOR: Record<Personality, string> = {
  cold_rational: "text-primary",
  easygoing: "text-tertiary-container",
  abstract_humorous: "text-secondary",
  custom: "text-outline",
};

/** 智能体管理：列表 + 编辑/删除 */
export default function AgentManage() {
  const navigate = useNavigate();
  const agents = useAppStore((s) => s.agents);
  const removeAgent = useAppStore((s) => s.removeAgent);

  const [confirmDelete, setConfirmDelete] = useState<Agent | null>(null);

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-surface-container-low text-on-surface">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 bg-surface/80 glass-bar border-b-[0.5px] border-outline-variant/30 h-[44px] flex items-center justify-between px-margin-page">
        <button
          onClick={() => navigate("/app/profile")}
          className="flex items-center text-primary press-scale"
        >
          <Icon name="chevron_left" size={24} />
          <span className="font-body-lg text-body-lg">我的</span>
        </button>
        <h1 className="text-headline-md font-headline-md font-semibold text-on-surface">
          智能体管理
        </h1>
        <div className="w-16" />
      </header>

      <main className="px-margin-page pt-stack-lg pb-[100px]">
        {/* 智能体列表 */}
        <div className="flex flex-col gap-3">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="bg-surface rounded-2xl border border-outline-variant/30 overflow-hidden shadow-ios-soft"
            >
              <div className="flex items-center gap-3 p-4">
                <Avatar src={agent.avatar} size={56} rounded="full" online={agent.online} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-headline-sm font-headline-sm text-on-surface truncate">
                      {agent.name}
                    </h3>
                    {agent.alias && (
                      <span className="text-caption text-on-surface-variant">
                        @{agent.alias}
                      </span>
                    )}
                  </div>
                  <p className="text-caption text-on-surface-variant line-clamp-1 mt-0.5">
                    {agent.bio || "暂无简介"}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <Icon
                      name={PERSONALITY_ICON[agent.personality]}
                      size={14}
                      className={PERSONALITY_COLOR[agent.personality]}
                      fill
                    />
                    <span className="text-caption text-on-surface-variant">
                      {PERSONALITY_LABEL[agent.personality]}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex border-t border-outline-variant/20">
                <button
                  onClick={() => navigate(`/app/agents/${agent.id}/edit`)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 text-primary hover:bg-surface-container-low transition-colors press-scale"
                >
                  <Icon name="edit" size={18} />
                  <span className="text-body-md font-label-bold">编辑</span>
                </button>
                <div className="w-px bg-outline-variant/20" />
                <button
                  onClick={() => setConfirmDelete(agent)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 text-error hover:bg-error-container/20 transition-colors press-scale"
                >
                  <Icon name="delete" size={18} />
                  <span className="text-body-md font-label-bold">删除</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* 创建按钮 */}
        <button
          onClick={() => navigate("/app/agents/new")}
          className="mt-6 w-full bg-surface rounded-2xl border-2 border-dashed border-outline-variant/40 py-5 flex flex-col items-center gap-2 text-primary hover:border-primary/50 hover:bg-primary/5 transition-all press-scale"
        >
          <Icon name="add_circle" size={32} />
          <span className="text-body-lg font-label-bold">创建新智能体</span>
        </button>
      </main>

      {/* 删除确认弹窗 */}
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="删除智能体">
        <div className="flex flex-col items-center text-center py-2">
          <Avatar src={confirmDelete?.avatar || ""} size={64} rounded="full" />
          <p className="mt-3 text-body-lg text-on-surface">
            确认删除 <span className="font-semibold">{confirmDelete?.name}</span> 吗？
          </p>
          <p className="text-caption text-on-surface-variant mt-1">
            删除后将无法恢复，相关的对话记录也会被清除。
          </p>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setConfirmDelete(null)}
            className="flex-1 h-12 rounded-full bg-surface-container-high text-on-surface font-label-bold press-scale"
          >
            取消
          </button>
          <button
            onClick={() => {
              if (confirmDelete) removeAgent(confirmDelete.id);
              setConfirmDelete(null);
            }}
            className={cn(
              "flex-1 h-12 rounded-full bg-error text-on-error font-label-bold press-scale"
            )}
          >
            删除
          </button>
        </div>
      </Modal>
    </div>
  );
}
