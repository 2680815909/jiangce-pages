# 将策 · 三国阵容推演

静态中文配将工具。浏览器本地完成对阵模拟、克制矩阵、阵容优化、个人库与战报统计，无需应用服务器、数据库、API 密钥或外部资源。计算结果属于非官方模型估算。

## 打开网页

直接在浏览器打开 `docs/index.html`。部署时只需发布 `docs` 目录的内容。所有内部链接均为相对路径，兼容网站根目录与项目子目录。

## 使用 GitHub Pages

1. 在 GitHub 新建空的公开仓库 `jiangce-pages`，把本目录中的 README、docs、src、build.py 推送到 main 分支。也可以直接上传文件，保留目录结构。
2. 打开仓库 Settings → Pages，Source 选 Deploy from a branch，分支选 main，目录选 /docs，保存。首次构建完成后从该页打开 HTTPS 地址。
3. 修改 docs 中的文件并推送到 main 后，GitHub Pages 会自动重新发布。公开仓库可使用 GitHub Free 的 Pages 服务，受官方使用规则与限额约束。
4. 如在 src 中修改可维护源码，先用 Python 3 运行 `python3 build.py` 更新 docs，再提交 src 和 docs。构建不下载任何依赖。没有更改源码时无需构建。

也可在安装了 GitHub CLI 并完成授权的电脑上，在解压后的本目录执行以下命令。仅适用于尚未创建同名仓库的情况。

```bash
git init -b main
git add docs src README.md build.py .gitignore
git commit -m "Publish Jiangce static site"
gh repo create jiangce-pages --public --source=. --remote=origin --push
gh api --method POST 'repos/{owner}/{repo}/pages' -f 'source[branch]=main' -f 'source[path]=/docs'
gh api 'repos/{owner}/{repo}/pages' --jq '.html_url'
```

## 数据迁移

原站点击使用说明 → 迁移本机数据 → 导出备份。在新站同一入口导入 JSON 并确认。导入将替换当前两队、收藏、个人库和校准数据。推演历史与自定义头像仍保留在原浏览器。请勿上传个人备份或任何登录信息到公开仓库。

## 其他托管

Cloudflare Pages 可选 Git 集成，输出目录填 `docs`，构建命令留空。直接上传时选择 docs 中的静态文件。不同国家或地区访问速度和可用性由当地网络及托管服务决定。
