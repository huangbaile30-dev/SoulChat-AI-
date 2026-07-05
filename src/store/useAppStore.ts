import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Agent,
  Conversation,
  Message,
  Moment,
  PersistedState,
  UserProfile,
} from "@/services/types";
import { initialState } from "@/services/mockData";
import { chatWithAgent } from "@/services/deepseekApi";
import { webSearch, shouldSearch } from "@/services/webSearch";
import type { ApiSettings } from "@/services/mockData";

interface AppStore extends PersistedState {
  // 资料相关
  setProfile: (p: UserProfile) => void;
  setOnboarded: (v: boolean) => void;
  // 智能体 CRUD
  addAgent: (a: Omit<Agent, "id" | "createdAt">) => string;
  updateAgent: (id: string, patch: Partial<Agent>) => void;
  removeAgent: (id: string) => void;
  // 对话相关
  sendMessage: (agentId: string, content: string, type?: "text" | "image") => void;
  // 清除对话记录（重置记忆）
  clearConversation: (agentId: string) => void;
  // 触发 AI 回复（流式，通过 onDelta 回调推送增量内容）
  triggerAgentReply: (
    agentId: string,
    apiSettings: ApiSettings,
    userNickname?: string,
    onDelta?: (delta: string, fullText: string) => void
  ) => Promise<void>;
  // 流式回复中使用的临时消息（用于在渲染中显示正在生成的消息）
  setStreamingMessage: (agentId: string, content: string) => void;
  clearStreamingMessage: (agentId: string) => void;
  streamingMessages: Record<string, string>;
  // 流式回复中的思考过程
  streamingThinkings: Record<string, string>;
  setStreamingThinking: (agentId: string, thinking: string) => void;
  clearStreamingThinking: (agentId: string) => void;
  // 每个对话的错误状态
  errorMessages: Record<string, string>;
  setErrorMessage: (agentId: string, err: string) => void;
  clearErrorMessage: (agentId: string) => void;
  // 联网检索中状态
  searchingWeb: Record<string, boolean>;
  setSearchingWeb: (agentId: string, v: boolean) => void;
  markRead: (agentId: string) => void;
  // 朋友圈相关
  toggleLike: (momentId: string) => void;
  addMoment: (m: Omit<Moment, "id" | "likes" | "liked" | "comments">) => void;
  resetAll: () => void;
  // 轻量 Toast 提示
  toast: string | null;
  showToast: (msg: string) => void;
  hideToast: () => void;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowTimeStr(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, "0")}:${d
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
}

// 最近 N 条对话作为历史上下文
const HISTORY_WINDOW = 10;

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...initialState,
      streamingMessages: {},
      streamingThinkings: {},
      errorMessages: {},
      searchingWeb: {},
      toast: null,

      setProfile: (p) => set({ profile: p }),
      setOnboarded: (v) => set({ onboarded: v }),

      addAgent: (a) => {
        const id = uid("agent");
        const agent: Agent = { ...a, id, createdAt: Date.now() };
        set((s) => ({
          agents: [...s.agents, agent],
          conversations: {
            ...s.conversations,
            [id]: {
              agentId: id,
              messages: [
                {
                  id: uid("msg"),
                  role: "agent",
                  type: "text",
                  content: `你好，我是${a.name}。以后咱们就是朋友了，有什么想说的随时找我～`,
                  createdAt: Date.now(),
                },
              ],
              lastMessage: `你好，我是${a.name}。`,
              lastTime: nowTimeStr(),
              unread: 0,
            },
          },
        }));
        return id;
      },

      updateAgent: (id, patch) =>
        set((s) => ({
          agents: s.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),

      removeAgent: (id) =>
        set((s) => {
          const conversations = { ...s.conversations };
          delete conversations[id];
          const streamingMessages = { ...s.streamingMessages };
          delete streamingMessages[id];
          const streamingThinkings = { ...s.streamingThinkings };
          delete streamingThinkings[id];
          const errorMessages = { ...s.errorMessages };
          delete errorMessages[id];
          return {
            agents: s.agents.filter((a) => a.id !== id),
            conversations,
            streamingMessages,
            streamingThinkings,
            errorMessages,
          };
        }),

      sendMessage: (agentId, content, type = "text") => {
        const msg: Message = {
          id: uid("msg"),
          role: "user",
          type,
          content,
          createdAt: Date.now(),
        };
        set((s) => {
          const conv = s.conversations[agentId] ?? {
            agentId,
            messages: [],
            lastMessage: "",
            lastTime: nowTimeStr(),
            unread: 0,
          };
          const updated: Conversation = {
            ...conv,
            messages: [...conv.messages, msg],
            lastMessage: type === "image" ? "[图片]" : content,
            lastTime: nowTimeStr(),
            unread: 0,
          };
          return {
            conversations: { ...s.conversations, [agentId]: updated },
          };
        });
      },

      clearConversation: (agentId) => {
        const state = get();
        const agent = state.agents.find((a) => a.id === agentId);
        if (!agent) return;
        set((s) => ({
          conversations: {
            ...s.conversations,
            [agentId]: {
              agentId,
              messages: [
                {
                  id: uid("msg"),
                  role: "agent",
                  type: "text",
                  content: `嗨，好久不见！我是${agent.name}，重新认识一下吧～`,
                  createdAt: Date.now(),
                },
              ],
              lastMessage: `嗨，好久不见！`,
              lastTime: nowTimeStr(),
              unread: 0,
            },
          },
        }));
      },

      setStreamingMessage: (agentId, content) =>
        set((s) => ({
          streamingMessages: { ...s.streamingMessages, [agentId]: content },
        })),

      clearStreamingMessage: (agentId) =>
        set((s) => {
          const streamingMessages = { ...s.streamingMessages };
          delete streamingMessages[agentId];
          return { streamingMessages };
        }),

      setStreamingThinking: (agentId, thinking) =>
        set((s) => ({
          streamingThinkings: { ...s.streamingThinkings, [agentId]: thinking },
        })),

      clearStreamingThinking: (agentId) =>
        set((s) => {
          const streamingThinkings = { ...s.streamingThinkings };
          delete streamingThinkings[agentId];
          return { streamingThinkings };
        }),

      setErrorMessage: (agentId, err) =>
        set((s) => ({
          errorMessages: { ...s.errorMessages, [agentId]: err },
        })),

      clearErrorMessage: (agentId) =>
        set((s) => {
          const errorMessages = { ...s.errorMessages };
          delete errorMessages[agentId];
          return { errorMessages };
        }),

      setSearchingWeb: (agentId, v) =>
        set((s) => {
          const searchingWeb = { ...s.searchingWeb };
          if (v) {
            searchingWeb[agentId] = true;
          } else {
            delete searchingWeb[agentId];
          }
          return { searchingWeb };
        }),

      showToast: (msg) => {
        set({ toast: msg });
        setTimeout(() => {
          // 只有当 toast 还是同一条时才清除
          const cur = get().toast;
          if (cur === msg) set({ toast: null });
        }, 1800);
      },
      hideToast: () => set({ toast: null }),

      triggerAgentReply: async (agentId, apiSettings, userNickname, onDelta) => {
        const state = get();
        const agent = state.agents.find((a) => a.id === agentId);
        if (!agent) return;

        const conv = state.conversations[agentId];
        if (!conv) return;

        // 清除之前的错误
        get().clearErrorMessage(agentId);

        // 取最近 N 条作为历史（排除当前用户消息，因为 promptBuilder 会单独传入 userMessage）
        const lastUserMsgIndex = [...conv.messages]
          .reverse()
          .findIndex((m) => m.role === "user");
        const userMessage =
          lastUserMsgIndex >= 0
            ? conv.messages[conv.messages.length - 1 - lastUserMsgIndex].content
            : "你好";

        // 历史窗口：最近 HISTORY_WINDOW 条（不含最后一条用户消息）
        const historyStart = lastUserMsgIndex >= 0
          ? Math.max(0, conv.messages.length - 1 - lastUserMsgIndex - HISTORY_WINDOW)
          : 0;
        const history = lastUserMsgIndex >= 0
          ? conv.messages.slice(historyStart, conv.messages.length - 1 - lastUserMsgIndex)
          : conv.messages.slice(-HISTORY_WINDOW);

        // 设置空的流式消息占位
        get().setStreamingMessage(agentId, "");
        get().setStreamingThinking(agentId, "");

        // 联网判断：若用户消息需要联网，先做实时搜索
        let webSearchResult: string | undefined;
        let webSearched = false;
        if (shouldSearch(userMessage)) {
          get().setSearchingWeb(agentId, true);
          try {
            const search = await webSearch(userMessage);
            if (search) {
              webSearchResult = search.raw;
              webSearched = true;
            } else {
              // 联网不可用，告知 AI
              webSearchResult = "（当前联网检索不可用，请基于已有知识回答，不要编造时效性信息）";
            }
          } catch (e) {
            webSearchResult = "（当前联网检索不可用，请基于已有知识回答，不要编造时效性信息）";
          } finally {
            get().setSearchingWeb(agentId, false);
          }
        }

        // 当前时间（注入 system prompt）
        const now = new Date();
        const weekday = ["日", "一", "二", "三", "四", "五", "六"][now.getDay()];
        const currentTime = `${now.getFullYear()}-${(now.getMonth() + 1)
          .toString()
          .padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")} 星期${weekday} ${now
          .getHours()
          .toString()
          .padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

        try {
          const result = await chatWithAgent(
            apiSettings,
            {
              agent,
              userNickname,
              history,
              userMessage,
              webSearchResult,
              currentTime,
            },
            (deltaType, delta, full) => {
              if (deltaType === "reasoning") {
                get().setStreamingThinking(agentId, full);
              } else {
                get().setStreamingMessage(agentId, full);
              }
              if (onDelta) onDelta(delta, full);
            }
          );

          // 流式完成，写入正式消息
          const replyMsg: Message = {
            id: uid("msg"),
            role: "agent",
            type: "text",
            content: result.content,
            thinking: result.reasoning || undefined,
            webSearched,
            createdAt: Date.now(),
          };
          set((s) => {
            const c = s.conversations[agentId];
            if (!c) return s;
            const updated: Conversation = {
              ...c,
              messages: [...c.messages, replyMsg],
              lastMessage: result.content,
              lastTime: nowTimeStr(),
            };
            const streamingMessages = { ...s.streamingMessages };
            delete streamingMessages[agentId];
            const streamingThinkings = { ...s.streamingThinkings };
            delete streamingThinkings[agentId];
            return {
              conversations: { ...s.conversations, [agentId]: updated },
              streamingMessages,
              streamingThinkings,
            };
          });
        } catch (err) {
          // 出错时清除流式消息，设置错误状态
          get().clearStreamingMessage(agentId);
          get().clearStreamingThinking(agentId);
          get().setErrorMessage(agentId, (err as Error).message);
        }
      },

      markRead: (agentId) =>
        set((s) => {
          const conv = s.conversations[agentId];
          if (!conv || conv.unread === 0) return s;
          return {
            conversations: {
              ...s.conversations,
              [agentId]: { ...conv, unread: 0 },
            },
          };
        }),

      toggleLike: (momentId) =>
        set((s) => ({
          moments: s.moments.map((m) =>
            m.id === momentId
              ? {
                  ...m,
                  liked: !m.liked,
                  likes: m.liked ? m.likes - 1 : m.likes + 1,
                }
              : m
          ),
        })),

      addMoment: (m) =>
        set((s) => ({
          moments: [
            {
              ...m,
              id: uid("moment"),
              likes: 0,
              liked: false,
              comments: 0,
            },
            ...s.moments,
          ],
        })),

      resetAll: () => set({ ...initialState, streamingMessages: {}, streamingThinkings: {}, errorMessages: {}, searchingWeb: {}, toast: null }),
    }),
    {
      name: "soulchat-state",
      version: 2,
      partialize: (state) => {
        // 持久化时排除流式消息、思考过程、错误状态、联网状态和 toast
        const { streamingMessages, streamingThinkings, errorMessages, searchingWeb, toast, ...persisted } = state;
        return persisted;
      },
    }
  )
);
