// SoulChat 核心数据类型定义

export type Gender = "male" | "female" | "other";

export interface UserProfile {
  nickname: string; // AI 对用户的称呼
  avatar: string; // 头像 URL
  gender: Gender;
  age: number;
  birthday: string; // YYYY-MM-DD
  createdAt: number;
}

// 人格类型
export type Personality =
  | "cold_rational" // 高冷理性
  | "easygoing" // 感性随和
  | "abstract_humorous" // 抽象幽默
  | "custom"; // 自定义

export interface Agent {
  id: string;
  name: string; // 智能体名称
  alias?: string; // 备注名
  bio?: string; // 简介
  avatar: string; // 头像 URL
  personality: Personality;
  online: boolean;
  createdAt: number;
}

export type MessageRole = "user" | "agent";
export type MessageType = "text" | "image";

export interface Message {
  id: string;
  role: MessageRole;
  type: MessageType;
  content: string; // 文本内容或图片 URL
  thinking?: string; // AI 的思考过程（仅 deepseek-reasoner 模型会填充）
  webSearched?: boolean; // 本条回复是否使用了联网检索结果
  createdAt: number;
}

export interface Conversation {
  agentId: string;
  messages: Message[];
  lastMessage: string; // 列表预览
  lastTime: string; // 显示用时间字符串
  unread: number;
}

export interface Moment {
  id: string;
  agentId: string;
  agentName: string;
  agentAvatar: string;
  content: string;
  images: string[];
  likes: number;
  liked: boolean;
  comments: number;
  createdAt: string; // 显示用时间字符串
}

// localStorage 持久化的应用状态
export interface PersistedState {
  profile: UserProfile | null;
  agents: Agent[];
  conversations: Record<string, Conversation>;
  moments: Moment[];
  onboarded: boolean; // 是否已完成启动页过渡
}
