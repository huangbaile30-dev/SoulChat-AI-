import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* 420×820 手机比例窗口（浏览器预览居中显示，Tauri 由窗口配置固定尺寸） */}
    <div className="soulchat-frame">
      <App />
    </div>
  </StrictMode>
);
