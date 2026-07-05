import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useAppStore } from "@/store/useAppStore";
import { useApiSettingsStore } from "@/store/useApiSettingsStore";
import { DEFAULT_USER_AVATAR } from "@/services/mockData";
import { cn } from "@/lib/utils";

const SETTINGS = [
  { icon: "notifications", label: "通知", value: "已开启", action: "notify" },
  { icon: "palette", label: "外观", value: "浅色", action: "theme" },
  {
    icon: "cloud_sync",
    label: "数据与备份",
    value: "本地存储",
    action: "data",
  },
  { icon: "shield", label: "隐私与安全", action: "privacy" },
  { icon: "language", label: "语言", value: "简体中文", action: "lang" },
  { icon: "help", label: "帮助与反馈", action: "help" },
  { icon: "info", label: "关于 SoulChat", value: "v2.0.0", action: "about" },
];

const GENDERS: { label: string; value: "male" | "female" | "other" }[] = [
  { label: "男", value: "male" },
  { label: "女", value: "female" },
  { label: "其他", value: "other" },
];

function randomUserAvatar(): string {
  const seed = Math.random().toString(36).slice(2, 10);
  return `https://api.dicebear.com/7.x/notionists/svg?seed=${seed}&backgroundColor=c0aede,d1d4f9,ffd5dc,ffdfbf,b5eadf,d0bfff`;
}

/** 我的：个人资料卡片 + 设置列表 + 智能体管理入口 */
export default function Profile() {
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const agents = useAppStore((s) => s.agents);
  const conversations = useAppStore((s) => s.conversations);
  const moments = useAppStore((s) => s.moments);
  const resetAll = useAppStore((s) => s.resetAll);
  const setProfile = useAppStore((s) => s.setProfile);
  const showToast = useAppStore((s) => s.showToast);
  const apiSettings = useApiSettingsStore();
  const resetApiSettings = useApiSettingsStore((s) => s.resetSettings);
  const updateSettings = useApiSettingsStore((s) => s.updateSettings);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // 编辑资料表单
  const [editNickname, setEditNickname] = useState("");
  const [editGender, setEditGender] = useState<"male" | "female" | "other">("male");
  const [editAge, setEditAge] = useState("");
  const [editBirthday, setEditBirthday] = useState("");
  const [editAvatar, setEditAvatar] = useState("");

  function openEdit() {
    if (!profile) return;
    setEditNickname(profile.nickname);
    setEditGender(profile.gender);
    setEditAge(String(profile.age || ""));
    setEditBirthday(profile.birthday || "");
    setEditAvatar(profile.avatar);
    setEditOpen(true);
  }

  function handleSaveProfile() {
    if (!editNickname.trim() || !profile) return;
    setProfile({
      ...profile,
      nickname: editNickname.trim(),
      gender: editGender,
      age: Number(editAge) || 0,
      birthday: editBirthday,
      avatar: editAvatar,
    });
    setEditOpen(false);
    showToast("资料已更新");
  }

  function handleLogout() {
    resetAll();
    resetApiSettings();
    setLogoutOpen(false);
    navigate("/setup", { replace: true });
  }

  function handleExport() {
    const data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      profile,
      agents,
      conversations,
      moments,
      apiSettings: {
        apiKey: apiSettings.apiKey,
        baseUrl: apiSettings.baseUrl,
        model: apiSettings.model,
      },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `soulchat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDataMenuOpen(false);
    showToast("已导出备份文件");
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        if (data.profile !== undefined) {
          useAppStore.setState({
            profile: data.profile ?? null,
            agents: data.agents ?? [],
            conversations: data.conversations ?? {},
            moments: data.moments ?? [],
          });
        }
        if (data.apiSettings) {
          updateSettings(data.apiSettings);
        }
        setImportResult({ ok: true, msg: "导入成功！数据已恢复。" });
        setTimeout(() => {
          setImportResult(null);
          setDataMenuOpen(false);
        }, 1500);
      } catch (err) {
        setImportResult({ ok: false, msg: "导入失败：文件格式不正确" });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleSettingClick(action?: string) {
    if (action === "data") {
      setDataMenuOpen(true);
      return;
    }
    const label = SETTINGS.find((s) => s.action === action)?.label || "该功能";
    showToast(`${label}功能即将推出`);
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-surface text-on-surface pb-[120px]">
      {/* 顶部大标题 */}
      <header className="sticky top-0 z-40 bg-surface/80 glass-bar border-b-[0.5px] border-outline-variant/30 px-margin-page h-[44px] flex items-center justify-between">
        <div className="w-7" />
        <h1 className="text-headline-sm font-headline-sm text-on-surface">我的</h1>
        <div className="w-7" />
      </header>

      <div className="px-margin-page pt-stack-lg">
        <h2 className="text-display-lg font-display-lg text-on-surface">我的</h2>
      </div>

      {/* 个人资料卡片 */}
      <div className="px-margin-page mt-stack-md">
        <button
          onClick={openEdit}
          className="w-full glass-card rounded-2xl p-5 shadow-ios-soft flex items-center gap-4 press-scale text-left"
        >
          <Avatar
            src={profile?.avatar || DEFAULT_USER_AVATAR}
            size={64}
            rounded="full"
            ring
          />
          <div className="flex-1 min-w-0">
            <h3 className="text-headline-md font-headline-md text-on-surface truncate">
              {profile?.nickname || "未设置昵称"}
            </h3>
            <p className="text-caption text-on-surface-variant mt-1">
              {profile
                ? `${profile.gender === "male" ? "男" : profile.gender === "female" ? "女" : "其他"} · ${
                    profile.age || "—"
                  } 岁`
                : "点击完善个人资料"}
            </p>
          </div>
          <Icon name="chevron_right" size={24} className="text-outline" />
        </button>
      </div>

      {/* 智能体管理入口 */}
      <div className="px-margin-page mt-stack-lg">
        <button
          onClick={() => navigate("/app/agents")}
          className="w-full glass-card rounded-2xl p-4 shadow-ios-soft flex items-center gap-3 press-scale text-left"
        >
          <div className="w-11 h-11 rounded-xl bg-primary-container/15 flex items-center justify-center">
            <Icon name="smart_toy" size={24} className="text-primary" fill />
          </div>
          <div className="flex-1">
            <h4 className="text-body-lg font-headline-sm text-on-surface">智能体管理</h4>
            <p className="text-caption text-on-surface-variant mt-0.5">
              共 {agents.length} 个智能体
            </p>
          </div>
          <Icon name="chevron_right" size={24} className="text-outline" />
        </button>
      </div>

      {/* API 设置入口 */}
      <div className="px-margin-page mt-stack-md">
        <button
          onClick={() => navigate("/app/api-settings")}
          className="w-full glass-card rounded-2xl p-4 shadow-ios-soft flex items-center gap-3 press-scale text-left"
        >
          <div className="w-11 h-11 rounded-xl bg-secondary/15 flex items-center justify-center">
            <Icon name="hub" size={24} className="text-secondary" fill />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-body-lg font-headline-sm text-on-surface">API 设置</h4>
            <p className="text-caption text-on-surface-variant mt-0.5 truncate">
              {apiSettings.apiKey ? "已配置 · " + apiSettings.model : "点击配置 DeepSeek API"}
            </p>
          </div>
          <Icon name="chevron_right" size={24} className="text-outline" />
        </button>
      </div>

      {/* 设置列表分组 */}
      <div className="px-margin-page mt-stack-lg">
        <h3 className="text-caption font-label-bold text-on-surface-variant/70 uppercase mb-2 ml-2">
          设置
        </h3>
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/30 overflow-hidden shadow-ios-soft">
          {SETTINGS.map((item, i) => (
            <button
              key={item.label}
              onClick={() => handleSettingClick(item.action)}
              className={`w-full flex items-center justify-between px-4 py-3.5 hover:bg-surface-container-low transition-colors press-scale text-left ${
                i < SETTINGS.length - 1 ? "border-b border-outline-variant/20" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon name={item.icon} size={22} className="text-on-surface-variant" />
                <span className="font-body-lg text-body-lg text-on-surface">{item.label}</span>
              </div>
              <div className="flex items-center gap-1">
                {item.value && (
                  <span className="text-body-md text-outline">{item.value}</span>
                )}
                <Icon name="chevron_right" size={20} className="text-outline" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 退出登录 */}
      <div className="px-margin-page mt-stack-lg">
        <button
          onClick={() => setLogoutOpen(true)}
          className="w-full bg-surface-container-lowest rounded-xl border border-outline-variant/30 py-3.5 text-error font-body-lg press-scale"
        >
          退出登录
        </button>
      </div>

      <p className="text-center text-caption text-outline mt-stack-lg">
        SoulChat 2.0 · Designed by Ethereal Intelligence
      </p>

      {/* 编辑资料弹窗 */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="编辑资料">
        <div className="flex flex-col items-center mb-4">
          <button
            type="button"
            onClick={() => setEditAvatar(randomUserAvatar())}
            className="relative press-scale"
          >
            <div className="w-20 h-20 rounded-full bg-surface-container-high overflow-hidden flex items-center justify-center border-2 border-white shadow-sm">
              <img src={editAvatar} alt="头像" className="w-full h-full object-cover" />
            </div>
            <div className="absolute bottom-0 right-0 bg-primary w-7 h-7 rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm">
              <Icon name="refresh" size={14} fill />
            </div>
          </button>
          <p className="mt-2 text-caption text-outline">点击头像换一个</p>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-caption font-label-bold text-on-surface-variant px-1 block mb-1">
              昵称
            </label>
            <input
              type="text"
              value={editNickname}
              onChange={(e) => setEditNickname(e.target.value)}
              placeholder="希望 AI 对你的称呼"
              className="w-full bg-surface-container-low border-none rounded-xl h-12 px-4 text-body-md font-body-md placeholder:text-outline/50 focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-caption font-label-bold text-on-surface-variant px-1 block mb-1">
              性别
            </label>
            <div className="segmented-control flex h-10 w-full">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setEditGender(g.value)}
                  className={cn(
                    "segmented-item flex-1 rounded-[8px] text-body-md font-label-bold transition-all",
                    editGender === g.value ? "active text-on-surface" : "text-on-surface-variant"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-caption font-label-bold text-on-surface-variant px-1 block mb-1">
                年龄
              </label>
              <input
                type="number"
                value={editAge}
                onChange={(e) => setEditAge(e.target.value)}
                placeholder="24"
                className="w-full bg-surface-container-low border-none rounded-xl h-12 px-4 text-body-md font-body-md placeholder:text-outline/50 focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-caption font-label-bold text-on-surface-variant px-1 block mb-1">
                生日
              </label>
              <input
                type="date"
                value={editBirthday}
                onChange={(e) => setEditBirthday(e.target.value)}
                className="w-full bg-surface-container-low border-none rounded-xl h-12 px-4 text-body-md font-body-md text-on-surface focus:ring-2 focus:ring-primary/20 appearance-none"
              />
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button
            onClick={() => setEditOpen(false)}
            className="flex-1 h-12 rounded-full bg-surface-container-high text-on-surface font-label-bold press-scale"
          >
            取消
          </button>
          <button
            onClick={handleSaveProfile}
            disabled={!editNickname.trim()}
            className={cn(
              "flex-1 h-12 rounded-full bg-primary text-on-primary font-label-bold press-scale transition-opacity",
              !editNickname.trim() && "opacity-50"
            )}
          >
            保存
          </button>
        </div>
      </Modal>

      {/* 退出确认弹窗 */}
      <Modal open={logoutOpen} onClose={() => setLogoutOpen(false)} title="退出登录">
        <div className="flex flex-col items-center text-center py-2">
          <div className="w-16 h-16 rounded-full bg-error-container/30 flex items-center justify-center mb-3">
            <Icon name="logout" size={28} className="text-error" />
          </div>
          <p className="text-body-lg text-on-surface">
            确定要退出登录吗？
          </p>
          <p className="text-caption text-on-surface-variant mt-1 leading-relaxed">
            所有本地数据（个人资料、智能体、对话记录、API 设置）都将被清除，且无法恢复。
          </p>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setLogoutOpen(false)}
            className="flex-1 h-12 rounded-full bg-surface-container-high text-on-surface font-label-bold press-scale"
          >
            取消
          </button>
          <button
            onClick={handleLogout}
            className="flex-1 h-12 rounded-full bg-error text-on-error font-label-bold press-scale"
          >
            确认退出
          </button>
        </div>
      </Modal>

      {/* 数据与备份弹窗 */}
      <Modal open={dataMenuOpen} onClose={() => setDataMenuOpen(false)} title="数据与备份">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImportFile}
        />

        <div className="flex flex-col gap-3">
          <button
            onClick={handleExport}
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors press-scale text-left"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Icon name="download" size={20} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-headline-sm text-headline-sm text-on-surface">导出数据</p>
              <p className="text-caption text-on-surface-variant mt-0.5">
                将所有数据保存为 JSON 备份文件
              </p>
            </div>
            <Icon name="chevron_right" size={20} className="text-outline" />
          </button>

          <button
            onClick={handleImportClick}
            className="w-full flex items-center gap-3 p-4 rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors press-scale text-left"
          >
            <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
              <Icon name="upload" size={20} className="text-secondary" />
            </div>
            <div className="flex-1">
              <p className="font-headline-sm text-headline-sm text-on-surface">导入数据</p>
              <p className="text-caption text-on-surface-variant mt-0.5">
                从备份文件恢复数据（将覆盖当前数据）
              </p>
            </div>
            <Icon name="chevron_right" size={20} className="text-outline" />
          </button>
        </div>

        {importResult && (
          <div
            className={cn(
              "mt-4 p-3 rounded-xl text-caption text-center",
              importResult.ok
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-error-container/30 text-error border border-error/20"
            )}
          >
            {importResult.ok && (
              <Icon name="check_circle" size={16} className="inline mr-1 align-text-bottom" fill />
            )}
            {!importResult.ok && (
              <Icon name="error" size={16} className="inline mr-1 align-text-bottom" />
            )}
            {importResult.msg}
          </div>
        )}

        <p className="text-caption text-outline mt-4 text-center leading-relaxed">
          所有数据仅保存在本地，不会上传到任何服务器。
          <br />
          建议定期导出备份以防数据丢失。
        </p>
      </Modal>
    </div>
  );
}
