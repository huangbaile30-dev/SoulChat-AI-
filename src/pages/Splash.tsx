import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { initSplashShader } from "@/shaders/splash";
import { useAppStore } from "@/store/useAppStore";

/** 启动页：WebGL 蓝色渐变背景 + 双环 Logo + 3.5s 自动过渡 */
export default function Splash() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const profile = useAppStore((s) => s.profile);
  const setOnboarded = useAppStore((s) => s.setOnboarded);

  // WebGL 着色器
  useEffect(() => {
    if (!canvasRef.current) return;
    const ctrl = initSplashShader(canvasRef.current);
    return () => ctrl.destroy();
  }, []);

  // 鼠标视差
  useEffect(() => {
    function onMove(e: MouseEvent) {
      const moveX = (e.clientX - window.innerWidth / 2) / 50;
      const moveY = (e.clientY - window.innerHeight / 2) / 50;
      if (mainRef.current) {
        mainRef.current.style.transform = `translate(${moveX}px, ${moveY}px)`;
      }
    }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // 3.5 秒自动过渡
  useEffect(() => {
    const timer = setTimeout(() => {
      setOnboarded(true);
      navigate(profile ? "/app/moments" : "/setup");
    }, 3500);
    return () => clearTimeout(timer);
  }, [navigate, profile, setOnboarded]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-surface">
      {/* WebGL 背景层 */}
      <div className="absolute inset-0 z-0">
        <canvas ref={canvasRef} className="w-full h-full block" />
        {/* 提升文字对比度的轻遮罩 */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at center, transparent 0%, rgba(250,249,254,0.1) 100%)",
          }}
        />
      </div>

      {/* 主内容 */}
      <main
        ref={mainRef}
        className="relative z-10 h-full flex flex-col items-center justify-center text-center px-margin-page animate-entrance-fade"
      >
        {/* 双环 Logo */}
        <div className="relative w-24 h-24 mb-stack-lg flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full logo-glow"
            style={{
              filter: "blur(24px)",
              background: "linear-gradient(135deg, #0070eb 0%, #6664e4 100%)",
              animation: "pulse-glow 4s ease-in-out infinite",
            }}
          />
          <div className="relative flex items-center justify-center">
            <div className="w-14 h-14 rounded-full border-[1.5px] border-white/40 bg-white/10 backdrop-blur-md absolute -translate-x-3 mix-blend-plus-lighter" />
            <div className="w-14 h-14 rounded-full border-[1.5px] border-white/40 bg-white/10 backdrop-blur-md translate-x-3 mix-blend-plus-lighter" />
            <div className="w-4 h-4 rounded-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)] z-20" />
          </div>
        </div>

        {/* 标题 */}
        <h1 className="text-display-lg font-display-lg text-on-surface tracking-tight mb-2">
          SoulChat
        </h1>
        <p
          className="text-body-lg font-body-lg text-on-surface-variant/80 tracking-wide animate-entrance-fade"
          style={{ animationDelay: "400ms", opacity: 0 }}
        >
          遇见你的 AI 灵魂伴侣
        </p>
      </main>

      {/* 底部署名 */}
      <footer
        className="absolute bottom-safe-area-bottom z-10 animate-entrance-fade"
        style={{ animationDelay: "800ms", opacity: 0 }}
      >
        <span className="text-caption text-outline/60 uppercase tracking-[0.1em]">
          Designed by Ethereal Intelligence
        </span>
      </footer>
    </div>
  );
}
