# SmartStockAI 2.0｜空頭選股失敗原因分析 R1.8

## 用途
以 R1.7 匯出的 `SmartStockAI2_R1_7_Bear_Stress_Test.csv` 為訊號來源，讀取同一 GitHub Pages 網域內既有的 `SmartStockAI_MarketData` IndexedDB（唯讀），拆解前 5／前 10／前 15 名組合中的個股淨報酬。

## 重要限制
- 不重新排名、不修改 R1.5 評分、不修改 R1.5 MA60 空頭定義。
- 不寫入或建立任何 IndexedDB，不讀寫模擬帳戶。
- 個股淨報酬 = 出場收盤價 / 進場收盤價 - 1 - 0.585%。
- 逐日訊號的 20 日持有區間重疊，44 筆不是 44 次獨立交易。
- 個股歸因是事後診斷，不是新樣本外驗證，也不保證未來獲利。
- 必須先確認「組合報酬重算核對」大致吻合，才解讀個股拖累排行。

## GitHub 手機上傳
1. 在 `SmartStockAI_v1` 的 `main` 分支建立新資料夾 `SmartStockAI2_R1_8_Bear_Attribution`。
2. 在該資料夾新增／上傳四個檔案：`index.html`、`app.js`、`style.css`、`README.md`。
3. 不要覆蓋根目錄或 R1.7 資料夾中的任何檔案。

## 使用
1. 開啟 GitHub Pages：
   `https://smartstockai4444.github.io/SmartStockAI_v1/SmartStockAI2_R1_8_Bear_Attribution/`
2. 選擇手機下載資料夾中的 R1.7 CSV。
3. 按「讀取既有行情並開始 R1.8 分析」。
4. 檢查重算核對；若需檢查，先不要採信個股拖累排行。
5. 可下載個股歸因 CSV 供後續研究。

## 資料庫
只讀取 `SmartStockAI_MarketData` / `months`，沿用 R1.7 的月 key 與 `[date, close, volume]` 資料格式。
