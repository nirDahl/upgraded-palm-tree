<#
.SYNOPSIS
  Runs Toolshop (Practice Software Testing) on this PC in Docker, for writing and debugging tests.

.DESCRIPTION
  Commands:
    start    Start Toolshop (the first run downloads the images, which takes a few minutes). Loads demo data if needed.
    stop     Stop the containers. Data is kept until you run reset or remove.
    reset    Reload fresh demo data (the app keeps running).
    status   Show which containers are running and whether the shop and API answer.
    logs     Show recent container logs. Add -Service web, laravel-api, angular-ui or mariadb for one.
    remove   Delete the containers and their data. Downloaded images stay, so the next start is fast.

  Needs Docker Desktop running. Works in Windows PowerShell 5.1 and PowerShell 7.

.EXAMPLE
  .\scripts\toolshop.ps1 start
.EXAMPLE
  .\scripts\toolshop.ps1 start -Version sprint5-with-bugs
#>
param(
  [Parameter(Position = 0)]
  [ValidateSet('start', 'stop', 'reset', 'status', 'logs', 'remove', 'help')]
  [string]$Command = 'help',

  # sprint5 is the normal shop; sprint5-with-bugs has deliberate defects for testing your gates.
  [ValidateSet('sprint5', 'sprint5-with-bugs')]
  [string]$Version = 'sprint5',

  [ValidateSet('', 'web', 'laravel-api', 'angular-ui', 'mariadb')]
  [string]$Service = ''
)

# Toolshop's compose file and web config come from this exact commit, the same one the CI trial uses.
$ToolshopCommit = '296d0fb21366e36fa8feab0b1f1c6127ca1fe004'
$RawBase = "https://raw.githubusercontent.com/testsmith-io/practice-software-testing/$ToolshopCommit"

# Everything Docker-related lives in toolshop/docker. Toolshop's own files are downloaded to
# toolshop/docker/.cache (ignored by git). Built one folder at a time so it works on Windows and Linux (CI).
$RepoRoot = Split-Path -Parent $PSScriptRoot
$DockerDir = Join-Path (Join-Path $RepoRoot 'toolshop') 'docker'
$CacheDir = Join-Path $DockerDir '.cache'
$ComposeFile = Join-Path $CacheDir 'docker-compose.prod.yml'
$VhostFile = Join-Path (Join-Path $CacheDir '_docker') 'vhost.conf'
$OverrideFile = Join-Path $DockerDir 'compose.override.yml'
$VersionFile = Join-Path $CacheDir 'running-version.txt'

$UiUrl = 'http://localhost:4200'
$ApiUrl = 'http://localhost:8091'
$Services = @('mariadb', 'laravel-api', 'web', 'angular-ui') # cron isn't needed for testing

$ProgressPreference = 'SilentlyContinue' # Invoke-WebRequest is much faster without the progress bar

function Write-Step([string]$Message) { Write-Host "==> $Message" -ForegroundColor Cyan }
function Write-Done([string]$Message) { Write-Host $Message -ForegroundColor Green }
function Stop-WithError([string]$Message) {
  Write-Host $Message -ForegroundColor Red
  exit 1
}

# Runs "docker compose" for the Toolshop project: Invoke-Compose <version> <compose arguments...>
# Check $LASTEXITCODE afterwards. This is deliberately a simple function without a param() block:
# an advanced function would read Docker arguments such as -d, -v and -e as PowerShell's own
# -Debug, -Verbose and -ErrorAction switches instead of passing them on.
function Invoke-Compose {
  $sprint = $args[0]
  $composeArgs = @($args | Select-Object -Skip 1)
  $env:SPRINT = $sprint
  $env:DISABLE_LOGGING = 'true'
  & docker compose -p toolshop -f $ComposeFile -f $OverrideFile @composeArgs
}

function Get-RunningVersion {
  if (Test-Path $VersionFile) { return (Get-Content $VersionFile -Raw).Trim() }
  return ''
}

function Assert-DockerRunning {
  & docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Stop-WithError 'Docker Desktop is not running (or not installed). Start Docker Desktop, wait until it says "Engine running", then try again.'
  }
}

function Get-ToolshopFiles {
  if ((Test-Path $ComposeFile) -and (Test-Path $VhostFile)) { return }
  Write-Step "Downloading Toolshop's compose file and web server config"
  New-Item -ItemType Directory -Force -Path (Split-Path $VhostFile) | Out-Null
  # Windows PowerShell 5.1 may default to an old TLS version that GitHub refuses.
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  try {
    Invoke-WebRequest -UseBasicParsing -Uri "$RawBase/docker-compose.prod.yml" -OutFile $ComposeFile
    Invoke-WebRequest -UseBasicParsing -Uri "$RawBase/_docker/vhost.conf" -OutFile $VhostFile
  } catch {
    Remove-Item -Force -ErrorAction SilentlyContinue $ComposeFile, $VhostFile
    Stop-WithError "Could not download Toolshop's files from GitHub: $($_.Exception.Message)"
  }
}

function Test-Url([string]$Url) {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 10
    return ($response.StatusCode -eq 200)
  } catch {
    return $false
  }
}

function Wait-Url([string]$Name, [string]$Url, [int]$Seconds) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-Url $Url) { return }
    Start-Sleep -Seconds 3
  }
  Stop-WithError "$Name did not answer at $Url within $Seconds seconds. Run '.\scripts\toolshop.ps1 logs' to see why."
}

function Wait-Database([string]$Sprint) {
  for ($i = 1; $i -le 60; $i++) {
    Invoke-Compose $Sprint exec -T mariadb mysqladmin ping -h localhost -u root -proot --silent 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { return }
    Start-Sleep -Seconds 2
  }
  Stop-WithError "The database did not start. Run '.\scripts\toolshop.ps1 logs -Service mariadb' to see why."
}

function Test-HasDemoData([string]$Sprint) {
  $count = Invoke-Compose $Sprint exec -T mariadb mysql -u root -proot -N -e 'SELECT COUNT(*) FROM toolshop.products' 2>$null
  if ($LASTEXITCODE -ne 0) { return $false }
  $number = 0
  return ([int]::TryParse(("$count").Trim(), [ref]$number) -and $number -gt 0)
}

function Invoke-Seed([string]$Sprint) {
  Write-Step 'Loading fresh demo data'
  Invoke-Compose $Sprint exec -T laravel-api php artisan migrate:fresh --seed --force
  if ($LASTEXITCODE -ne 0) { Stop-WithError 'Loading demo data failed (see the messages above).' }
}

function Assert-Started {
  if (-not (Get-RunningVersion)) { Stop-WithError "Toolshop isn't set up yet. Run '.\scripts\toolshop.ps1 start' first." }
}

switch ($Command) {
  'start' {
    Assert-DockerRunning
    Get-ToolshopFiles

    # The API code lives in a Docker volume that keeps the old version, so switching needs a clean start.
    $running = Get-RunningVersion
    if ($running -and $running -ne $Version) {
      Write-Step "Switching from $running to $Version (removing the old containers and data first)"
      Invoke-Compose $running down -v --remove-orphans
      if ($LASTEXITCODE -ne 0) { Stop-WithError 'Could not remove the old containers (see the messages above).' }
    }

    Write-Step "Starting Toolshop $Version (the first start downloads the images and can take a few minutes)"
    Invoke-Compose $Version up -d --pull missing @Services
    if ($LASTEXITCODE -ne 0) { Stop-WithError 'Docker could not start Toolshop (see the messages above).' }
    Set-Content -Path $VersionFile -Value $Version

    Write-Step 'Waiting for the database'
    Wait-Database $Version
    if (-not (Test-HasDemoData $Version)) { Invoke-Seed $Version }

    Write-Step 'Waiting for the API and the website (the website compiles on first start)'
    Wait-Url 'The API' "$ApiUrl/status" 120
    Wait-Url 'The website' $UiUrl 600

    Write-Done "`nToolshop $Version is running."
    Write-Host "  Shop:     $UiUrl"
    Write-Host "  API:      $ApiUrl"
    Write-Host "  API docs: $ApiUrl/api/documentation"
    Write-Host '  Logins:   customer@practicesoftwaretesting.com / welcome01'
    Write-Host '            admin@practicesoftwaretesting.com / welcome01'
  }

  'stop' {
    Assert-DockerRunning
    Assert-Started
    Write-Step 'Stopping Toolshop'
    Invoke-Compose (Get-RunningVersion) stop
    if ($LASTEXITCODE -ne 0) { Stop-WithError 'Could not stop Toolshop (see the messages above).' }
    Write-Done "Stopped. Your data is kept; run '.\scripts\toolshop.ps1 start' to continue."
  }

  'reset' {
    Assert-DockerRunning
    Assert-Started
    $running = Get-RunningVersion
    Wait-Database $running
    Invoke-Seed $running
    Write-Done 'Fresh demo data loaded.'
  }

  'status' {
    Assert-DockerRunning
    $running = Get-RunningVersion
    if (-not $running) { Write-Host 'Toolshop has not been started on this PC yet.'; break }
    Write-Host "Version: $running"
    Invoke-Compose $running ps
    $ui = if (Test-Url $UiUrl) { 'answering' } else { 'not answering' }
    $api = if (Test-Url "$ApiUrl/status") { 'answering' } else { 'not answering' }
    Write-Host "Shop ($UiUrl): $ui"
    Write-Host "API  ($ApiUrl): $api"
  }

  'logs' {
    Assert-DockerRunning
    Assert-Started
    if ($Service) { Invoke-Compose (Get-RunningVersion) logs --tail 100 $Service }
    else { Invoke-Compose (Get-RunningVersion) logs --tail 100 }
  }

  'remove' {
    Assert-DockerRunning
    $running = Get-RunningVersion
    if (-not $running) { Write-Host 'Nothing to remove.'; break }
    Write-Step 'Removing Toolshop containers and data'
    Invoke-Compose $running down -v --remove-orphans
    if ($LASTEXITCODE -ne 0) { Stop-WithError 'Could not remove Toolshop (see the messages above).' }
    Remove-Item -Force $VersionFile
    Write-Done 'Removed. Downloaded images are kept, so the next start is quick.'
  }

  default {
    Get-Help $PSCommandPath -Detailed
  }
}
