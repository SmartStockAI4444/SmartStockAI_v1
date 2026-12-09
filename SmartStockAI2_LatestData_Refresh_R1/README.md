# SmartStockAI 2.0｜最新行情補充模組 R1

## 用途
在原 SmartStockAI_v1 GitHub Pages 同一網域下，補充目前月份的 50 檔股票日行情與 TAIEX 日指數資料。

## 安全範圍
- 股票資料：既有 IndexedDB `SmartStockAI_MarketData` / object store `months`
- 大盤資料：既有 IndexedDB `SmartStockAI2_Research` / object store `market`
- 只更新本月 key：`代碼_YYYYMM01` 與 `TAIEX_YYYYMM01`
- 合併既有本月資料，不刪除其他日期
- 不開啟、不寫入紙上帳戶、交易紀錄、評分或研究結果
- 若任一資料庫／object store 不存在，模組會停止，不會自行建立

## 安裝
1. 解壓縮 ZIP。
2. 在 GitHub `SmartStockAI_v1` 的 `main` 分支建立新資料夾：`SmartStockAI2_LatestData_Refresh_R1`
3. 將資料夾內 `index.html`、`app.js`、`style.css`、`README.md` 四個檔案上傳到該資料夾。
4. 不要覆蓋 repository 根目錄任何檔案。

## 開啟
`https://smartstockai4444.github.io/SmartStockAI_v1/SmartStockAI2_LatestData_Refresh_R1/`

必須使用原研究頁曾建立兩個 IndexedDB 的同一個瀏覽器、同一個網域。建議先關閉其他 SmartStockAI 分頁。

## 執行後檢查
看股票成功數與 TAIEX 是否成功。若有失敗，先不要重複大量操作，保留結果畫面回報。
完成後回到原研究頁重新整理，查看「資料讀取與研究診斷」最新日期、有效交易日與可用前瞻日期。

## 限制
此版只補目前月份，不回補過去月份。官方資料尚未公布的交易日不會自行推算。手機瀏覽器實際 API/CORS 行為仍須以使用者端執行結果確認。
