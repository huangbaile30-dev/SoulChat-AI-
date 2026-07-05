// SoulChat Tauri 应用核心库
// 当前为纯前端应用，无自定义 Rust command。
// 后续接入本地 LLM / 文件系统时可在此处注册 command。

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|_app| {
            // 启动时初始化逻辑可放在这里
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
