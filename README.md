# 日本語學院・Nihongo Academy

以繁體中文教學的日語學習 PWA。使用 HTML、CSS、JavaScript，無需後端；學習資料保存在使用者裝置的 LocalStorage。

## 目前課程範圍

| 學習路線 | 課程 | 測驗 |
|---|---:|---:|
| 入門：文字、發音、基礎詞彙 | 15 堂 | 150 題 |
| JLPT N5 學習課程 | 23 堂（G01～G23） | 319 題 |
| JLPT N4 學習課程 | 37 堂（N4-01～N4-37） | 555 題 |
| JLPT N3 學習課程（第一單元） | 4 堂（N3-01～N3-04） | 48 題 |
| **目前已實作** | **79 堂** | **1,072 題** |

另有 10 題混合式聽力挑戰（5 題單字、5 題情境句），以及 18 種入門至 N4 的對話情境；每種情境提供逐句語音、假名／中文提示與理解測驗。

入門課程與 JLPT 級別是不同學習路線。入門課程不會鎖住 N5；N4 需完成 N5 後解鎖，N3 需完成 N4 後解鎖。N3 目前開放第一單元，其餘單元仍在建置。

目前 N5 內容涵蓋名詞句、助詞、數字與時間、形容詞、動詞變化、指示詞、存在句、疑問詞、基礎漢字、閱讀、聽力及自製綜合練習。N4 目前有三十七堂課，涵蓋辭書形、普通形、可能形、意向形、計畫表達、經驗句、活動列舉、同時動作、嘗試與事先準備、完成與遺憾、授受表現、程度與難易、義務與許可、樣態推測、習慣與能力變化、個人決定與外部安排、建議、推測、原因與逆接、期間與期間內、動作階段、合理推測、目的與目標、條件表達、讓步、轉述指示、傳聞、らしい的推測與典型特徵、てある的結果狀態、ばかり的剛完成與反覆、しか的限定、のに的逆接、おかげで／せいで的原因評價、ようとする的意圖與嘗試；受身形與使役形。課程與題目為自行編寫的教學內容，不是官方 JLPT 試題，也不代表官方考試分數。

課程測驗通過條件：總正確率至少 75%，且每個考核分類至少 50%。

## 專案結構

- `index.html`：入口與 JavaScript 載入順序。
- `css/style.css`：介面與響應式樣式。
- `js/data.js`：共用資料、G01～G03、單字及初始課程目錄。
- `js/n5b.js`：G04～G05。
- `js/n5c.js`：G06～G07。
- `js/n5d.js`：G08～G23 與 N5 課程順序。
- `js/n4.js`：N4-01～N4-05，建立 N4 課程目錄與前五堂課。
- `js/n4b.js`：N4-06～N4-08，經驗句、活動列舉與同時動作。
- `js/n4c.js`：N4-09～N4-10，嘗試與事先準備。
- `js/n4d.js`：N4-11～N4-15，完成與遺憾、授受表現、程度與難易、義務與許可、樣態推測。
- `js/n4e.js`：N4-16～N4-20，習慣與能力變化、個人決定與外部安排、建議、推測、原因與逆接。
- `js/n4f.js`：N4-21～N4-25，期間與期間內、動作階段、合理推測、目的與目標、條件表達。
- `js/n4g.js`：N4-26～N4-30，讓步、轉述指示、傳聞、らしい的推測與典型特徵、てある的結果狀態。
- `js/n4h.js`：N4-31～N4-37，ばかり、しか、のに、おかげで／せいで、ようとする、受身形、使役形。
- `js/n3.js`：N3-01～N3-04，習慣變化、個人決定與外部安排、合理推測、わけ系列表現。
- `js/basics.js`：入門 b01～b15。
- `js/practice.js`：18 種對話情境與理解測驗資料。
- `js/grammar.js`：N5～N1 文法知識圖譜資料層；由已建立課程產生 N5、N4、N3 知識節點，N2～N1 保留規劃狀態。
- `js/app.js`：課程、測驗、XP、複習、學習紀錄及介面邏輯。
- `service-worker.js`：PWA 快取與離線支援。
- `tests/curriculum-integrity.js`：課程、測驗與情境資料完整性檢查。
- `tests/browser-smoke.cjs`：課程、聽力挑戰、情境練習、LocalStorage 與 PWA 的瀏覽器互動測試。

## 本機測試

需要安裝 Node.js。於專案根目錄執行：

```bash
node tests/curriculum-integrity.js
```

此檢查會驗證課程數量、課程目錄引用、單字連結、教學欄位、例句拆解、題型結構、選項與答案索引、解析、考核分類題數，以及總題數。

瀏覽器互動測試使用 Playwright，可在本機依序執行：

```bash
npm install --no-save playwright@1.56.1
npx playwright install chromium
python3 -m http.server 8080
```

另開終端機執行：

```bash
node tests/browser-smoke.cjs
```

此測試會以 Chromium 行動版尺寸與桌面尺寸走過聽力挑戰、情境練習、79 堂課及全部 1,072 題，並檢查解鎖、批改、XP、成就、LocalStorage、版面溢位及 PWA 離線入口。行動版是瀏覽器模擬，不等同 iPhone Safari 真機測試。

## 自動完整性檢查

`.github/workflows/curriculum-integrity.yml` 會在推送至指定分支及建立指向 `main` 或 `ui-2.0-industrial-orange` 的 Pull Request 時，自動執行課程完整性與 Playwright 瀏覽器冒煙測試。這是品質檢查 workflow，不負責部署 GitHub Pages；網站仍使用下方的 Branch 部署設定。

若要測試 PWA 與 Service Worker，請使用本機 HTTP 伺服器，不要直接雙擊 `index.html`：

```bash
python3 -m http.server 8080
```

再以瀏覽器開啟 `http://localhost:8080`。

## GitHub Pages 部署

目前採用 GitHub Pages 的 Branch 部署方式：

1. Repository Settings → Pages。
2. Source 選擇 **Deploy from a branch**。
3. Branch 選擇 `ui-2.0-industrial-orange`，資料夾選 `/(root)`。
4. 儲存後等待 Pages 部署完成。

目前根目錄沒有 GitHub Actions Pages 部署 workflow。不要在沒有確認的情況下切換成 Actions 部署。

網站使用相對路徑，支援 GitHub Pages 專案子路徑部署。

## iPhone 安裝與更新

1. 使用 iPhone Safari 開啟 GitHub Pages 網址。
2. 點選分享 → 加入主畫面。
3. 首次載入需要網路；快取完成後可使用已快取內容離線瀏覽。

每次修改會影響離線內容的靜態資源時，需同步更新 `service-worker.js` 的快取版本字串與快取檔案清單。更新後應在連網狀態重新開啟網站／App，確認新版已載入。**不要清除網站資料或 LocalStorage 來處理版本更新。**

## 學習資料與備份

- LocalStorage key：`nihongo-academy-v1`。
- XP、課程完成狀態、測驗紀錄、複習排程與個人設定都保存在裝置端。
- 修改資料結構時，必須保留既有 key 與向後相容性；不得在一般更新中重設使用者資料。
- 可在個人中心匯出 JSON 備份，必要時再匯入還原。

## 新增與維護課程

1. 確認課程 ID、課程目錄與解鎖順序。
2. 保持課程資料符合 `app.js` 使用的欄位格式。
3. 每題必須有明確題幹、正確答案、解析與考核分類。
4. 選擇題不可有空白或重複選項；輸入題要列出合理且有限的可接受答案。
5. 每個考核分類至少配置兩題，避免單題決定整個分類是否通過。
6. 修改課程後執行 `node tests/curriculum-integrity.js`，並另做瀏覽器互動測試。
7. 不要改動 `nihongo-academy-v1`，也不要以清除快取或 LocalStorage 作為一般更新方式。

## 後續開發原則

Phase 3 起以 N5～N1 五級架構為長期目標：先建立文法知識圖譜與跨級別關聯，再依序完成 N3、N2、N1 正式教材。N3 第一單元已開放，後續課程依單元逐步擴充。尚未編寫及審核的級別只顯示規劃狀態，不會冒充已完成教材。JLPT 專用考試中心待各級別教材完成並經品質檢查後再開發。
