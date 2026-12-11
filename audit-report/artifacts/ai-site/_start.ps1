$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cmdPath = Join-Path $scriptDir '_serve.cmd'
$p = Start-Process -FilePath $cmdPath -WindowStyle Hidden -PassThru
$p.Id | Set-Content -Path (Join-Path $scriptDir '_launcher.pid') -Encoding ascii
Write-Output ("launcher_pid=" + $p.Id)
