import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { useAppStore } from "@/store/useAppStore";
import { DEFAULT_USER_AVATAR } from "@/services/mockData";

/** 消息列表：联系人列表 + 搜索 + 未读角标 */
export default function Messages() {
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const agents = useAppStore((s) => s.agents);
  const conversations = useAppStore((s) => s.conversations);
  const markRead = useAppStore((s) => s.markRead);

  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    return agents
      .map((agent) => ({
        agent,
        conv: conversations[agent.id] ?? null,
      }))
      .filter(({ agent }) =>
        query
          ? (agent.alias ? `${agent.name} (${agent.alias})` : agent.name).includes(query)
          : true
      );
  }, [agents, conversations, query]);

  function handleClick(agentId: string) {
    markRead(agentId);
    navigate(`/app/chat/${agentId}`);
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-surface text-on-surface select-none pb-[100px]">
      {/* 顶部栏 */}
      <header className="sticky top-0 z-40 bg-surface/80 glass-bar border-b-[0.5px] border-outline-variant/30">
        <div className="flex justify-between items-center w-full px-margin-page h-[44px]">
          <button onClick={() => navigate("/app/profile")} className="press-scale">
            <Avatar src={profile?.avatar || DEFAULT_USER_AVATAR} size={28} rounded="full" />
          </button>
          <h1 className="text-headline-sm font-headline-sm text-on-surface">消息</h1>
          <button
            onClick={() => navigate("/app/agents/new")}
            className="hover:opacity-70 transition-opacity press-scale"
          >
            <Icon name="add_circle" size={26} className="text-primary" />
          </button>
        </div>
      </header>

      {/* 大标题 + 搜索 */}
      <div className="px-margin-page pt-stack-lg pb-stack-md">
        <h2 className="text-display-lg font-display-lg text-on-surface">消息</h2>
        <div className="mt-stack-sm relative h-[44px]">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Icon name="search" size={18} className="text-outline" />
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text"
            placeholder="搜索"
            className="w-full bg-surface-container-high border-none rounded-lg pl-10 pr-4 py-2 text-body-md focus:ring-0 placeholder:text-on-surface-variant/50"
          />
        </div>
      </div>

      {/* 空状态 - 无智能体 */}
      {list.length === 0 && !query && (
        <div className="flex flex-col items-center justify-center px-margin-page pt-16 pb-8 text-center">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Icon name="chat_bubble" size={36} className="text-primary" fill />
          </div>
          <h3 className="text-headline-sm font-headline-sm text-on-surface mb-2">
            开始你的第一段对话
          </h3>
          <p className="text-body-md text-on-surface-variant mb-6 leading-relaxed">
            还没有智能体吗？创建一个属于你的 AI
            灵魂伴侣，开启独一无二的陪伴之旅。
          </p>
          <button
            onClick={() => navigate("/app/agents/new")}
            className="bg-primary text-on-primary px-8 py-3 rounded-full font-headline-sm press-scale shadow-primary-glow"
          >
            创建智能体
          </button>
        </div>
      )}

      {/* 搜索无结果 */}
      {list.length === 0 && query && (
        <div className="py-stack-lg flex flex-col items-center justify-center opacity-40 px-12 text-center">
          <Icon name="search_off" size={40} className="mb-3" />
          <p className="text-caption font-caption">没有匹配的联系人</p>
        </div>
      )}

      {/* 联系人列表 */}
      {list.length > 0 && (
        <div className="flex flex-col">
          {list.map(({ agent, conv }) => (
            <div
              key={agent.id}
              onClick={() => handleClick(agent.id)}
              className="flex items-center px-margin-page py-3 bg-transparent cursor-pointer h-[83px] hover:bg-surface-container-low active:bg-surface-container-low/70 transition-colors press-scale"
            >
              <Avatar
                src={agent.avatar}
                size={60}
                rounded="full"
                online={agent.online}
                ring
              />
              <div className="ml-4 flex-1 border-b border-outline-variant/20">
                <div className="flex justify-between items-baseline">
                  <h3 className="text-headline-sm font-headline-sm text-on-surface">
                    {agent.name}
                    {agent.alias && (
                      <span className="text-on-surface-variant font-normal">
                        {" "}
                        ({agent.alias})
                      </span>
                    )}
                  </h3>
                  <span className="text-caption font-caption text-outline">
                    {conv?.lastTime || ""}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-0.5">
                  <p className="text-body-md font-body-md text-on-surface-variant line-clamp-1 flex-1 mr-2">
                    {conv?.lastMessage || `和${agent.name}打个招呼吧～`}
                  </p>
                  {conv && conv.unread > 0 && (
                    <div className="bg-primary-container text-on-primary-container text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {conv.unread}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
