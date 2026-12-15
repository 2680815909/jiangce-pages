# 将策 · 三国阵容推演

静态中文配将工具。浏览器本地完成对阵模拟、克制矩阵、阵容优化、个人库与战报统计，无需应用服务器、数据库、API 密钥或外部资源。计算结果属于非官方模型估算。

[在线使用将策](https://2680815909.github.io/jiangce-pages/)　·　[下载离线包](https://2680815909.github.io/jiangce-pages/jiangce.zip)

## 打开网页

在线版免登录。离线使用时先解压下载的 ZIP，再用浏览器打开其中的 `index.html`。微信或文件管理器的预览窗口可能不支持推演。

## 发布与更新

本仓库使用 GitHub Pages 的 `gh-pages` 分支根目录发布。每次推送到该分支后，GitHub 会自动部署。可在 [Actions](https://github.com/2680815909/jiangce-pages/actions) 查看发布状态。

`main` 分支保存源码、测试和构建产物。修改 `src` 后在仓库根目录执行 `python3 build.py`，用 `cd docs && node ../src/tests/smoke.cjs` 验证网页。将源文件和生成的 `docs` 提交至 `main`，再将 `docs` 的内容连同 `.nojekyll` 同步至 `gh-pages` 根目录。仅更新 `main` 不会改变线上版本。

## 数据迁移

原站点击使用说明 → 迁移本机数据 → 导出备份。在新站同一入口导入 JSON 并确认。导入将替换当前两队、收藏、个人库和校准数据。推演历史与自定义头像仍保留在原浏览器。请勿上传个人备份或任何登录信息到公开仓库。

## 其他托管

Cloudflare Pages 可选 Git 集成，输出目录填 `docs`，构建命令留空。直接上传时选择 docs 中的静态文件。不同国家或地区访问速度和可用性由当地网络及托管服务决定。
