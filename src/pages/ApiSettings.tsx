import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "@/components/Icon";
import { useApiSettingsStore } from "@/store/useApiSettingsStore";
import { DEFAULT_API_SETTINGS } from "@/services/mockData";
import { deepSeekChat } from "@/services/deepseekApi";
import { cn } from "@/lib/utils";

const MODEL_OPTIONS = [
  { value: "deepseek-chat", label: "deepseek-chat（通用对话）" },
  { value: "deepseek-reasoner", label: "deepseek-reasoner（深度思考）" },
];

/** API 设置页：DeepSeek API Key / Base URL / 模型 */
export default function ApiSettings() {
  const navigate = useNavigate();
  const apiSettings = useApiSettingsStore();
  const updateSettings = useApiSettingsStore((s) => s.updateSettings);

  const [apiKey, setApiKey] = useState(apiSettings.apiKey);
  const [baseUrl, setBaseUrl] = useState(apiSettings.baseUrl);
  const [model, setModel] = useState(apiSettings.model);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await deepSeekChat(
        { apiKey, baseUrl, model },
        [{ role: "user", content: "你好，请用一句话介绍你自己。" }]
      );
      const reply = result.content;
      setTestResult({ ok: true, msg: `连接成功！模型回复：${reply.slice(0, 50)}${reply.length > 50 ? "..." : ""}` });
    } catch (e) {
      setTestResult({ ok: false, msg: (e as Error).message });
    } finally {
      setTesting(false);
    }
  }

  function handleSave() {
    setSaving(true);
    updateSettings({ apiKey, baseUrl, model });
    setTimeout(() => {
      setSaving(false);
      navigate("/app/profile");
    }, 500);
  }

  function handleReset() {
    setApiKey("");
    setBaseUrl(DEFAULT_API_SETTINGS.baseUrl);
    setModel(DEFAULT_API_SETTINGS.model);
    setTestResult(null);
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-surface-container-low text-on-surface flex flex-col">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 bg-surface/80 glass-bar border-b-[0.5px] border-outline-variant/30 h-[44px] flex justify-between items-center px-margin-page">
        <button
          onClick={() => navigate("/app/profile")}
          className="text-primary flex items-center press-scale"
        >
          <Icon name="chevron_left" size={24} />
          <span className="font-body-lg text-body-lg">我的</span>
        </button>
        <h1 className="text-headline-md font-headline-md font-semibold text-on-surface">
          API 设置
        </h1>
        <div className="w-16" />
      </header>

      <main className="flex-1 px-margin-page pt-stack-lg pb-[120px] flex flex-col gap-stack-lg">
        {/* 说明 */}
        <div className="flex gap-3 p-4 bg-primary/5 rounded-xl border border-primary/10">
          <Icon name="info" size={22} className="text-primary shrink-0 mt-0.5" />
          <p className="text-body-md text-on-surface-variant leading-relaxed">
            SoulChat 使用 DeepSeek API 进行 AI 对话。请在下方配置您的 API Key。
            您的密钥仅保存在本地，不会上传到任何服务器。
          </p>
        </div>

        {/* API Key */}
        <section>
          <h2 className="text-caption font-label-bold text-on-surface-variant/70 uppercase mb-2 ml-2">
            API 密钥
          </h2>
          <div className="bg-surface rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
            <div className="flex items-center px-4 py-3">
              <label className="font-body-md text-body-md w-24 shrink-0">API Key</label>
              <div className="flex-1 relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
                  className="bg-transparent border-none p-0 w-full font-body-md text-body-md placeholder:text-outline/50 pr-10"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface-variant press-scale"
                >
                  <Icon name={showKey ? "visibility_off" : "visibility"} size={20} />
                </button>
              </div>
            </div>
          </div>
          <p className="mt-2 ml-2 text-caption text-outline/70">
            在{" "}
            <a
              href="https://platform.deepseek.com/"
              target="_blank"
              rel="noreferrer"
              className="text-primary font-semibold"
            >
              DeepSeek 开放平台
            </a>{" "}
            获取
          </p>
        </section>

        {/* Base URL */}
        <section>
          <h2 className="text-caption font-label-bold text-on-surface-variant/70 uppercase mb-2 ml-2">
            接口地址
          </h2>
          <div className="bg-surface rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
            <div className="flex items-center px-4 py-3">
              <label className="font-body-md text-body-md w-24 shrink-0">Base URL</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.deepseek.com"
                className="bg-transparent border-none p-0 flex-1 font-body-md text-body-md placeholder:text-outline/50"
              />
            </div>
          </div>
          <p className="mt-2 ml-2 text-caption text-outline/70">
            默认：https://api.deepseek.com，支持自定义代理地址
          </p>
        </section>

        {/* 模型选择 */}
        <section>
          <h2 className="text-caption font-label-bold text-on-surface-variant/70 uppercase mb-2 ml-2">
            模型
          </h2>
          <div className="bg-surface rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
            {MODEL_OPTIONS.map((opt, i) => (
              <button
                key={opt.value}
                onClick={() => setModel(opt.value)}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 text-left transition-colors",
                  i < MODEL_OPTIONS.length - 1 && "border-b border-outline-variant/20",
                  model === opt.value
                    ? "bg-primary/5"
                    : "hover:bg-surface-container-low"
                )}
              >
                <span className="font-body-md text-body-md">{opt.label}</span>
                {model === opt.value && (
                  <Icon name="check" size={22} className="text-primary" fill />
                )}
              </button>
            ))}
          </div>
        </section>

        {/* 测试连接 */}
        <section>
          <button
            onClick={handleTest}
            disabled={!apiKey || testing}
            className={cn(
              "w-full bg-surface rounded-xl border border-outline-variant/30 py-3.5 font-label-bold text-body-lg press-scale transition-all flex items-center justify-center gap-2",
              !apiKey || testing ? "opacity-50 cursor-not-allowed" : "text-primary"
            )}
          >
            {testing ? (
              <>
                <Icon name="progress_activity" size={20} className="animate-spin" />
                测试中...
              </>
            ) : (
              <>
                <Icon name="bolt" size={20} />
                测试连接
              </>
            )}
          </button>

          {testResult && (
            <div
              className={cn(
                "mt-3 p-3 rounded-xl text-caption",
                testResult.ok
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-error-container/30 text-error border border-error/20"
              )}
            >
              {testResult.ok && (
                <Icon name="check_circle" size={16} className="inline mr-1 align-text-bottom" fill />
              )}
              {!testResult.ok && (
                <Icon name="error" size={16} className="inline mr-1 align-text-bottom" />
              )}
              {testResult.msg}
            </div>
          )}
        </section>

        {/* 重置 */}
        <button
          onClick={handleReset}
          className="text-body-md text-outline hover:text-on-surface-variant press-scale text-center"
        >
          恢复默认设置
        </button>
      </main>

      {/* 底部保存按钮 */}
      <div className="sticky bottom-0 bg-surface/80 glass-bar border-t-[0.5px] border-outline-variant/30 pb-safe-area-bottom pt-4 px-margin-page">
        <button
          onClick={handleSave}
          disabled={!apiKey || saving}
          className={cn(
            "w-full bg-primary text-on-primary font-headline-sm text-headline-sm py-4 rounded-full shadow-primary-glow press-scale transition-opacity",
            (!apiKey || saving) && "opacity-60"
          )}
        >
          {saving ? "保存中..." : "保存设置"}
        </button>
      </div>
    </div>
  );
}
