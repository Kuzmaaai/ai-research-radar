# Daily radar dispatch fallback (runs on the self-hosted Windows runner host).
# Windows Task Scheduler calls this script at 08:17 and 08:47 Asia/Shanghai.
# It dispatches the "Daily Research Radar" workflow via workflow_dispatch when today's
# issue is not on main yet and no daily run today is active or succeeded (a day whose
# only runs failed is retried once at 08:47).
# ASCII only on purpose: Windows PowerShell 5.1 reads BOM-less files as ANSI.
# -Force skips the "issue exists / run exists today" guards and dispatches anyway
# (used for manual or simulated re-dispatch).
param(
  [switch]$Force
)
$ErrorActionPreference = 'Continue'

$repo = 'Kuzmaaai/ai-research-radar'
$workflow = 'daily.yml'
$ghCandidates = @(
  'C:\Users\LENOVO\.workbuddy\binaries\gh\gh.exe',
  'C:\Program Files\GitHub CLI\gh.exe'
)
$gh = $ghCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $gh) { $gh = 'gh' }

$env:HTTPS_PROXY = 'http://127.0.0.1:7890'
$env:HTTP_PROXY = 'http://127.0.0.1:7890'
$env:NO_PROXY = '127.0.0.1,localhost,192.168.9.91'

$logDir = Join-Path (Split-Path -Parent $PSScriptRoot) '.cache'
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir -Force | Out-Null }
$logFile = Join-Path $logDir 'daily-dispatch-fallback.log'

function Write-Log([string]$msg) {
  $line = '[{0}] {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
  Add-Content -Path $logFile -Value $line -Encoding UTF8
}

try {
  # Asia/Shanghai has no DST, UTC+8 is stable.
  $shNow = [DateTime]::UtcNow.AddHours(8)
  $today = $shNow.ToString('yyyy-MM-dd')
  Write-Log "start check for $today (Shanghai time $($shNow.ToString('HH:mm')))"

  if ($Force) {
    Write-Log 'force mode: skip issue/run guards and dispatch anyway'
  } else {
    # 1) Today's issue already committed to main?
    $issueOut = & $gh api "repos/$repo/contents/content/issues/$today.json?ref=main" 2>$null
    if ($LASTEXITCODE -eq 0 -and $issueOut) {
      Write-Log "issue $today already exists on main; nothing to do"
      exit 0
    }

    # 2) Any daily run already created today?
    #    Skip when a run today is still active or already succeeded. If every run
    #    today finished without success (failed / cancelled / timed out), allow a
    #    re-dispatch so the 08:47 trigger retries a failed 08:17 run.
    $runsRaw = & $gh run list --repo $repo --workflow $workflow --limit 20 --json databaseId,event,status,conclusion,createdAt 2>$null
    if ($LASTEXITCODE -eq 0 -and $runsRaw) {
      $runs = $runsRaw | ConvertFrom-Json
      $todayRuns = @($runs | Where-Object {
        $local = ([DateTimeOffset]::Parse($_.createdAt)).UtcDateTime.AddHours(8)
        $local.ToString('yyyy-MM-dd') -eq $today
      })
      if ($todayRuns.Count -gt 0) {
        $summary = ($todayRuns | ForEach-Object { "$($_.event):$($_.status)/$($_.conclusion)" }) -join ', '
        $liveOrOk = @($todayRuns | Where-Object { $_.status -ne 'completed' -or $_.conclusion -eq 'success' })
        if ($liveOrOk.Count -gt 0) {
          Write-Log "found $($todayRuns.Count) run(s) today ($summary); skip dispatch"
          exit 0
        }
        Write-Log "all $($todayRuns.Count) run(s) today finished without success ($summary); retry dispatch"
      }
    } else {
      Write-Log "warning: gh run list failed (exit $LASTEXITCODE); will still try dispatch"
    }
  }

  # 3) Dispatch workflow_dispatch on main.
  $out = & $gh workflow run $workflow --repo $repo --ref main 2>&1
  $code = $LASTEXITCODE
  Write-Log "dispatch exit=$code output=$($out -join ' ')"
  if ($code -ne 0) { exit $code }
  exit 0
} catch {
  Write-Log "error: $($_.Exception.Message)"
  exit 1
}
