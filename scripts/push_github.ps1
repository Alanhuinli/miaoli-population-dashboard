# 一鍵推送苗栗縣人口互動式儀表板至 GitHub (Alanhuinli/miaoli-population-dashboard)
Set-Location "C:\Users\USER\.gemini\antigravity\scratch\miaoli-population-dashboard"
$repoUrl = "https://github.com/Alanhuinli/miaoli-population-dashboard.git"

$existingRemote = git remote get-url origin 2>$null
if (-not $existingRemote) {
    git remote add origin $repoUrl
} else {
    git remote set-url origin $repoUrl
}

Write-Host "正在清除舊版過期的本機 GitHub 憑證，並透過官方瀏覽器 OAuth 重新驗證推送..." -ForegroundColor Cyan
cmdkey /delete:git:https://github.com 2>$null | Out-Null
git push -u origin main
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ 成功推送至 GitHub：https://github.com/Alanhuinli/miaoli-population-dashboard" -ForegroundColor Green
} else {
    Write-Host "⚠️ 推送未完成，請於彈出的 GitHub 驗證視窗中點選 Sign in with your browser 完成授權。" -ForegroundColor Yellow
}
