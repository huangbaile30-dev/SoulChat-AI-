import type { ApiSettings } from "./mockData";
import { build_character_prompt, type BuildPromptOptions } from "./promptBuilder";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StreamResult {
  content: string;
  reasoning: string; // 深度思考过程
}

function isReasonerModel(model: string): boolean {
  return model.includes("reasoner") || model.includes("r1");
}

/**
 * 调用 DeepSeek Chat Completions API（非流式）
 */
export async function deepSeekChat(
  settings: ApiSettings,
  messages: ChatMessage[]
): Promise<StreamResult> {
  if (!settings.apiKey) {
    throw new Error("请先在设置中配置 DeepSeek API Key");
  }

  const url = `${settings.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const isReasoner = isReasonerModel(settings.model);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      messages,
      temperature: 0.9,
      max_tokens: 2048,
      stream: false,
      // reasoner 模型不支持 temperature 和 system message
      ...(isReasoner ? { temperature: undefined } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`API 请求失败 (${res.status}): ${errText || res.statusText}`);
  }

  const data = await res.json();
  const msg = data.choices?.[0]?.message ?? {};
  return {
    content: msg.content ?? "",
    reasoning: msg.reasoning_content ?? "",
  };
}

/**
 * 流式调用 DeepSeek API
 * onDelta 回调参数：
 *   - deltaType: 'reasoning' | 'content'
 *   - delta: 增量内容
 *   - fullText: 当前类型累积的完整内容
 */
export async function deepSeekChatStream(
  settings: ApiSettings,
  messages: ChatMessage[],
  onDelta: (deltaType: "reasoning" | "content", delta: string, fullText: string) => void
): Promise<StreamResult> {
  if (!settings.apiKey) {
    throw new Error("请先在设置中配置 DeepSeek API Key");
  }

  const url = `${settings.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const isReasoner = isReasonerModel(settings.model);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      messages,
      temperature: 0.9,
      max_tokens: 2048,
      stream: true,
      // reasoner 模型不支持 system message
      ...(isReasoner ? { temperature: undefined } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`API 请求失败 (${res.status}): ${errText || res.statusText}`);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("无法读取响应流");

  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let content = "";
  let reasoning = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data:")) continue;
      const dataStr = trimmed.slice(5).trim();
      if (dataStr === "[DONE]") continue;

      try {
        const data = JSON.parse(dataStr);
        const delta = data.choices?.[0]?.delta ?? {};
        // deepseek-reasoner 模型会返回 reasoning_content 字段
        if (delta.reasoning_content) {
          reasoning += delta.reasoning_content;
          onDelta("reasoning", delta.reasoning_content, reasoning);
        }
        if (delta.content) {
          content += delta.content;
          onDelta("content", delta.content, content);
        }
      } catch {
        // 解析失败跳过
      }
    }
  }

  if (buffer.trim()) {
    const trimmed = buffer.trim();
    if (trimmed.startsWith("data:") && !trimmed.includes("[DONE]")) {
      try {
        const data = JSON.parse(trimmed.slice(5).trim());
        const delta = data.choices?.[0]?.delta ?? {};
        if (delta.reasoning_content) {
          reasoning += delta.reasoning_content;
          onDelta("reasoning", delta.reasoning_content, reasoning);
        }
        if (delta.content) {
          content += delta.content;
          onDelta("content", delta.content, content);
        }
      } catch {
        // skip
      }
    }
  }

  return { content, reasoning };
}

/**
 * 便捷函数：使用角色 prompt 构建 + 流式对话
 */
export async function chatWithAgent(
  settings: ApiSettings,
  promptOpts: BuildPromptOptions,
  onDelta?: (deltaType: "reasoning" | "content", delta: string, fullText: string) => void
): Promise<StreamResult> {
  // 深度思考模型不支持 system message，把 system 内容合并到第一条 user message
  const isReasoner = isReasonerModel(settings.model);
  const { system, messages } = build_character_prompt(promptOpts);

  const finalMessages: ChatMessage[] = isReasoner && system
    ? [{ role: "user", content: `${system}\n\n---\n\n${messages[0]?.content || "请继续"}` }, ...messages.slice(1).filter(m => m.role !== "system")]
    : messages;

  if (onDelta) {
    return deepSeekChatStream(settings, finalMessages, onDelta);
  }
  return deepSeekChat(settings, finalMessages);
}
