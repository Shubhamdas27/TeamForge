param(
  [string]$BackupDir = ".\backups",
  [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

if (-not $env:DATABASE_URL) {
  Write-Error "DATABASE_URL environment variable is required."
  exit 1
}

if (-not (Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

$Timestamp = (Get-Date).ToUniversalTime().ToString("yyyyMMdd_HHmmss")
$TargetFile = Join-Path $BackupDir "teamforge_$Timestamp.dump"

& pg_dump --format=custom --no-owner --no-acl $env:DATABASE_URL --file $TargetFile

$Cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Filter "teamforge_*.dump" | Where-Object { $_.LastWriteTime -lt $Cutoff } | Remove-Item -Force

Write-Output "Backup written to $TargetFile"
