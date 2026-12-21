# SmartStockAI2 TAIEX CSV Export R1.2.1

## 修正內容
修正 R1.2 匯出工具日期驗證的正規表示式跳脫錯誤。原版把 `YYYY-MM-DD` 日期誤判為無效，導致有效資料列全部被排除。

## 使用方式
將本資料夾四個檔案完整覆蓋 GitHub Pages 中原本 `SmartStockAI2_TAIEX_Export_R1_2` 資料夾的四個檔案。開啟原網址後按「讀取已保存的 TAIEX 資料」。

## 原始資料保護
仍使用唯讀交易讀取 `SmartStockAI2_Research` / `market`，不建立、不升級、不寫入或刪除資料庫內容。
