$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$sdkDir = "$env:LOCALAPPDATA\Android\Sdk"
$jdkDir = "$env:LOCALAPPDATA\Android\jdk-21"

$env:JAVA_HOME = $jdkDir
$env:ANDROID_HOME = $sdkDir
$env:ANDROID_SDK_ROOT = $sdkDir
$env:PATH = "$jdkDir\bin;$sdkDir\platform-tools;$env:PATH"

Push-Location $root
try {
  npm.cmd run android:sync
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  Set-Location "$root\android"
  .\gradlew.bat assembleDebug --no-daemon
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  $outDir = "$root\dist-apk"
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
  Copy-Item -Path "$root\android\app\build\outputs\apk\debug\app-debug.apk" -Destination "$outDir\Kora.apk" -Force
  Write-Host "APK gerado em: $outDir\Kora.apk" -ForegroundColor Green
} finally {
  Pop-Location
}
