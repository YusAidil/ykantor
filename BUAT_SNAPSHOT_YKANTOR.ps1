<#
.SYNOPSIS
  Creates a recoverable YKANTOR test or source snapshot without copying
  node_modules, Webpack caches, or older snapshots.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\BUAT_SNAPSHOT_YKANTOR.ps1 lab25 -Kind Test
  powershell -NoProfile -ExecutionPolicy Bypass -File .\BUAT_SNAPSHOT_YKANTOR.ps1 backup-v25-20261213 -Kind Backup

The destination is a new directory under .ykantor-v2-test. Existing folders
are never overwritten. Source code, .git, user projects, media, render output,
assets, history, transcripts, and AI models are copied. Test environments share
the active node_modules through a junction; backups contain package manifests
for later `npm ci` recovery.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9._-]{0,62}$')]
  [string]$Name,

  [ValidateSet('Test', 'Backup')]
  [string]$Kind = 'Backup'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$Source = [System.IO.Path]::GetFullPath($PSScriptRoot)
$SnapshotRoot = Join-Path $Source '.ykantor-v2-test'
$Destination = Join-Path $SnapshotRoot $Name
$Package = Join-Path $Source 'render-video/package.json'
$Lock = Join-Path $Source 'render-video/package-lock.json'

if (-not (Test-Path -LiteralPath $Package -PathType Leaf)) {
  throw "Manifest dependency tidak ditemukan: $Package"
}
if (-not (Test-Path -LiteralPath $Lock -PathType Leaf)) {
  throw "Lockfile dependency tidak ditemukan: $Lock. Snapshot dibatalkan agar pemulihan tetap terkunci."
}
if (Test-Path -LiteralPath $Destination) {
  throw "Tujuan sudah ada dan tidak akan ditimpa: $Destination"
}

New-Item -ItemType Directory -Path $SnapshotRoot -Force | Out-Null
New-Item -ItemType Directory -Path $Destination | Out-Null

$Excluded = @(
  (Join-Path $Source '.ykantor-v2-test'),
  'node_modules',
  '.cache'
)
$RobocopyArgs = @(
  $Source, $Destination,
  '/E', '/COPY:DAT', '/DCOPY:DAT', '/XJ', '/R:2', '/W:1', '/NP',
  '/XD'
) + $Excluded

& robocopy.exe @RobocopyArgs
$CopyExitCode = $LASTEXITCODE
if ($CopyExitCode -ge 8) {
  throw "Robocopy gagal dengan kode $CopyExitCode. Snapshot parsial dipertahankan untuk pemeriksaan: $Destination"
}

$CopiedPackage = Join-Path $Destination 'render-video/package.json'
$CopiedLock = Join-Path $Destination 'render-video/package-lock.json'
if (-not (Test-Path -LiteralPath $CopiedPackage -PathType Leaf) -or
    -not (Test-Path -LiteralPath $CopiedLock -PathType Leaf)) {
  throw "Manifest atau lockfile tidak tersalin. Snapshot dipertahankan untuk pemeriksaan: $Destination"
}
$PackageHash = (Get-FileHash -LiteralPath $Package -Algorithm SHA256).Hash
$CopiedPackageHash = (Get-FileHash -LiteralPath $CopiedPackage -Algorithm SHA256).Hash
$LockHash = (Get-FileHash -LiteralPath $Lock -Algorithm SHA256).Hash
$CopiedLockHash = (Get-FileHash -LiteralPath $CopiedLock -Algorithm SHA256).Hash
if ($PackageHash -ne $CopiedPackageHash -or $LockHash -ne $CopiedLockHash) {
  throw "Hash manifest/lockfile hasil salin tidak cocok. Snapshot dipertahankan: $Destination"
}

if ($Kind -eq 'Test') {
  $TestNodeModules = Join-Path $Destination 'render-video/node_modules'
  $ActiveNodeModules = Join-Path $Source 'render-video/node_modules'
  New-Item -ItemType Junction -Path $TestNodeModules -Target $ActiveNodeModules | Out-Null
  $Recovery = @'
Lingkungan uji YKANTOR

Source, .git, data proyek pengguna, video/audio, hasil render, tema, skill,
aset, riwayat, transkrip, dan model AI disalin. node_modules tidak disalin;
render-video/node_modules adalah junction ke dependency proyek aktif.
Cache Webpack hanya satu karena dipakai bersama.

Jangan jalankan npm ci atau npm install di lingkungan uji ini: junction akan
mengarahkan operasi itu ke dependency proyek aktif. Jika dependency harus
terisolasi, hapus junction saja, lalu jalankan npm ci di render-video.
Snapshot lama di .ykantor-v2-test tidak disalin.
'@
} else {
  $Recovery = @'
Pemulihan snapshot YKANTOR

Snapshot ini mempertahankan source, .git, data proyek pengguna, video/audio,
hasil render, tema, skill, aset, riwayat, transkrip, dan model AI. Folder
node_modules dan cache .cache tidak disalin karena dapat dibuat ulang.
Folder .ykantor-v2-test lama juga tidak disalin agar snapshot tidak bertingkat.

Untuk memulihkan dependency pada salinan kerja:
1. Pastikan render-video/package.json dan package-lock.json tetap ada.
2. Buka terminal di folder render-video.
3. Jalankan: npm ci
4. Jalankan BUKA_YKANTOR_V2.bat dari akar salinan kerja.

Jangan gunakan snapshot ini sebagai tujuan pemulihan ke folder asli.
'@
}
Set-Content -LiteralPath (Join-Path $Destination 'PEMULIHAN-SNAPSHOT.txt') -Value $Recovery -Encoding UTF8

Write-Host "Snapshot $Kind siap: $Destination"
Write-Host 'package.json dan package-lock.json terverifikasi SHA-256.'
if ($Kind -eq 'Test') {
  Write-Host 'node_modules memakai junction aktif; cache dibagi, bukan disalin.'
} else {
  Write-Host 'node_modules, .cache, dan snapshot lama tidak disalin.'
}
