$ErrorActionPreference = "Stop"
$root = "C:\Users\rishu\Desktop\MonkeyCode"
$py = "C:\Users\rishu\AppData\Local\Programs\Python\Python312\python.exe"
Set-Location $root
Start-Process -FilePath $py -ArgumentList "main.py","--quick","--no-open" `
  -WorkingDirectory $root `
  -RedirectStandardOutput "$root\audit-report\boot.out.log" `
  -RedirectStandardError "$root\audit-report\boot.err.log" `
  -WindowStyle Hidden -PassThru | Select-Object Id,ProcessName | Format-List
