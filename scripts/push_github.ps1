# 一鍵推送苗栗縣人口互動式儀表板至 GitHub
# 步驟 1：先在您的 Chrome 瀏覽器開啟 https://github.com/new 建立名為 miaoli-population-dashboard 的空 Repository（不要勾選 README）
# 步驟 2：執行此腳本即可自動推送完整程式碼、官方實測資料與 Power BI 星型模型！

Set-Location "C:\Users\USER\.gemini\antigravity\scratch\miaoli-population-dashboard"
$repoUrl = "https://github.com/Alanhuinli/miaoli-population-dashboard.git"

$existingRemote = git remote get-url origin 2>$null
if (-not $existingRemote) {
    git remote add origin $repoUrl
} else {
    git remote set-url origin $repoUrl
}

Write-Host "正在推送至 $repoUrl ..." -ForegroundColor Cyan
git push -u origin main
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ 成功推送至 GitHub：https://github.com/Alanhuinli/miaoli-population-dashboard" -ForegroundColor Green
} else {
    Write-Host "⚠️ 請確認您已在 https://github.com/new 建立空的 miaoli-population-dashboard 專案後再重試。" -ForegroundColor Yellow
}
