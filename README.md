# 日本語學院・Nihongo Academy（PWA）

純 HTML/CSS/JS，免費、無伺服器；學習資料只存在你的裝置（localStorage）。

## 本機測試
`python3 -m http.server 8080` 後開 http://localhost:8080 （雙擊 index.html 無法使用 Service Worker）。

## GitHub Pages 部署
1. 建立 Public repo，上傳全部檔案（index.html、css、js、icons、manifest.json、service-worker.js；`.github` 若上傳不到可略過）。
2. Settings › Pages：Source 選 GitHub Actions；若沒上傳 workflow，改選 Deploy from a branch › main › / (root)。
3. 網址：`https://<帳號>.github.io/<repo名>/`。所有資源皆為相對路徑，子路徑可用。

## iPhone 安裝
Safari 開啟網址 › 分享 › 加入主畫面。首次需連網，之後可離線。

## 備份
個人中心：匯出 JSON；若 iPhone 下載沒反應，用「複製備份文字」存到備忘錄，再用「從文字匯入」。

## 新增課程
`js/data.js`（g01～g03）、`js/n5b.js`（g04～g05 與 N5 大綱）、`js/n5c.js`（g06～g07）：新增 `D.lessons.gXX`、加入 `D.order` 與 `D.curriculum`。
更新網站後需開 App 兩次才見新版；要強制更新請改 `service-worker.js` 的 `nihongo-v5`。

## N5 目前進度（22 堂可學）
- G01～G07：動詞基本變化、名詞句、助詞、數字時刻、形容詞、て形、ない形。
- G08～G18：は・が、助詞擴充、日期星期、數量詞與價格、比較、辭書形、願望邀請、請求許可禁止、指示詞、存在句、疑問詞。
- G19～G21：基礎漢字、短文閱讀、日常聽力。
- G22：全範圍自製綜合模擬。
- 每堂包含情境、詞彙、教學例句、常見錯誤、練習與測驗；G19～G21 另有加強題。
- N5 合計 22 堂、302 題（依目前課程資料生成）；通過條件：總分 ≥75%，且每個考核分類 ≥50%。
## 部署方式
目前 repository 的預設分支是 `main`，目前專案根目錄沒有 `.github/workflows` 部署 workflow。若使用 GitHub Pages 的 Branch 部署方式，請在 Settings › Pages 選 **Deploy from a branch**，Branch 選 `main`，Folder 選 `/(root)`。若未來加入 GitHub Actions workflow，再依該 workflow 調整設定；不要同時啟用兩種部署方式。

N5 擴充目前先提交於 `ui-2.0-industrial-orange` 分支；合併到 `main` 前，不會自動反映在以 `main` 部署的網站。
## 後續擴充（不屬於目前 N5 課程清單）
Boss 挑戰、更多實戰情境、語音辨識與自動口說評分仍可獨立擴充；目前聽力與跟讀使用裝置日文語音合成，不等同真人錄音或發音評分。
N4～N1 尚未開始（大綱中不放空殼）。
