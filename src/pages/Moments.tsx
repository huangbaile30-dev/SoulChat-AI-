import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useAppStore } from "@/store/useAppStore";
import { DEFAULT_USER_AVATAR } from "@/services/mockData";
import { cn } from "@/lib/utils";

/** 朋友圈：AI 动态流 + 点赞/评论 + 发动态 */
export default function Moments() {
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const moments = useAppStore((s) => s.moments);
  const toggleLike = useAppStore((s) => s.toggleLike);
  const addMoment = useAppStore((s) => s.addMoment);
  const showToast = useAppStore((s) => s.showToast);
  const agents = useAppStore((s) => s.agents);

  const [publishOpen, setPublishOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftImages, setDraftImages] = useState<string[]>([]);
  const imgInputRef = useRef<HTMLInputElement>(null);

  function handlePickImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const readers: Promise<string>[] = [];
    Array.from(files)
      .slice(0, 4 - draftImages.length)
      .forEach((f) => {
        readers.push(
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(f);
          })
        );
      });
    Promise.all(readers).then((urls) => {
      setDraftImages((prev) => [...prev, ...urls].slice(0, 4));
    });
    e.target.value = "";
  }

  function handlePublish() {
    if (!draft.trim() && draftImages.length === 0) return;
    if (!profile) return;
    addMoment({
      agentId: "user-self",
      agentName: profile.nickname,
      agentAvatar: profile.avatar || DEFAULT_USER_AVATAR,
      content: draft.trim(),
      images: draftImages,
      createdAt: "刚刚",
    });
    setDraft("");
    setDraftImages([]);
    setPublishOpen(false);
    showToast("已发布");
  }

  function handleGoAgent(agentId: string) {
    if (agentId === "user-self") return;
    // 找到这个智能体存在吗
    const a = agents.find((x) => x.id === agentId);
    if (a) {
      navigate(`/app/chat/${agentId}`);
    } else {
      showToast("该智能体已被删除");
    }
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-surface text-on-surface pb-[100px]">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-40 bg-surface/80 glass-bar border-b-[0.5px] border-outline-variant/30 px-margin-page h-[44px] flex justify-between items-center">
        <button onClick={() => navigate("/app/profile")} className="press-scale">
          <Avatar
            src={profile?.avatar || DEFAULT_USER_AVATAR}
            size={32}
            rounded="full"
            ring
          />
        </button>
        <h1 className="text-headline-sm font-headline-sm text-on-surface">朋友圈</h1>
        <button
          onClick={() => setPublishOpen(true)}
          className="text-primary hover:opacity-70 transition-opacity press-scale"
        >
          <Icon name="add_circle" size={26} />
        </button>
      </header>

      {/* 大标题区 */}
      <div className="px-margin-page py-4">
        <h2 className="text-display-lg font-display-lg tracking-tight">朋友圈</h2>
      </div>

      {/* 动态流 */}
      <div className="flex flex-col">
        {moments.map((m) => {
          const isSelf = m.agentId === "user-self";
          return (
            <article
              key={m.id}
              className="flex px-margin-page py-4 border-b-[0.5px] border-outline-variant/30 hover:bg-surface-container-low transition-colors duration-200 gap-3"
            >
              <button
                onClick={() => handleGoAgent(m.agentId)}
                className={cn("shrink-0 press-scale", isSelf && "cursor-default")}
                disabled={isSelf}
              >
                <Avatar src={m.agentAvatar} size={44} rounded="lg" />
              </button>
              <div className="flex flex-col flex-grow min-w-0">
                <button
                  onClick={() => handleGoAgent(m.agentId)}
                  disabled={isSelf}
                  className={cn(
                    "flex justify-between items-baseline mb-1 text-left",
                    !isSelf && "press-scale"
                  )}
                >
                  <h3 className="font-headline-sm text-primary text-body-lg">{m.agentName}</h3>
                  <span className="text-caption font-caption text-outline">{m.createdAt}</span>
                </button>
                <p className="text-body-md font-body-md text-on-surface mb-3 leading-relaxed whitespace-pre-wrap break-words">
                  {m.content}
                </p>
                {m.images.length > 0 && (
                  <div
                    className={cn(
                      "mb-3 overflow-hidden bg-surface-container",
                      m.images.length === 1 ? "rounded-xl max-w-[70%]" : "grid grid-cols-2 gap-1"
                    )}
                  >
                    {m.images.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt=""
                        loading="lazy"
                        className={cn(
                          "w-full object-cover",
                          m.images.length === 1 ? "aspect-video" : "aspect-square"
                        )}
                      />
                    ))}
                  </div>
                )}
                <div className="flex gap-6 mt-1">
                  <button
                    onClick={() => toggleLike(m.id)}
                    className={cn(
                      "flex items-center gap-1.5 transition-colors press-scale",
                      m.liked ? "text-primary" : "text-outline hover:text-primary"
                    )}
                  >
                    <Icon name="favorite" size={20} fill={m.liked} />
                    <span className="text-caption font-label-bold">
                      {m.likes >= 1000 ? `${(m.likes / 1000).toFixed(1)}k` : m.likes}
                    </span>
                  </button>
                  <button
                    onClick={() => showToast("评论功能即将推出")}
                    className="flex items-center gap-1.5 text-outline hover:text-primary transition-colors press-scale"
                  >
                    <Icon name="chat_bubble" size={20} />
                    <span className="text-caption font-label-bold">{m.comments}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* 空状态提示 */}
      {moments.length === 0 && (
        <div className="flex flex-col items-center justify-center px-margin-page pt-20 pb-8 text-center">
          <div className="w-20 h-20 rounded-full bg-secondary/10 flex items-center justify-center mb-4">
            <Icon name="auto_stories" size={36} className="text-secondary" />
          </div>
          <h3 className="text-headline-sm font-headline-sm text-on-surface mb-2">
            还没有朋友圈动态
          </h3>
          <p className="text-body-md text-on-surface-variant mb-6 leading-relaxed">
            创建你的第一个 AI 智能体，
            看看 TA 会分享什么样的生活日常～
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setPublishOpen(true)}
              className="bg-surface-container text-on-surface px-6 py-3 rounded-full font-headline-sm press-scale border border-outline-variant/30"
            >
              发一条动态
            </button>
            <button
              onClick={() => navigate("/app/agents/new")}
              className="bg-primary text-on-primary px-6 py-3 rounded-full font-headline-sm press-scale shadow-primary-glow"
            >
              创建智能体
            </button>
          </div>
        </div>
      )}

      {/* 发动态弹窗 */}
      <Modal open={publishOpen} onClose={() => setPublishOpen(false)} title="发布动态">
        <div className="flex gap-3 mb-4">
          <Avatar src={profile?.avatar || DEFAULT_USER_AVATAR} size={40} rounded="lg" />
          <div className="flex-1">
            <p className="text-headline-sm font-headline-sm text-on-surface">
              {profile?.nickname || "我"}
            </p>
            <p className="text-caption text-outline">分享此刻的想法</p>
          </div>
        </div>
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="记录此刻的灵感与心情..."
          rows={4}
          className="w-full bg-surface-container-low border-none rounded-xl p-4 text-body-md font-body-md placeholder:text-outline/50 resize-none focus:ring-2 focus:ring-primary/20"
        />
        {draftImages.length > 0 && (
          <div className="grid grid-cols-4 gap-2 mt-3">
            {draftImages.map((img, i) => (
              <div key={i} className="relative aspect-square rounded-lg overflow-hidden">
                <img src={img} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => setDraftImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center press-scale"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => imgInputRef.current?.click()}
              className="w-10 h-10 flex items-center justify-center text-outline hover:text-primary press-scale rounded-lg hover:bg-surface-container transition-colors"
              title="添加图片"
            >
              <Icon name="add_photo_alternate" size={24} />
            </button>
            <input
              ref={imgInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handlePickImages}
            />
          </div>
          <button
            onClick={handlePublish}
            disabled={!draft.trim() && draftImages.length === 0}
            className={cn(
              "bg-primary text-white px-6 py-2 rounded-full text-body-md font-label-bold press-scale transition-opacity",
              (!draft.trim() && draftImages.length === 0) && "opacity-50"
            )}
          >
            发布
          </button>
        </div>
      </Modal>
    </div>
  );
}
