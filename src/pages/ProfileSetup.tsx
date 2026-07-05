import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "@/components/Icon";
import { useAppStore } from "@/store/useAppStore";
import { DEFAULT_USER_AVATAR } from "@/services/mockData";
import type { Gender } from "@/services/types";
import { cn } from "@/lib/utils";

const GENDERS: { label: string; value: Gender }[] = [
  { label: "男", value: "male" },
  { label: "女", value: "female" },
  { label: "其他", value: "other" },
];

/** 完善信息页：引导用户填写 AI 称呼、性别、年龄、生日、头像 */
export default function ProfileSetup() {
  const navigate = useNavigate();
  const setProfile = useAppStore((s) => s.setProfile);
  const showToast = useAppStore((s) => s.showToast);

  function randomUserAvatar(): string {
    const seed = Math.random().toString(36).slice(2, 10);
    return `https://api.dicebear.com/7.x/notionists/svg?seed=${seed}&backgroundColor=c0aede,d1d4f9,ffd5dc,ffdfbf,b5eadf,d0bfff`;
  }

  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [age, setAge] = useState("");
  const [birthday, setBirthday] = useState("");
  const [avatar, setAvatar] = useState(DEFAULT_USER_AVATAR);
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit() {
    if (!nickname.trim()) return;
    setSubmitting(true);
    setTimeout(() => {
      setProfile({
        nickname: nickname.trim(),
        avatar,
        gender,
        age: Number(age) || 0,
        birthday,
        createdAt: Date.now(),
      });
      navigate("/app/moments", { replace: true });
    }, 800);
  }

  return (
    <div className="relative h-full overflow-y-auto no-scrollbar bg-surface text-on-surface">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 bg-surface/80 glass-bar h-[56px] flex items-center px-margin-page border-b-[0.5px] border-outline-variant/30">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 flex items-center justify-start text-primary press-scale"
        >
          <Icon name="arrow_back_ios" size={22} />
        </button>
        <div className="flex-1 text-center">
          <h1 className="text-headline-sm font-headline-sm text-on-surface">完善信息</h1>
        </div>
        <div className="w-10" />
      </header>

      <main className="px-margin-page pt-stack-lg pb-safe-area-bottom max-w-md mx-auto w-full">
        {/* 大标题 */}
        <div className="mb-stack-lg">
          <h2 className="text-display-lg font-display-lg text-on-surface leading-tight mb-2">
            让我们更好的了解您
          </h2>
          <p className="text-body-lg font-body-lg text-on-surface-variant">
            为了提供更精准的 AI 陪伴，请完善您的基础资料。
          </p>
        </div>

        {/* 玻璃表单卡片 */}
        <div className="glass-card rounded-2xl p-5 shadow-ios-soft space-y-6">
          {/* 头像 */}
          <div className="flex flex-col items-center mb-4">
            <button
              type="button"
              onClick={() => setAvatar(randomUserAvatar())}
              className="relative group cursor-pointer press-scale"
              title="点击换一个头像"
            >
              <div className="w-24 h-24 rounded-full bg-surface-container-high overflow-hidden flex items-center justify-center border-2 border-white shadow-sm">
                <img src={avatar} alt="头像" className="w-full h-full object-cover" />
              </div>
              <div className="absolute bottom-0 right-0 bg-primary w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm">
                <Icon name="refresh" size={18} fill />
              </div>
            </button>
            <span className="mt-3 text-caption font-label-bold text-primary">点击换一个头像</span>
          </div>

          {/* AI 称呼 */}
          <div className="space-y-2">
            <label className="text-caption font-label-bold text-on-surface-variant px-1">
              AI 对你的称呼
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="希望 AI 对你的称呼"
              className="w-full bg-surface-container-low border-none rounded-xl h-14 px-4 text-body-lg font-body-lg placeholder:text-outline/50 focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* 性别 */}
          <div className="space-y-2">
            <label className="text-caption font-label-bold text-on-surface-variant px-1">
              性别
            </label>
            <div className="segmented-control flex h-10 w-full">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  onClick={() => setGender(g.value)}
                  className={cn(
                    "segmented-item flex-1 rounded-[8px] text-body-md font-label-bold transition-all",
                    gender === g.value
                      ? "active text-on-surface"
                      : "text-on-surface-variant"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* 年龄 + 生日 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-caption font-label-bold text-on-surface-variant px-1">
                年龄
              </label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="24"
                className="w-full bg-surface-container-low border-none rounded-xl h-14 px-4 text-body-lg font-body-lg placeholder:text-outline/50 focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-2">
              <label className="text-caption font-label-bold text-on-surface-variant px-1">
                生日
              </label>
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="w-full bg-surface-container-low border-none rounded-xl h-14 px-4 text-body-lg font-body-lg text-on-surface focus:ring-2 focus:ring-primary/20 appearance-none"
              />
            </div>
          </div>
        </div>

        {/* 隐私声明 */}
        <div className="mt-8 px-4 flex items-start gap-3">
          <Icon name="verified_user" size={20} className="text-outline mt-0.5" />
          <p className="text-caption text-on-surface-variant">
            SoulChat 将严格保护您的隐私。您的真实信息仅用于优化 AI
            的对话逻辑，不会公开给其他用户。
          </p>
        </div>
      </main>

      {/* 底部固定按钮 */}
      <footer className="sticky bottom-0 bg-surface/80 glass-bar p-margin-page pb-safe-area-bottom border-t-[0.5px] border-outline-variant/30">
        <button
          onClick={handleSubmit}
          disabled={!nickname.trim() || submitting}
          className={cn(
            "w-full bg-primary text-white h-[56px] rounded-2xl text-body-lg font-label-bold shadow-primary-glow press-scale transition-all flex items-center justify-center gap-2",
            (!nickname.trim() || submitting) && "opacity-60"
          )}
        >
          {submitting ? (
            <>
              <Icon name="progress_activity" size={20} className="animate-spin" />
              正在保存...
            </>
          ) : (
            "下一步"
          )}
        </button>
        <p className="text-center mt-4 text-caption text-outline">
          继续即代表您同意{" "}
          <button
            type="button"
            onClick={() => showToast("服务协议内容即将完善")}
            className="text-primary font-semibold underline-offset-2 hover:underline"
          >
            服务协议
          </button>{" "}与{" "}
          <button
            type="button"
            onClick={() => showToast("隐私政策内容即将完善")}
            className="text-primary font-semibold underline-offset-2 hover:underline"
          >
            隐私政策
          </button>
        </p>
      </footer>

      {/* 背景装饰光斑 */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 pointer-events-none opacity-40">
        <div className="absolute top-[-10%] right-[-10%] w-[300px] h-[300px] bg-primary/10 blur-[100px] rounded-full" />
        <div className="absolute bottom-[20%] left-[-10%] w-[250px] h-[250px] bg-secondary/10 blur-[80px] rounded-full" />
      </div>
    </div>
  );
}
