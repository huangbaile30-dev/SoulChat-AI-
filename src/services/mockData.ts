import type { Agent, Conversation, Moment, PersistedState } from "./types";

// DiceBear 头像 API（免费、可靠、SVG 矢量）
const DICEBEAR = "https://api.dicebear.com/7.x";

// 默认用户头像（notionists 风格：人像插画）
export const DEFAULT_USER_AVATAR = `${DICEBEAR}/notionists/svg?seed=SoulChatUser&backgroundColor=c0aede,d1d4f9,ffd5dc,ffdfbf`;

// 预设智能体头像（bottts 风格：机器人）
export const DEFAULT_AGENT_AVATARS: Record<string, string> = {
  nova: `${DICEBEAR}/bottts/svg?seed=nova&backgroundColor=007aff,005bc1`,
  luna: `${DICEBEAR}/bottts/svg?seed=luna&backgroundColor=6664e4,4c4aca`,
  analyst: `${DICEBEAR}/bottts/svg?seed=analyst&backgroundColor=005bc1,0070eb`,
  max: `${DICEBEAR}/bottts/svg?seed=max&backgroundColor=c64f00,9e3d00`,
  echo: `${DICEBEAR}/bottts/svg?seed=echo&backgroundColor=4c4aca,6664e4`,
};

// 5 个初始智能体（仅作为示例骨架，不含预置对话）
export const initialAgents: Agent[] = [];

// 空对话
export const initialConversations: Record<string, Conversation> = {};

// 空朋友圈
export const initialMoments: Moment[] = [];

// 初始状态（空数据，用户从零开始）
export const initialState: PersistedState = {
  profile: null,
  agents: initialAgents,
  conversations: initialConversations,
  moments: initialMoments,
  onboarded: false,
};

// API 设置（单独存储，不混入业务状态）
export interface ApiSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export const DEFAULT_API_SETTINGS: ApiSettings = {
  apiKey: "",
  baseUrl: "https://api.deepseek.com",
  model: "deepseek-chat",
};
