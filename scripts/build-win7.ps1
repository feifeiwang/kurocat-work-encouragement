<#
.SYNOPSIS
  Builds the Windows 7 / 8 / 8.1 compatible KuroCatWork executable and (optionally) the
  green portable package that such systems actually need.
.DESCRIPTION
  A Tauri exe is not enough on Windows 7. Four separate things have to line up:

    1. Link time: windows-sys / the windows crate resolve CoTaskMemAlloc, CoTaskMemFree and
       CoCreateFreeThreadedMarshaler against combase.dll, and combase.dll does not exist on
       Windows 7 (those three exports live in ole32.dll there). src-tauri/win7 holds the shim
       that redirects them, plus win8_import_thunks.c for the bcryptprimitives!ProcessPrng and
       RoOriginateErrorW imports that un-patched Windows 7 installs cannot resolve. Without them
       the exe fails at load time with "the specified module combase.dll could not be found".
    2. Run time: WebView2. Version 110 and newer no longer install on Windows 7/8/8.1, so the
       last usable runtime is 109.0.1518.x. Either install it once, or ship the fixed-version
       runtime folder next to the exe - the app auto-detects a sibling WebView2Runtime (or
       WebView2) folder that contains msedgewebview2.exe and uses it without any installer.
    3. OS level: Windows 7 SP1 plus the Universal CRT (KB2999226 / KB3118401, or a
       Visual C++ 2015-2022 redistributable), because the exe imports api-ms-win-crt-*.
    4. Toolchain baseline: since 1.78 the Rust standard library assumes a Windows 8 baseline, so a
       modern rustc emits hard imports for api-ms-win-core-synch-l1-2-0 (WaitOnAddress,
       WakeByAddressSingle, WakeByAddressAll), kernel32!GetSystemTimePreciseAsFileTime and
       kernel32!SleepConditionVariableSRW. None of them exist on Windows 7 and the shims in
       src-tauri/win7 cannot cover them, so link the community thunks with -YYThunksObj
       (https://github.com/Chuyu-Team/YY-Thunks, objs/x64/YY_Thunks_for_Win7.obj inside
       YY-Thunks-Objs.zip - this is the object the KUROCAT_YY_THUNKS_OBJ hook in build.rs expects).
       Falling back to rustc 1.77.2 would also work in theory, but this Cargo.lock resolves tauri
       2.12.7 / tauri-runtime-wry 2.12.5, which declare rust-version 1.90, so cargo refuses them on
       1.77.2. For reference, the exe inside upstream's KuroCat-v5.1.3-win7-x64-portable.zip links
       msvcrt.dll, has no WaitOnAddress or GetSystemTimePreciseAsFileTime import, and reports
       "6.01 subsystem version" in its PE header - i.e. somebody did exactly this upstream.

  This script performs 1, verifies 1, 3 and 4 from the import table, and assembles 2 when a
  WebView2 fixed-version folder is supplied with -WebView2Source.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\build-win7.ps1
  powershell -ExecutionPolicy Bypass -File scripts\build-win7.ps1 -WebView2Source D:\webview2\109\x64
  powershell -ExecutionPolicy Bypass -File scripts\build-win7.ps1 -YYThunksObj D:\YY-Thunks\objs\x64\YY_Thunks_for_Win7.obj
#>
param(
  # Folder (or .zip) that contains the fixed-version WebView2 Runtime, i.e. msedgewebview2.exe
  # somewhere inside. Typical source: the WebView2Runtime folder of the upstream
  # KuroCat-v5.1.3-win7-x64-portable.zip, or a Microsoft fixed-version runtime CAB.
  [string]$WebView2Source = "",
  # YY_Thunks_for_Win7*.obj. Forwarding it also makes build.rs pass /SUBSYSTEM:WINDOWS,6.01, which
  # is what lowers the PE subsystem version so Windows 7 accepts the image.
  [string]$YYThunksObj = "",
  # Where the staged folder and the zip are written.
  [string]$OutDir = "",
  # Only compile and verify; do not build a portable package.
  [switch]$SkipPackage
)

$ErrorActionPreference = "Stop"

$Repo = Split-Path -Parent $PSScriptRoot
$SrcTauri = Join-Path $Repo "src-tauri"
$ShimDir = Join-Path $SrcTauri "win7"
if (-not $OutDir) { $OutDir = Join-Path $Repo "dist-win7" }

function Write-Step([string]$Message) { Write-Host "==> $Message" -ForegroundColor Cyan }

# --- 1. locate the MSVC toolset -------------------------------------------------------------
$VsWhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
if (-not (Test-Path $VsWhere)) { throw "vswhere.exe not found at $VsWhere - install the Visual Studio C++ build tools." }
$VcRoot = (& $VsWhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath |
  Select-Object -First 1)
if (-not $VcRoot) { throw "No Visual Studio installation with the C++ toolset was found." }
$VcVars = Join-Path $VcRoot "VC\Auxiliary\Build\vcvars64.bat"
if (-not (Test-Path $VcVars)) { throw "vcvars64.bat not found at $VcVars" }

# --- 2. compile the combase / ole32 shim ----------------------------------------------------
Write-Step "Compiling the Windows 7 COM shim (combase_ole32_shim.c)"
$ShimObj = Join-Path $ShimDir "combase_ole32_shim.obj"
$compile = "call `"$VcVars`" >nul && cd /d `"$ShimDir`" && cl /nologo /c /O2 /GS- /Zl /Fo:combase_ole32_shim.obj combase_ole32_shim.c"
cmd.exe /c $compile
if ($LASTEXITCODE -ne 0) { throw "cl.exe failed to build the shim (exit $LASTEXITCODE)." }
if (-not (Test-Path $ShimObj)) { throw "Expected $ShimObj was not produced." }

# The 32-bit build also needs the MASM import-pointer object. ml.exe ships with the C++ tools;
# when it is missing the x64 package still builds, an i686 one will not.
Write-Step "Compiling the NT 6.1 thunks (win8_import_thunks.c)"
$ThunkObj = Join-Path $ShimDir "win8_import_thunks.obj"
$compileThunks = "call `"$VcVars`" >nul && cd /d `"$ShimDir`" && cl /nologo /c /O2 /GS- /Zl /Fo:win8_import_thunks.obj win8_import_thunks.c"
cmd.exe /c $compileThunks
if ($LASTEXITCODE -ne 0) { throw "cl.exe failed to build the NT 6.1 thunks (exit $LASTEXITCODE)." }
if (-not (Test-Path $ThunkObj)) { throw "Expected $ThunkObj was not produced." }

Write-Step "Compiling the x86 shim (optional, only for an i686 build)"
$compileX86 = "call `"$VcVars`" >nul && cd /d `"$ShimDir`" && ml /nologo /c /coff /safeseh /Fo`"combase_ole32_shim_x86.obj`" combase_ole32_shim_x86.asm >nul 2>nul"
cmd.exe /c $compileX86 | Out-Null
if (Test-Path (Join-Path $ShimDir "combase_ole32_shim_x86.obj")) {
  Write-Host "    combase_ole32_shim_x86.obj built"
} else {
  Write-Warning "ml.exe unavailable or failed - the i686 (32-bit) Win7 build will be missing its shim."
}

# --- 3. link the win7 flavor ----------------------------------------------------------------
Write-Step "Building KuroCatWork.exe with --features win7"
if ($YYThunksObj) {
  if (-not (Test-Path $YYThunksObj)) { throw "-YYThunksObj points at nothing: $YYThunksObj" }
  $env:KUROCAT_YY_THUNKS_OBJ = (Resolve-Path $YYThunksObj).Path
  Write-Host "    thunks: $env:KUROCAT_YY_THUNKS_OBJ (build.rs also emits /SUBSYSTEM:WINDOWS,6.01)"
  Write-Host "    build.rs skips win8_import_thunks.obj in this mode, because YY-Thunks already"
  Write-Host "    forwards ProcessPrng and RoOriginateErrorW and link.exe rejects the duplicate."
}
Push-Location $SrcTauri
try {
  $env:PATH = (Join-Path $env:USERPROFILE ".cargo\bin") + ";" + $env:PATH
  cargo build --release --features win7
  if ($LASTEXITCODE -ne 0) { throw "cargo build failed (exit $LASTEXITCODE)." }
} finally { Pop-Location }
$Exe = Join-Path $SrcTauri "target\release\KuroCatWork.exe"
if (-not (Test-Path $Exe)) { throw "Expected executable not found: $Exe" }

# --- 4. verify the import table -------------------------------------------------------------
Write-Step "Checking imports of $Exe"
$Dumpbin = Get-ChildItem (Join-Path $VcRoot "VC\Tools\MSVC") -Recurse -Filter dumpbin.exe -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -match "Hostx64\\x64" } | Select-Object -First 1
if (-not $Dumpbin) { throw "dumpbin.exe not found under $VcRoot." }
$ImportLines = & $Dumpbin.FullName /nologo /imports $Exe
$Dlls = @($ImportLines | ForEach-Object { ($_ -replace '^\s+', '') } |
  Where-Object { $_ -match '^[A-Za-z0-9_.-]+\.dll$' } | ForEach-Object { $_.ToLowerInvariant() } | Sort-Object -Unique)

$Problems = @()
if ($Dlls -contains "combase.dll") {
  $Problems += "combase.dll is still imported: the COM shim was not linked, so Windows 7 cannot load this exe."
}
$NeedsUcrt = @($Dlls | Where-Object { $_ -like "api-ms-win-crt-*" }).Count -gt 0
$MissingOnWin7 = @($Dlls | Where-Object { $_ -like "api-ms-win-core-winrt*" -or $_ -eq "bcryptprimitives.dll" })
if ($MissingOnWin7) {
  $Problems += "Still directly imported: $($MissingOnWin7 -join ', '). Windows 7 cannot resolve these at load"
  $Problems += "time unless the machine is fully patched - link win8_import_thunks.obj to remove them."
}

# Symbol level check: Windows 7 ships kernel32/ole32 itself, it simply lacks the newer entry points.
# Microsoft documents WaitOnAddress / WakeByAddress* and GetSystemTimePreciseAsFileTime as
# "Minimum supported client: Windows 8", so those four really do break loading on NT 6.1. The other
# modern-looking imports in this binary (SleepConditionVariableSRW, SetThreadStackGuarantee,
# CreateWaitableTimerExW) are all documented as Vista era and are harmless on Windows 7.
$Win8Symbols = @("WaitOnAddress", "WakeByAddressSingle", "WakeByAddressAll",
  "GetSystemTimePreciseAsFileTime")
$FoundSymbols = @($ImportLines | ForEach-Object { (($_ -replace '^\s*[0-9A-Fa-f]+\s+', '') -replace '\s+$', '') } |
  Where-Object { $Win8Symbols -contains $_ })
if ($FoundSymbols) {
  $Problems += "Windows 8+ entry points are still hard imports: $($FoundSymbols -join ', '). A load-time"
  $Problems += "failure on Windows 7 is expected. Rebuild with -YYThunksObj <YY_Thunks_for_Win7.obj>, or"
  $Problems += "with rustc 1.77.2 (the last standard library that still loads on Windows 7)."
}

Write-Host ("    imported modules: " + ($Dlls -join " "))
if ($NeedsUcrt) {
  Write-Warning "The exe imports the Universal CRT set, so Windows 7 needs SP1 plus KB2999226 (or a VC++ 2015-2022 redistributable)."
}
if ($Problems) { $Problems | ForEach-Object { Write-Warning $_ } }
else { Write-Host "    no combase.dll and no Windows 8+ entry points - the Win7 load path looks clean." -ForegroundColor Green }

if ($SkipPackage) { return }

# --- 5. assemble the green package ----------------------------------------------------------
Write-Step "Assembling the portable Win7 package"
$Version = (Get-Content (Join-Path $Repo "package.json") -Raw | ConvertFrom-Json).version
$Stage = Join-Path $OutDir "KuroCatWork-v$Version-win7-x64"
if (Test-Path $Stage) { Remove-Item $Stage -Recurse -Force }
New-Item -ItemType Directory -Path $Stage | Out-Null
Copy-Item $Exe (Join-Path $Stage "KuroCatWork.exe")

$RuntimeCopied = $false
if ($WebView2Source) {
  $SourcePath = $WebView2Source
  if ($SourcePath -match '\.zip$') {
    $Unzipped = Join-Path $OutDir "webview2-runtime"
    if (Test-Path $Unzipped) { Remove-Item $Unzipped -Recurse -Force }
    Expand-Archive -LiteralPath $SourcePath -DestinationPath $Unzipped -Force
    $SourcePath = $Unzipped
  }
  $Launcher = Get-ChildItem $SourcePath -Recurse -Filter "msedgewebview2.exe" -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch "\\x86\\" } | Select-Object -First 1
  if (-not $Launcher) { $Launcher = Get-ChildItem $SourcePath -Recurse -Filter "msedgewebview2.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 }
  if ($Launcher) {
    Copy-Item $Launcher.Directory.FullName (Join-Path $Stage "WebView2Runtime") -Recurse -Force
    $RuntimeCopied = $true
    Write-Host "    WebView2 fixed version copied from $($Launcher.Directory.FullName)"
  } else {
    Write-Warning "No msedgewebview2.exe under $WebView2Source - shipping without a bundled runtime."
  }
} else {
  Write-Warning "No -WebView2Source given: the package will require a preinstalled WebView2 Runtime 109."
}

$NoteItems = New-Object System.Collections.Generic.List[string]
$NoteItems.Add("This needs 64-bit Windows 7 SP1 (or any NT 6.x) - the ULW pixel-alpha renderer is")
$NoteItems.Add("selected automatically on any Windows below 10.")
if ($RuntimeCopied) {
  $NoteItems.Add("Keep KuroCatWork.exe and the WebView2Runtime folder in the same directory. The app")
  $NoteItems.Add("loads that fixed-version runtime instead of the system one, so do not move the exe")
  $NoteItems.Add("out of the folder on its own.")
} else {
  $NoteItems.Add("Install the WebView2 Runtime version 109 (the last one supporting Windows 7/8/8.1)")
  $NoteItems.Add("or place a fixed-version runtime folder named WebView2Runtime next to the exe.")
}
if ($NeedsUcrt) {
  $NoteItems.Add("Windows 7 also needs the Universal CRT: install KB2999226 (or KB3118401), or a")
  $NoteItems.Add("Visual C++ 2015-2022 redistributable, before first launch.")
}
if ($FoundSymbols) {
  $NoteItems.Add("This image still hard-imports $($FoundSymbols -join ', '), which Windows 7 does not")
  $NoteItems.Add("provide. Rebuild scripts\build-win7.ps1 with -YYThunksObj, or run it on Windows 8.1.")
}
$NoteItems.Add("Settings live in %APPDATA%\kurocat-work\settings.json and stay on this machine.")

$NoteLines = New-Object System.Collections.Generic.List[string]
$NoteLines.Add("KuroCatWork - Windows 7 / 8 / 8.1 build")
$NoteLines.Add("")
$Index = 1
foreach ($Item in $NoteItems) {
  $NoteLines.Add("$Index. $Item")
  $Index++
}
Set-Content -Path (Join-Path $Stage "README-Win7.txt") -Value ($NoteLines -join "`r`n") -Encoding ASCII

$Zip = Join-Path $OutDir "KuroCatWork-v$Version-win7-x64-portable.zip"
if (Test-Path $Zip) { Remove-Item $Zip -Force }
Compress-Archive -Path (Join-Path $Stage "*") -DestinationPath $Zip
Write-Host "    package: $Zip ($([math]::Round((Get-Item $Zip).Length / 1MB, 1)) MB)" -ForegroundColor Green
if (-not $RuntimeCopied) {
  Write-Host "    note: add -WebView2Source <folder-or-zip> to bundle the WebView2 109 runtime."
}
