import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useAppStore } from "@/store/useAppStore";
import { useApiSettingsStore } from "@/store/useApiSettingsStore";
import { DEFAULT_USER_AVATAR } from "@/services/mockData";
import type { Message } from "@/services/types";
import { cn } from "@/lib/utils";

// 表情包分类
const EMOJI_CATEGORIES: Record<string, string[]> = {
  "😀 笑脸": [
    "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃",
    "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "☺️", "😚",
    "😙", "🥲", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭",
  ],
  "😢 情绪": [
    "🤔", "🤨", "😐", "😑", "😶", "🙄", "😏", "😣", "😥", "😮",
    "🤐", "😯", "😪", "😫", "🥱", "😴", "😌", "😛", "😔", "😕",
    "🙁", "☹️", "😒", "😓", "😢", "😭", "😤", "😠", "😡", "🤬",
  ],
  "👍 手势": [
    "👍", "👎", "👏", "🙌", "👐", "🤝", "🙏", "✌️", "🤞", "🤟",
    "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "👋", "🤚",
    "🖐️", "✋", "🖖", "👌", "🤌", "🤏", "👃", "👂", "👁️", "👀",
  ],
  "❤️ 符号": [
    "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔",
    "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "♥️",
    "🔥", "⭐", "🌟", "✨", "💫", "💥", "💯", "💢", "💨", "💦",
  ],
  "🐱 动物": [
    "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯",
    "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🐤", "🦆",
    "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋",
  ],
  "🍔 食物": [
    "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈",
    "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦",
    "🍕", "🍔", "🍟", "🌭", "🍿", "🥓", "🥚", "🍳", "🥞", "🧇",
  ],
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
}

function shouldShowTime(prev: Message | undefined, curr: Message): boolean {
  if (!prev) return true;
  return curr.createdAt - prev.createdAt > 5 * 60 * 1000;
}

/** 聊天详情：双向对话 + 流式打字效果 + 自适应输入框 */
export default function ChatDetail() {
  const { agentId = "" } = useParams();
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const agents = useAppStore((s) => s.agents);
  const conversations = useAppStore((s) => s.conversations);
  const streamingMessages = useAppStore((s) => s.streamingMessages);
  const streamingThinkings = useAppStore((s) => s.streamingThinkings);
  const errorMessages = useAppStore((s) => s.errorMessages);
  const searchingWeb = useAppStore((s) => s.searchingWeb);
  const sendMessage = useAppStore((s) => s.sendMessage);
  const triggerAgentReply = useAppStore((s) => s.triggerAgentReply);
  const clearErrorMessage = useAppStore((s) => s.clearErrorMessage);
  const clearConversation = useAppStore((s) => s.clearConversation);
  const showToast = useAppStore((s) => s.showToast);
  const apiSettings = useApiSettingsStore();

  const agent = agents.find((a) => a.id === agentId);
  const conv = conversations[agentId];
  const streamingText = streamingMessages[agentId];
  const streamingThinking = streamingThinkings[agentId];
  const errorText = errorMessages[agentId];
  const isSearching = !!searchingWeb[agentId];
  const isStreaming = streamingText !== undefined;
  const hasError = errorText !== undefined;

  const [input, setInput] = useState("");
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  // 记录本次回复是否使用了联网（流式期间一直保持 true，结束后清空）
  const [currentReplyUsedWeb, setCurrentReplyUsedWeb] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null); // SpeechRecognition 实例

  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  useEffect(() => {
    if (isStreaming || conv?.messages.length) {
      scrollToBottom(false);
    }
  }, [conv?.messages.length, streamingText?.length, streamingThinking?.length, isStreaming, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 100);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 128)}px`;
  }, [input]);

  // 监听联网状态：开始联网时标记，流式结束后清空
  useEffect(() => {
    if (isSearching) {
      setCurrentReplyUsedWeb(true);
    }
  }, [isSearching]);

  useEffect(() => {
    if (!isStreaming && !isSearching) {
      setCurrentReplyUsedWeb(false);
    }
  }, [isStreaming, isSearching]);

  if (!agent) {
    return (
      <div className="h-full flex items-center justify-center text-on-surface-variant px-8 text-center">
        <div>
          <Icon name="error_outline" size={48} className="text-outline mx-auto mb-3" />
          <p>未找到该智能体</p>
        </div>
      </div>
    );
  }

  const hasApiKey = !!apiSettings.apiKey;

  function handleSend() {
    const text = input.trim();
    if (!text || isStreaming) return;
    if (!hasApiKey) {
      alert("请先在「我的 → API 设置」中配置 DeepSeek API Key");
      navigate("/app/api-settings");
      return;
    }
    clearErrorMessage(agentId);
    sendMessage(agentId, text);
    setInput("");
    triggerAgentReply(
      agentId,
      { apiKey: apiSettings.apiKey, baseUrl: apiSettings.baseUrl, model: apiSettings.model },
      profile?.nickname
    );
  }

  function handleRetry() {
    clearErrorMessage(agentId);
    triggerAgentReply(
      agentId,
      { apiKey: apiSettings.apiKey, baseUrl: apiSettings.baseUrl, model: apiSettings.model },
      profile?.nickname
    );
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // 插入表情到输入框光标位置
  function insertEmoji(emoji: string) {
    const ta = textareaRef.current;
    if (!ta) {
      setInput(input + emoji);
      return;
    }
    const start = ta.selectionStart ?? input.length;
    const end = ta.selectionEnd ?? input.length;
    const newText = input.slice(0, start) + emoji + input.slice(end);
    setInput(newText);
    // 恢复光标位置
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + emoji.length;
      ta.setSelectionRange(pos, pos);
    });
  }

  // 切换录音
  async function toggleRecord() {
    if (isRecording) {
      stopRecord();
      return;
    }
    // 优先使用浏览器原生 SpeechRecognition 做语音转文字
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      startSpeechRecognition(SR);
    } else {
      // 不支持语音识别，尝试 MediaRecorder 录音
      startMediaRecord();
    }
  }

  function startSpeechRecognition(SR: any) {
    try {
      const rec = new SR();
      rec.lang = "zh-CN";
      rec.continuous = true;
      rec.interimResults = true;
      recognitionRef.current = rec;
      let finalText = "";
      rec.onresult = (e: any) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const transcript = e.results[i][0].transcript;
          if (e.results[i].isFinal) {
            finalText += transcript;
          } else {
            interim += transcript;
          }
        }
        // 显示在输入框
        setInput((finalText + interim).trim());
      };
      rec.onerror = (e: any) => {
        console.error("语音识别错误:", e.error);
        stopRecord();
        if (e.error === "not-allowed") {
          alert("请允许使用麦克风权限");
        }
      };
      rec.onend = () => {
        setIsRecording(false);
        setRecordSeconds(0);
        if (recordTimerRef.current) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
      };
      rec.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (e) {
      console.error("启动语音识别失败:", e);
      alert("语音识别启动失败，请检查麦克风权限");
    }
  }

  async function startMediaRecord() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      audioChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (e) {
      console.error("录音失败:", e);
      alert("无法访问麦克风，请检查权限");
    }
  }

  function stopRecord() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
      mediaRecorderRef.current = null;
    }
    setIsRecording(false);
    setRecordSeconds(0);
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      stopRecord();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="h-full flex flex-col bg-surface-container-low text-on-surface">
      {/* 顶部导航 */}
      <header className="flex-shrink-0 z-50 glass-bar bg-surface/80 border-b-[0.5px] border-outline-variant/30 h-[88px] flex flex-col justify-end pb-2">
        <div className="flex items-center px-4 h-12">
          <button
            onClick={() => navigate("/app/messages")}
            className="flex items-center text-primary transition-transform press-scale"
          >
            <Icon name="chevron_left" size={28} />
            <span className="font-body-lg text-body-lg ml-[-4px]">消息</span>
          </button>
          <div className="flex-1 flex flex-col items-center justify-center">
            <h1 className="font-headline-sm text-headline-sm text-on-surface leading-tight">
              {agent.name}
            </h1>
            <div className="flex items-center gap-1">
              <div
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  hasApiKey ? "bg-green-500 animate-pulse" : "bg-amber-500"
                )}
              />
              <span className="font-caption text-caption text-on-surface-variant">
                {hasApiKey ? "在线" : "未配置 API"}
              </span>
            </div>
          </div>
          <button
            onClick={() => setShowMoreMenu(true)}
            className="text-on-surface-variant transition-transform press-scale"
          >
            <Icon name="more_horiz" size={24} />
          </button>
        </div>
      </header>

      {/* 聊天区 */}
      <main
        ref={scrollRef}
        className="flex-1 overflow-y-auto no-scrollbar px-margin-page flex flex-col gap-gutter-list pt-4 pb-6 relative"
      >
        {/* 时间分隔 */}
        <div className="flex justify-center my-2">
          <span className="bg-outline-variant/20 text-on-surface-variant font-caption text-[11px] px-2 py-0.5 rounded-full">
            今天
          </span>
        </div>

        {conv?.messages.map((m, i) => (
          <div key={m.id}>
            {shouldShowTime(conv.messages[i - 1], m) && (
              <div className="flex justify-center my-3">
                <span className="bg-outline-variant/20 text-on-surface-variant font-caption text-[11px] px-2 py-0.5 rounded-full">
                  {formatTime(m.createdAt)}
                </span>
              </div>
            )}
            <MessageBubble message={m} agentAvatar={agent.avatar} userAvatar={profile?.avatar} />
          </div>
        ))}

        {/* 联网检索中提示 */}
        {isSearching && (
          <div className="flex items-center gap-2 self-start max-w-[80%] animate-fade-in">
            <Icon name="language" size={16} className="text-primary" />
            <div className="bg-secondary-container/40 text-secondary px-3 py-1.5 rounded-full text-caption font-caption flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
              正在联网检索...
            </div>
          </div>
        )}

        {/* 流式回复消息（正在生成中） */}
        {isStreaming && (
          <div className="flex items-start gap-3 max-w-[80%] animate-fade-in">
            <Avatar src={agent.avatar} size={40} rounded="xl" />
            <div className="flex flex-col gap-2 flex-1">
              {/* 思考过程（深度思考模式） */}
              {streamingThinking && (
                <details
                  open
                  className="bg-surface-container-low rounded-2xl rounded-tl-none border border-outline-variant/20 overflow-hidden"
                >
                  <summary className="px-3 py-2 flex items-center gap-2 cursor-pointer text-on-surface-variant hover:text-on-surface transition-colors select-none">
                    <Icon name="psychology" size={16} />
                    <span className="font-label-bold text-caption">思考过程</span>
                    <span className="text-[10px] opacity-50">({streamingThinking.length})</span>
                    <span className="ml-auto text-caption animate-pulse">●</span>
                  </summary>
                  <div className="px-3 pb-3 pt-1 text-caption text-on-surface-variant whitespace-pre-wrap leading-relaxed font-caption">
                    {streamingThinking}
                  </div>
                </details>
              )}
              {/* 正式回复内容 */}
              {streamingText && (
                <div className="bg-surface-container-highest text-on-surface p-3 px-4 rounded-2xl rounded-tl-none shadow-ios-soft">
                  <p className="font-body-md text-body-md leading-relaxed whitespace-pre-wrap">
                    {streamingText}
                    <span className="inline-block w-2 h-4 bg-outline/50 ml-0.5 align-text-bottom animate-pulse" />
                  </p>
                </div>
              )}
              {/* 本次回复使用了联网 */}
              {(currentReplyUsedWeb || isSearching) && streamingText && (
                <div className="flex items-center gap-1 text-on-surface-variant text-[10px] font-caption opacity-70">
                  <Icon name="language" size={10} />
                  <span>本次回复已联网</span>
                </div>
              )}
            </div>
          </div>
        )}
        {/* 错误提示 + 重试按钮 */}
        {hasError && (
          <div className="flex flex-col items-center justify-center my-4 animate-fade-in">
            <div className="bg-error-container/40 text-error px-4 py-3 rounded-xl max-w-[85%] text-center border border-error/20">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Icon name="error" size={18} />
                <span className="font-label-bold text-body-md">发送失败</span>
              </div>
              <p className="text-caption opacity-80">{errorText}</p>
            </div>
            <div className="flex gap-3 mt-3">
              <button
                onClick={handleRetry}
                className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary text-on-primary font-label-bold press-scale shadow-primary-glow"
              >
                <Icon name="refresh" size={16} />
                重新发送
              </button>
              <button
                onClick={() => clearErrorMessage(agentId)}
                className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-surface-container text-on-surface font-label-bold press-scale border border-outline-variant/30"
              >
                关闭
              </button>
            </div>
          </div>
        )}

        {/* 未配置 API 提示卡 */}
        {!hasApiKey && !isStreaming && conv?.messages.length === 0 && (
          <div className="mx-auto mt-8 max-w-[80%] glass-card p-5 rounded-2xl text-center">
            <Icon name="hub" size={36} className="text-secondary mb-3" />
            <h3 className="text-headline-sm font-headline-sm text-on-surface mb-2">
              配置 API 开始对话
            </h3>
            <p className="text-body-md text-on-surface-variant mb-4">
              在设置中填入你的 DeepSeek API Key，即可与 {agent.name} 畅聊。
            </p>
            <button
              onClick={() => navigate("/app/api-settings")}
              className="bg-primary text-on-primary px-6 py-2.5 rounded-full font-label-bold press-scale"
            >
              去配置
            </button>
          </div>
        )}

        {/* 滚动到底部按钮 */}
        {showScrollBtn && (
          <button
            onClick={() => scrollToBottom(true)}
            className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-surface-container-lowest shadow-ios-soft border border-outline-variant/30 flex items-center justify-center text-primary press-scale animate-fade-in z-10"
          >
            <Icon name="expand_more" size={24} />
          </button>
        )}
      </main>

      {/* 输入栏 */}
      <footer className="flex-shrink-0 z-50 glass-bar bg-surface/90 border-t-[0.5px] border-outline-variant/30 pb-safe-area-bottom">
        {/* 录音中提示 */}
        {isRecording && (
          <div className="px-4 py-2 flex items-center justify-center gap-2 bg-error-container/30 text-error text-caption animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
            <span>正在录音 {recordSeconds}s</span>
            <span className="opacity-60">· 说完后再次点击麦克风停止</span>
          </div>
        )}
        <div className="px-4 py-2 flex items-end gap-3 min-h-[56px]">
          <button
            onClick={toggleRecord}
            className={cn(
              "mb-1 press-scale transition-colors",
              isRecording ? "text-error" : "text-on-surface-variant"
            )}
            title={isRecording ? "停止录音" : "开始录音"}
          >
            <Icon name={isRecording ? "stop_circle" : "mic"} size={28} />
          </button>
          <div className="flex-1 bg-surface-container-highest rounded-xl border-[0.5px] border-outline-variant/50 min-h-[38px] px-3 py-2 flex items-center">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isRecording
                  ? "正在听你说话..."
                  : isStreaming
                  ? "正在回复中..."
                  : "发送消息..."
              }
              rows={1}
              disabled={isStreaming}
              className="w-full bg-transparent border-none focus:ring-0 p-0 text-body-md font-body-md resize-none max-h-32 leading-tight disabled:opacity-50"
            />
          </div>
          <button
            onClick={() => setShowEmoji(!showEmoji)}
            className={cn(
              "mb-1 press-scale transition-colors",
              showEmoji ? "text-primary" : "text-on-surface-variant"
            )}
            title="表情"
          >
            <Icon
              name={showEmoji ? "sentiment_satisfied" : "add_reaction"}
              size={28}
            />
          </button>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            className={cn(
              "mb-1 press-scale transition-opacity",
              input.trim() && !isStreaming ? "text-primary" : "text-outline/50"
            )}
          >
            <Icon name="send" size={30} fill />
          </button>
        </div>

        {/* 表情包面板 */}
        {showEmoji && (
          <div className="bg-surface-container-lowest border-t-[0.5px] border-outline-variant/30 animate-fade-in">
            <EmojiPicker onSelect={insertEmoji} />
          </div>
        )}
      </footer>

      {/* 更多菜单弹窗 */}
      <Modal open={showMoreMenu} onClose={() => setShowMoreMenu(false)}>
        <div className="flex flex-col gap-0">
          <button
            onClick={() => {
              setShowMoreMenu(false);
              setShowClearConfirm(true);
            }}
            className="w-full flex items-center gap-3 p-4 text-left hover:bg-surface-container-low transition-colors press-scale"
          >
            <div className="w-10 h-10 rounded-full bg-error/10 flex items-center justify-center">
              <Icon name="delete" size={20} className="text-error" />
            </div>
            <div className="flex-1">
              <p className="font-headline-sm text-headline-sm text-on-surface">删除聊天记录</p>
              <p className="text-caption text-on-surface-variant mt-0.5">
                删除后智能体会忘记之前的对话
              </p>
            </div>
          </button>
          <button
            onClick={() => {
              setShowMoreMenu(false);
              showToast("屏蔽功能即将推出");
            }}
            className="w-full flex items-center gap-3 p-4 text-left hover:bg-surface-container-low transition-colors press-scale"
          >
            <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
              <Icon name="block" size={20} className="text-secondary" />
            </div>
            <div className="flex-1">
              <p className="font-headline-sm text-headline-sm text-on-surface">屏蔽智能体</p>
              <p className="text-caption text-on-surface-variant mt-0.5">
                将不再接收该智能体的消息
              </p>
            </div>
          </button>
        </div>
      </Modal>

      {/* 删除确认弹窗 */}
      <Modal open={showClearConfirm} onClose={() => setShowClearConfirm(false)} title="删除聊天记录">
        <div className="flex flex-col items-center text-center py-2">
          <div className="w-16 h-16 rounded-full bg-error-container/30 flex items-center justify-center mb-3">
            <Icon name="delete" size={28} className="text-error" />
          </div>
          <p className="text-body-lg text-on-surface">
            确定要删除所有聊天记录吗？
          </p>
          <p className="text-caption text-on-surface-variant mt-1 leading-relaxed">
            删除后，{agent.name} 将忘记之前的对话内容，你们需要重新认识。
          </p>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setShowClearConfirm(false)}
            className="flex-1 h-12 rounded-full bg-surface-container-high text-on-surface font-label-bold press-scale"
          >
            取消
          </button>
          <button
            onClick={() => {
              clearConversation(agentId);
              setShowClearConfirm(false);
            }}
            className="flex-1 h-12 rounded-full bg-error text-on-error font-label-bold press-scale"
          >
            确认删除
          </button>
        </div>
      </Modal>
    </div>
  );
}

/** 单条消息气泡 */
function MessageBubble({
  message,
  agentAvatar,
  userAvatar,
}: {
  message: Message;
  agentAvatar: string;
  userAvatar?: string;
}) {
  const isUser = message.role === "user";
  const avatarSrc = isUser ? userAvatar || DEFAULT_USER_AVATAR : agentAvatar;
  const [copied, setCopied] = useState(false);
  const [showThinking, setShowThinking] = useState(false);

  async function handleCopy() {
    if (message.type !== "text") return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* noop */
    }
  }

  return (
    <div
      className={cn(
        "flex items-start gap-3 max-w-[80%] animate-fade-in group",
        isUser && "self-end flex-row-reverse"
      )}
      onDoubleClick={handleCopy}
      onContextMenu={(e) => {
        e.preventDefault();
        handleCopy();
      }}
    >
      <Avatar src={avatarSrc} size={40} rounded="xl" />
      <div className={cn("flex flex-col gap-1", isUser && "items-end")}>
        {message.type === "image" ? (
          <div className="rounded-2xl overflow-hidden shadow-ios-soft border-[0.5px] border-outline-variant/30">
            <img
              src={message.content}
              alt="消息图片"
              className="w-64 h-auto aspect-[4/3] object-cover max-w-full"
              loading="lazy"
            />
          </div>
        ) : (
          <>
            {/* 历史消息中的思考过程（折叠显示） */}
            {!isUser && message.thinking && (
              <button
                onClick={() => setShowThinking(!showThinking)}
                className="flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors text-[11px] font-caption"
              >
                <Icon
                  name={showThinking ? "expand_less" : "expand_more"}
                  size={14}
                />
                <Icon name="psychology" size={12} />
                <span>查看思考过程</span>
              </button>
            )}
            {!isUser && message.thinking && showThinking && (
              <div className="bg-surface-container-low rounded-2xl p-3 text-caption text-on-surface-variant whitespace-pre-wrap leading-relaxed font-caption border border-outline-variant/20 max-w-full">
                {message.thinking}
              </div>
            )}
            <div
              className={cn(
                "p-3 px-4 rounded-2xl font-body-md text-body-md leading-relaxed shadow-ios-soft whitespace-pre-wrap break-words transition-all",
                isUser
                  ? "bg-primary text-on-primary rounded-tr-none"
                  : "bg-surface-container-highest text-on-surface rounded-tl-none"
              )}
            >
              {message.content}
            </div>
            {/* 联网标识 */}
            {!isUser && message.webSearched && (
              <div className="flex items-center gap-1 text-on-surface-variant text-[10px] font-caption opacity-70">
                <Icon name="language" size={10} />
                <span>已联网</span>
              </div>
            )}
          </>
        )}
        {copied && (
          <span className="text-caption text-outline animate-fade-in">已复制</span>
        )}
      </div>
    </div>
  );
}

/** 表情选择器：分类标签 + 表情网格 */
function EmojiPicker({ onSelect }: { onSelect: (emoji: string) => void }) {
  const [activeCategory, setActiveCategory] = useState(Object.keys(EMOJI_CATEGORIES)[0]);
  const emojis = EMOJI_CATEGORIES[activeCategory] || [];

  return (
    <div className="h-[260px] flex flex-col">
      {/* 分类标签 */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar px-2 py-2 border-b border-outline-variant/20">
        {Object.keys(EMOJI_CATEGORIES).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-3 py-1.5 rounded-full text-caption whitespace-nowrap transition-colors press-scale",
              activeCategory === cat
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            )}
          >
            {cat}
          </button>
        ))}
      </div>
      {/* 表情网格 */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-2">
        <div className="grid grid-cols-8 gap-1">
          {emojis.map((emoji, i) => (
            <button
              key={i}
              onClick={() => onSelect(emoji)}
              className="aspect-square flex items-center justify-center text-[22px] rounded-lg hover:bg-surface-container transition-colors press-scale"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
