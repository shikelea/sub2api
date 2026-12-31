# 官方二进制与独立前端

在仓库根目录执行以下命令。使用 Node 24、pnpm 9.3 和 Caddy 2。先通过官方安装流程完成后端初始化，将其绑定到 127.0.0.1:18080。数据库和 Redis 仅供后端访问。

~~~sh
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend run build:standalone
caddy run --config deploy/standalone/Caddyfile
~~~

访问 http://127.0.0.1:3000 。独立构建输出到 frontend/dist，默认 build 仍供官方嵌入式构建使用。页面启动时从同源公开接口获取站点设置。首次管理员登录后需本人查看合规声明。后台版本菜单保留官方检查和二进制升级功能。升级到未经验证的版本时会要求再次确认，此提示仅作用于前端。

Caddy 默认仅监听本机。可通过环境变量 FRONTEND_ROOT、BACKEND、SITE_ADDRESS 和 BIND_ADDRESS 修改静态目录、上游地址、站点地址和监听网卡。公开部署前配置域名和 HTTPS，检查可信代理、客户端 IP、登录和支付回调、流式请求、WebSocket 及安全响应头。后端内嵌页面的 HTML 注入和安全头不会自动应用到独立页面。

## 恢复已初始化的 Windows 测试环境

以下脚本复用本机已安装的程序和数据，不下载依赖。默认运行目录为 %LOCALAPPDATA%/sub2api-shikelea，PostgreSQL 程序目录为 D:/PostgreSQL/bin。运行目录包含 pgdata、redis、redis.conf、core、caddy 和本机凭据。请勿提交或分享该目录。

重启电脑后，按顺序在四个独立 PowerShell 窗口运行，各自保持前台运行。停止时按相反顺序使用 Ctrl+C。已启动的组件无需重复运行。

~~~powershell
./deploy/standalone/start-local.ps1 postgres
./deploy/standalone/start-local.ps1 redis
./deploy/standalone/start-local.ps1 core
./deploy/standalone/start-local.ps1 web
~~~

运行 ./deploy/standalone/start-local.ps1 check 可验证健康状态、公开设置和登录页与本地构建是否一致。

## 跟随官方发布

1. 在 Fork 的 Actions 页面启用 Standalone frontend。GitHub 每天 01:17 UTC 检查最新正式版，也可手动触发。推送相关文件到 main 或手动运行时另行测试、构建并上传 standalone-frontend。报告在运行摘要与 upstream-report 中。检查任务只读，不自动合并、发布或替换线上程序。
2. 也可在 Git Bash 运行 bash deploy/standalone/upstream.sh v0.2.34，将参数换成待评估的正式标签。脚本使用 Node 和支持 merge-tree --write-tree --quiet 的 Git，写入本地 refs/standalone 和 upstream-report.txt，不切换分支。冲突检查针对完整仓库，接口统计是相关文件数。
3. 核对 frontend/src/api、类型、页面、数据库迁移与 backend/internal/web/embed_on.go 的路由排除列表。需要同步功能时，在独立分支合并官方发布标签并保留定制改动。在隔离环境测试登录、管理员、版本检查、支付和网关。无合并冲突不能保证接口兼容。
4. 在 frontend/src/standalone.json 中独立维护前端版本 version、已同步源码基线 upstreamBase 和通过验证的后端版本 testedBackendVersions。只升级后端无需移动源码基线。重新构建前端后版本信息才会刷新。
5. 升级前备份数据库、配置和旧二进制。单独部署前端时将构建包解压至新目录，切换 FRONTEND_ROOT 并重启 Caddy。回滚前端时切回旧目录。回滚后端前核对数据库迁移是否兼容，必要时在维护窗口恢复对应备份。
