import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { useAppStore } from "@/store/useAppStore";
import type { Personality } from "@/services/types";
import { cn } from "@/lib/utils";

const PERSONALITIES: {
  value: Personality;
  label: string;
  desc: string;
  icon: string;
  color: string;
}[] = [
  {
    value: "cold_rational",
    label: "高冷理性",
    desc: "冷静犀利，话不多但一针见血",
    icon: "psychology",
    color: "text-primary",
  },
  {
    value: "easygoing",
    label: "感性随和",
    desc: "温柔耐心，是个很好的倾听者",
    icon: "auto_awesome",
    color: "text-tertiary-container",
  },
  {
    value: "abstract_humorous",
    label: "抽象幽默",
    desc: "脑回路清奇，专治不开心",
    icon: "palette",
    color: "text-secondary",
  },
  {
    value: "custom",
    label: "自定义",
    desc: "调校专属的对话风格",
    icon: "more_horiz",
    color: "text-outline",
  },
];

/** 创建/编辑智能体表单（复用同一组件） */
export default function AgentForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const agents = useAppStore((s) => s.agents);
  const addAgent = useAppStore((s) => s.addAgent);
  const updateAgent = useAppStore((s) => s.updateAgent);
  const showToast = useAppStore((s) => s.showToast);

  const editing = isEdit ? agents.find((a) => a.id === id) : undefined;

  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [bio, setBio] = useState("");
  const [personality, setPersonality] = useState<Personality>("cold_rational");
  const [avatar, setAvatar] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setAlias(editing.alias || "");
      setBio(editing.bio || "");
      setPersonality(editing.personality);
      setAvatar(editing.avatar);
    } else {
      // 默认头像（DiceBear 随机机器人头像）
      const seed = Math.random().toString(36).slice(2, 10);
      setAvatar(
        `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=007aff,005bc1,6664e4,4c4aca`
      );
    }
  }, [editing]);

  function randomAvatar(): string {
    const seed = Math.random().toString(36).slice(2, 10);
    return `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=007aff,005bc1,6664e4,4c4aca,ff6b6b,ffa94d,51cf66`;
  }

  function handleSubmit() {
    if (!name.trim()) return;
    setSubmitting(true);
    setTimeout(() => {
      const data = {
        name: name.trim(),
        alias: alias.trim() || null,
        bio: bio.trim(),
        avatar,
        personality,
        online: editing?.online ?? true,
      };
      if (isEdit && id) {
        updateAgent(id, data);
        navigate("/app/agents", { replace: true });
      } else {
        addAgent(data);
        navigate("/app/agents", { replace: true });
      }
    }, 600);
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-surface-container-low text-on-surface flex flex-col">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 bg-surface/80 glass-bar border-b-[0.5px] border-outline-variant/30 h-[44px] flex justify-between items-center px-margin-page">
        <button
          onClick={() => navigate("/app/agents")}
          className="text-primary flex items-center press-scale"
        >
          <Icon name="chevron_left" size={24} />
          <span className="font-body-lg text-body-lg">取消</span>
        </button>
        <h1 className="text-headline-md font-headline-md font-semibold text-on-surface">
          {isEdit ? "编辑智能体" : "创建智能体"}
        </h1>
        <div className="w-16" />
      </header>

      <main className="flex-1 px-margin-page pt-stack-lg pb-[120px] flex flex-col gap-stack-lg">
        {/* 头像区 */}
        <section className="flex flex-col items-center gap-stack-sm">
          <button
            type="button"
            onClick={() => setAvatar(randomAvatar())}
            className="relative group cursor-pointer press-scale"
            title="点击换一个头像"
          >
            <div className="w-24 h-24 rounded-full overflow-hidden bg-surface-container-highest border border-outline-variant/30 flex items-center justify-center shadow-sm">
              {avatar && <img src={avatar} alt="头像" className="w-full h-full object-cover" />}
            </div>
            <div className="absolute bottom-0 right-0 bg-primary p-1.5 rounded-full border-2 border-white shadow-md">
              <Icon name="refresh" size={16} fill className="text-white" />
            </div>
          </button>
          <p className="text-caption font-caption text-outline">点击头像随机换一个</p>
        </section>

        {/* 基础信息 */}
        <section>
          <h2 className="text-caption font-label-bold text-on-surface-variant/70 uppercase mb-2 ml-2">
            基础信息
          </h2>
          <div className="bg-surface rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
            <div className="flex items-center px-4 py-3 border-b border-outline-variant/20">
              <label className="font-body-md text-body-md w-20 shrink-0">名称</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                placeholder="输入智能体名称"
                className="bg-transparent border-none p-0 flex-1 font-body-md text-body-md placeholder:text-outline/50"
              />
            </div>
            <div className="flex items-center px-4 py-3 border-b border-outline-variant/20">
              <label className="font-body-md text-body-md w-20 shrink-0">备注名</label>
              <input
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                type="text"
                placeholder="仅自己可见"
                className="bg-transparent border-none p-0 flex-1 font-body-md text-body-md placeholder:text-outline/50"
              />
            </div>
            <div className="flex items-start px-4 py-3">
              <label className="font-body-md text-body-md w-20 shrink-0 pt-1">简介</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="简单描述一下它的功能..."
                rows={2}
                className="bg-transparent border-none p-0 flex-1 font-body-md text-body-md placeholder:text-outline/50 resize-none"
              />
            </div>
          </div>
        </section>

        {/* 人格倾向 */}
        <section>
          <h2 className="text-caption font-label-bold text-on-surface-variant/70 uppercase mb-2 ml-2">
            人格倾向
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {PERSONALITIES.map((p) => {
              const selected = personality === p.value;
              return (
                <button
                  key={p.value}
                  onClick={() => setPersonality(p.value)}
                  className={cn(
                    "bg-surface p-4 rounded-xl border-2 flex flex-col gap-2 text-left transition-all press-scale",
                    selected ? "border-primary" : "border-transparent hover:border-outline-variant/50"
                  )}
                >
                  <div className="flex justify-between items-center w-full">
                    <Icon name={p.icon} size={24} className={p.color} fill={selected} />
                    {selected && (
                      <Icon name="check_circle" size={20} className="text-primary" fill />
                    )}
                  </div>
                  <div>
                    <p className="font-headline-sm text-headline-sm text-on-surface">
                      {p.label}
                    </p>
                    <p className="font-caption text-caption text-outline mt-0.5">{p.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 高级配置 */}
        <section>
          <div className="bg-surface rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
            <button
              onClick={() => showToast("高级配置即将推出，敬请期待")}
              className="w-full flex items-center justify-between px-4 py-4 hover:bg-surface-container-low transition-colors press-scale"
            >
              <div className="flex items-center gap-3">
                <Icon name="settings" size={22} className="text-on-surface-variant" />
                <span className="font-body-lg text-body-lg">高级配置</span>
              </div>
              <Icon name="chevron_right" size={22} className="text-outline" />
            </button>
          </div>
          <p className="mt-2 ml-2 text-caption font-caption text-outline/70">
            您可以配置知识库、联网能力以及响应速度。
          </p>
        </section>
      </main>

      {/* 底部确认按钮 */}
      <div className="sticky bottom-0 bg-surface/80 glass-bar border-t-[0.5px] border-outline-variant/30 pb-safe-area-bottom pt-4 px-margin-page">
        <button
          onClick={handleSubmit}
          disabled={!name.trim() || submitting}
          className={cn(
            "w-full bg-primary text-on-primary font-headline-sm text-headline-sm py-4 rounded-full shadow-primary-glow press-scale transition-opacity",
            (!name.trim() || submitting) && "opacity-60"
          )}
        >
          {submitting
            ? "保存中..."
            : isEdit
            ? "保存修改"
            : "确认创建"}
        </button>
      </div>
    </div>
  );
}
