# 应用图标

Tauri 打包需要以下图标文件（构建桌面应用时）：

- `32x32.png`
- `128x128.png`
- `128x128@2x.png`
- `icon.icns`（macOS）
- `icon.ico`（Windows）

## 生成方式

准备一张 1240×1240 的源 PNG 图，然后运行：

```bash
pnpm tauri icon path/to/source.png
```

Tauri CLI 会自动生成上述所有尺寸与格式的图标到本目录。

> 注意：仅在使用 `pnpm tauri:dev` / `pnpm tauri:build` 构建桌面应用时需要图标。
> 浏览器预览（`pnpm dev`）不依赖这些文件。
