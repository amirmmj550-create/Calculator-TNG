# Calculator TNG 0.5.2 — Windows x64

此版本将 Calculator TNG 多语言界面打包为 Windows 桌面应用。

## 主要功能
- 支持键盘输入的普通与科学计算器
- 二次方程、统计、数论和数列工具
- 带坐标平面、点表和图形测量的几何工作区
- 八种物理计算器
- 矩阵运算和受支持的符号数学工具
- 单位转换、秒表、倒计时和历史记录
- 12 种主题、四种布局和 16 种语言/地区选项，支持波斯语 RTL

## 验证
随附的 Windows 测试报告记录了 21/21 项 Node.js 测试和 7/7 项 Rust 测试通过，并在 Windows 11 Pro x64 Build 26300、WebView2 Runtime 159.0.4402.78 环境中完成构建、安装和交互检查。其他 Windows 版本及未安装 WebView2 的系统未包含在该测试中。

## 重要说明
- Windows 二进制文件未进行 Authenticode 签名，Windows 可能显示 SmartScreen 或未知发布者警告。
- 安装程序已配置 WebView2 引导安装，但未单独验证系统缺少 Runtime 时的安装过程。
- Android 和 Linux 版本尚未推出，已列入未来开发计划。
- 符号数学工具仅支持 README 中列出的操作，并非完整的计算机代数系统。

本项目在 **ChatGPT 免费计划（ChatGPT Free）** 的协助下开发。如果您觉得有用，请为仓库点亮 ⭐ Star。
