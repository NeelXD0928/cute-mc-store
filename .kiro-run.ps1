Set-Location "e:\my creations\webstore"
$log = "e:\my creations\webstore\run.txt"
"== stop dev server ==" | Out-File -Encoding utf8 $log
$lines = netstat -ano | Select-String -Pattern 'LISTENING' | Where-Object { $_.Line -match ':300[0-9]\s' }
foreach ($p in ($lines | ForEach-Object { ($_.Line.Trim() -split '\s+')[-1] } | Sort-Object -Unique)) {
  $proc = Get-Process -Id $p -ErrorAction SilentlyContinue
  if ($proc -and $proc.ProcessName -eq 'node') { Stop-Process -Id $p -Force; "stopped $p" | Out-File -Append -Encoding utf8 $log }
}
Start-Sleep 3
"== db push ==" | Out-File -Append -Encoding utf8 $log
cmd /c "npx.cmd prisma db push >> run.txt 2>&1"
"DBPUSH_EXIT=$LASTEXITCODE" | Out-File -Append -Encoding utf8 $log
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
"== build ==" | Out-File -Append -Encoding utf8 $log
cmd /c "npx.cmd next build > build.txt 2>&1"
"BUILD_EXIT=$LASTEXITCODE" | Out-File -Append -Encoding utf8 $log
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
"== start dev ==" | Out-File -Append -Encoding utf8 $log
Start-Process -WindowStyle Hidden -FilePath cmd.exe -ArgumentList '/c npm.cmd run dev > dev.log 2>&1' -WorkingDirectory "e:\my creations\webstore"
Start-Sleep 15
for ($i = 0; $i -lt 20; $i++) {
  $code = & curl.exe -s -o NUL -w "%{http_code}" --max-time 120 http://127.0.0.1:3000/api/store
  if ($code -eq "200") { break }
  Start-Sleep 5
}
"store api: $code" | Out-File -Append -Encoding utf8 $log
"== upload test ==" | Out-File -Append -Encoding utf8 $log
cmd /c "node .kiro-upload-test.mjs >> run.txt 2>&1"
"RUN_DONE" | Out-File -Append -Encoding utf8 $log
