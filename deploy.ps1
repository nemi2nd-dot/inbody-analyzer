# InBody Analyzer GitHub Pages Deploy Helper Script

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " InBody Analyzer - GitHub Pages 公開支援" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Gitが利用可能かチェック
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "[エラー] Gitがインストールされていないか、環境変数 PATH に通っていません。" -ForegroundColor Red
    Write-Host "Gitをインストールしてから再度実行してください。" -ForegroundColor Red
    Exit
}

# 2. ローカルGitリポジトリの初期化
if (-not (Test-Path .git)) {
    Write-Host "Gitリポジトリを初期化しています..." -ForegroundColor Yellow
    git init
    git branch -M main
} else {
    Write-Host "既存のGitリポジトリを検出しました。" -ForegroundColor Green
}

# 3. 変更をステージしてコミット
Write-Host "変更内容をコミットしています..." -ForegroundColor Yellow
git add .
git commit -m "feat: InBody Analyzer Web App 初回コミット" -ErrorAction SilentlyContinue

# 4. リモートリポジトリの設定
$currentRemote = git remote -v
if (-not $currentRemote) {
    Write-Host ""
    Write-Host "GitHubで新しいリポジトリ（例: inbody-analyzer）を「空の状態で」作成してください。" -ForegroundColor Yellow
    Write-Host "作成したリポジトリのURL（https://github.com/ユーザー名/リポジトリ名.git）を入力してください。" -ForegroundColor Cyan
    $remoteUrl = Read-Host "GitHubリポジトリURL"
    
    if ($remoteUrl) {
        git remote add origin $remoteUrl
        Write-Host "リモート origin を設定しました: $remoteUrl" -ForegroundColor Green
    } else {
        Write-Host "リポジトリURLが入力されなかったため、処理を中断します。" -ForegroundColor Red
        Exit
    }
} else {
    Write-Host "設定済みのリモートリポジトリを利用します。" -ForegroundColor Green
}

# 5. GitHubへプッシュ
Write-Host ""
Write-Host "GitHubへプッシュを開始します..." -ForegroundColor Yellow
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "=========================================================" -ForegroundColor Green
    Write-Host " プッシュが完了しました！ネット無料公開のための設定手順:" -ForegroundColor Green
    Write-Host "=========================================================" -ForegroundColor Green
    Write-Host "1. GitHub上のリポジトリページを開きます。"
    Write-Host "2. 上部メニューの [Settings] (設定) タブを開きます。"
    Write-Host "3. 左メニューの [Pages] をクリックします。"
    Write-Host "4. [Build and deployment] の [Source] で 'GitHub Actions' を選択します。"
    Write-Host "5. 数分待つと、GitHub Actionsによって自動ビルドとデプロイが完了します！"
    Write-Host "6. [Actions] タブで進捗状況を確認でき、完了すると公開URLが発行されます。"
    Write-Host ""
} else {
    Write-Host "[エラー] プッシュに失敗しました。GitHubの認証情報などを確認してください。" -ForegroundColor Red
}

Read-Host "Enterキーを押して終了します"
