# 部署到 GitHub Pages（这份是专门改好的版本）

和原版相比，这份只改了「怎么跑起来」，业务功能一行没少：

- 关掉了服务端渲染（`ssr: false`），整站是纯静态文件
- 所有 `public/` 资源路径会跟着 `baseURL` 走（新增 `app/composables/useAsset.ts`）
- manifest 改成相对路径，子路径部署也不会找不到图标
- 新增 `scripts/make-404.mjs`：生成 `404.html` 和 `.nojekyll`，解决刷新子页面 404
- 新增 `.github/workflows/deploy-pages.yml`：push 到 main 自动构建并发布
- 音乐接口（`server/routes/music*.ts`）在静态站点上不生效，一起听这块保持隐藏即可

---

## 一、推到 GitHub

```bash
cd 常景琪的专属时光-GitHubPages版
git init
git add .
git commit -m "常景琪的专属时光"
git branch -M main
git remote add origin https://github.com/你的用户名/仓库名.git
git push -u origin main
```

## 二、打开 Pages

仓库 → Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。

推完代码，Actions 里会出现 `Deploy to GitHub Pages`，跑完就有地址：

- 仓库名不是 `用户名.github.io` → 地址是 `https://用户名.github.io/仓库名/`
- 仓库名就是 `用户名.github.io` → 地址是 `https://用户名.github.io/`

工作流会自动判断要不要带 `/仓库名/` 前缀，你不用改代码。

> 私有仓库要开 Pages 需要 GitHub Pro；公开仓库免费。

## 三、加两个 Secret

仓库 → Settings → Secrets and variables → Actions → New repository secret：

| 名称 | 值 |
| --- | --- |
| `NUXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `NUXT_PUBLIC_SUPABASE_ANON_KEY` | 你的 anon key |

这两个是构建时注入的，页面跑起来就能连上 Supabase。

## 四、Supabase 里放行域名

Supabase 控制台 → Authentication → URL Configuration：

- Site URL：`https://用户名.github.io/仓库名/`
- Redirect URLs：把上面这条再加一条 `/**` 通配

不配置的话，邮箱确认、重置密码这类跳转会失败。

## 五、数据库迁移

还是按 `supabase/migrations/` 的顺序从 001 执行到 037，重点是最后这个：

`037_couple_shared_account.sql`（`sender_role` 字段 + `greeting_claims` 表）

## 六、放深夜语音

把确认过的那一版命名为 `late-greeting.mp3`，放到：

```
public/audio/late-greeting.mp3
```

提交后 Actions 会重新构建，路径会自动变成 `https://用户名.github.io/仓库名/audio/late-greeting.mp3`。

## 七、iPhone 添加到主屏

Safari 打开 Pages 地址 → 分享 → 添加到主屏幕。GitHub Pages 本身就是 HTTPS，PWA 能正常装。

## 八、自定义域名（可选）

仓库 Settings → Pages → Custom domain 填域名，然后在域名商那里加一条 CNAME 指向 `用户名.github.io`。
绑定域名后地址变成根路径，工作流会检测到仓库名不再是 `xxx.github.io`……**注意**：绑定自定义域名时地址是根路径 `/`，但仓库名通常不是 `用户名.github.io`，此时需要手动把工作流里的 base 改成 `/`：

```yaml
      - name: Resolve base URL
        run: echo "value=/" >> "$GITHUB_OUTPUT"
```

或者更省事：仓库设置里加一个变量 `NUXT_APP_BASE_URL=/`，把工作流那一步替换成读变量。

## 九、本地预览

```bash
npm install
# 模拟子路径部署
NUXT_APP_BASE_URL=/love/ npm run generate
node scripts/make-404.mjs
npx serve .output/public
```

Windows PowerShell 里写法：

```powershell
$env:NUXT_APP_BASE_URL='/love/'; npm run generate; node scripts/make-404.mjs
```
