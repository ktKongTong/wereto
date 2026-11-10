# wereto

基于微信读书 [weread-skills](https://weread.qq.com/r/weread-skills) 创建的阅读数据页，部署在 Cloudflare Workers。

![img_1.png](example-1.png)
![img_2.png](example-2.png)

## 部署

项目使用 `cf` CLI 和 GitHub Actions 部署，不再使用 Wrangler 配置或 Deploy to Cloudflare 按钮。

### 1. 创建 Cloudflare 资源

首次使用先登录：

```bash
pnpm exec cf auth login
```

然后在仓库根目录执行（根目录没有 `cloudflare.config.ts`，因此不需要先提供资源 ID）：

```bash
pnpm exec cf d1 create --name wereto
pnpm exec cf kv namespaces create --title KV
pnpm exec cf queues create --queue-name wereto-sync
```

记录 D1 database ID 和 KV namespace ID。

### 2. 配置 GitHub Actions

在仓库 `Settings → Secrets and variables → Actions` 中添加：

| 类型 | 名称 | 说明 |
| --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | 需要 Workers、D1、KV、Queues 权限 |
| Variable | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| Variable | `D1_DATABASE_ID` | D1 database ID |
| Variable | `KV_NAMESPACE_ID` | KV namespace ID |
| Variable（可选） | `WORKER_NAME` | Worker 名称，默认 `wereto` |
| Variable（可选） | `D1_DATABASE_NAME` | D1 database 名称，默认 `wereto` |
| Variable（可选） | `WEREAD_SYNC_QUEUE_NAME` | 队列名称，默认 `wereto-sync` |

> `verify` job 在 push 到 `main` 时也会使用这些 ID 构建，因此请把它们配置为 repository variables；只放在 `production` environment 里会导致 `verify` 读取不到。

推送 `main` 后，workflow 会依次执行类型检查、`cf build`、`cf deploy --prebuilt --dry-run`、D1 migrations 和 `cf deploy --prebuilt --mode production`。PR 只做构建和 dry-run，使用占位 ID，不需要任何 secret。

部署完成后，可进入页面进行配置，默认密码为 `wereto`(首次登录后，请务必更新）.

在 [weread-skills](https://weread.qq.com/r/weread-skills) 获取 Weread APIKey

![img.png](img.png)

在配置页面进行保存，随后即可在同步页面进行首次全量同步，同步完成后即可见到数据

## 本地开发

要求 Node.js 26.12+、pnpm 12。

```bash
cp apps/web/.env.example apps/web/.env
# 填入 D1_DATABASE_ID 和 KV_NAMESPACE_ID

pnpm install
pnpm dev
```

`apps/web/cloudflare.config.ts` 通过 `apps/web/scripts/load-env.ts` 使用 Node 原生 `process.loadEnvFile()` 加载环境变量：先加载 `.env.<mode>`（如 `.env.development`、`.env.production`），再加载 `.env`，因此环境专属文件会覆盖基础文件；shell 或 CI 已注入的变量优先级最高。

## 其他功能
- 定时增量同步
-  api 支持，适合接入个人博客页面(`x-api-key` header)

```
`/api/recent/read`，最近阅读书籍
/api/recent/annotation，最近划线/评论/想法
```

## 已知问题

在部分情况下，weread API 提供的数据并非与文档所说的完全一致。

例如作者本人的 apikey 在 2023 的年度数据中，无法获取到 readLongest。 因此会出现数据缺失的情况。

### credit

inspired by: https://github.com/gabehf/Koito
