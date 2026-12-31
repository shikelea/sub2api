# Run each component in a separate terminal, using the existing local test data.
param(
    [ValidateSet('postgres','redis','core','web','check')]
    [string]$Component = 'check',
    [string]$Runtime = "$env:LOCALAPPDATA/sub2api-shikelea",
    [string]$PostgresBin = 'D:/PostgreSQL/bin'
)
$ErrorActionPreference = 'Stop'
Push-Location $Runtime
try {
    switch ($Component) {
        'postgres' { & "$PostgresBin/postgres.exe" -D pgdata -h 127.0.0.1 -p 15432 }
        'redis' {
            $server = Get-ChildItem redis -Filter redis-server.exe -Recurse | Select-Object -First 1
            & $server.FullName redis.conf
        }
        'core' {
            Set-Location core
            if (!(Test-Path config.yaml) -or !(Test-Path .installed)) { throw 'Missing local configuration' }
            ./sub2api.exe
        }
        'web' {
            Set-Location "$PSScriptRoot/../.."
            if (!(Test-Path frontend/dist/index.html)) { throw 'Run pnpm --dir frontend run build:standalone first' }
            & "$Runtime/caddy/caddy.exe" run --config deploy/standalone/Caddyfile
        }
        'check' {
            $site = 'http://127.0.0.1:3000'
            if ((Invoke-RestMethod "$site/health").status -ne 'ok') { throw 'Backend unhealthy' }
            if ((Invoke-RestMethod "$site/api/v1/settings/public").code -ne 0) { throw 'Settings unavailable' }
            $html = (Invoke-WebRequest "$site/login" -UseBasicParsing).Content
            $local = Get-Content "$PSScriptRoot/../../frontend/dist/index.html" -Raw -Encoding UTF8
            if ($html -ne $local) { throw 'Unexpected frontend' }
            Write-Output "OK $site"
        }
    }
} finally { Pop-Location }
