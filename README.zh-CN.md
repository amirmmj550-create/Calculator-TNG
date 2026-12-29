# Calculator TNG（TNG 计算器）

<p align="center">
  <strong>面向日常计算与专业工具的一体化桌面计算器。</strong><br>
  在一款多语言 Windows 应用中使用科学计算、几何、矩阵、物理工具等功能。
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.fa.md">فارسی</a></p>

## 项目简介

Calculator TNG 是一款 Windows 桌面计算器，既支持快速日常计算，也将专业工具组织在独立工作区中。0.5.2 版本面向 Windows 10/11 x64。Android 和 Linux 版本目前尚未推出，已列入未来开发计划。

![主界面](docs/screenshots/home-light.png)

## 功能

- **普通与科学计算器**：键盘输入、基础运算和科学函数。
- **数学工具**：一元二次方程、统计、最大公约数、最小公倍数和等差数列。
- **几何工作区**：笛卡尔坐标平面、可编辑点表、多边形、矩形和圆，以及面积、周长和内角计算。
- **物理工具**：平均速度、力、动能、电功率、压强、密度、动量和势能，共八种计算器。
- **矩阵实验室**：行列式、逆矩阵、转置、秩、加法、减法和乘法。
- **符号计算工具**：支持的求导、基础积分、数值极限和方程求解；这不是完整的计算机代数系统。
- **单位转换**：长度、质量、时间、体积和温度。
- **计时与历史记录**：秒表、分段计时、倒计时和计算历史。
- **个性化**：12 种主题、浅色/深色模式，以及 Classic、Dock、Studio、Command 四种布局。
- **多语言**：16 种语言和地区选项，支持波斯语 RTL。

## 下载

请从 [GitHub Releases](https://github.com/amirmmj550-create/Calculator-TNG/releases) 下载 Windows x64 安装程序或便携版压缩包。

**安全与兼容性说明：** 0.5.2 Windows 二进制文件未进行 Authenticode 签名，Windows 可能显示 SmartScreen 或未知发布者警告。测试报告记录的环境为 Windows 11 Pro x64（Build 26300）和 WebView2 Runtime 159.0.4402.78。其他 Windows 版本及未安装 WebView2 的系统未包含在该测试中。

## 从源代码构建

需要 Windows 10/11 x64、Node.js 20.19 或更高版本、npm、带 MSVC 工具链的 Rust stable、Visual Studio C++ Build Tools、Windows SDK 和 Microsoft Edge WebView2 Runtime。

在仓库根目录的 PowerShell 中运行：

```powershell
npm ci
npm run check
npm run tauri:build
```

## 测试

Windows 构建报告记录了 21/21 项 Node.js 测试和 7/7 项 Rust 测试通过，并完成了测试设备上的构建、安装和交互检查。使用 `npm test` 运行 JavaScript 测试，使用 `npm run check` 执行语法检查和测试。

## 开发状态

- [x] Windows x64 0.5.2 版本
- [ ] Android 版本 — 计划中
- [ ] Linux 版本 — 计划中

## 致谢

Calculator TNG 的开发得到了 **ChatGPT 免费计划（ChatGPT Free）** 的协助。

## 支持项目

如果 Calculator TNG 对您有帮助，请为本仓库点亮 ⭐ **Star**，帮助更多用户发现这个项目。问题反馈和功能建议请使用 [GitHub Issues](https://github.com/amirmmj550-create/Calculator-TNG/issues)。

## 许可证

本项目采用 MIT 许可证，详见 [LICENSE](LICENSE)。
