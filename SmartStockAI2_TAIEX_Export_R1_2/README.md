# SmartStockAI2 TAIEX CSV Export R1.2

## 用途
以唯讀方式讀取既有 IndexedDB：`SmartStockAI2_Research`，object store：`market`，僅讀取 key 以 `TAIEX_` 開頭的月份資料，匯出每日 OHLC CSV。

## 使用
1. 將本資料夾四個檔案部署在同一 GitHub Pages repository 的獨立資料夾。
2. 必須使用曾經保存 TAIEX 資料的同一瀏覽器、同一 origin（相同 scheme/host/port）。
3. 開啟頁面，按「讀取已保存的 TAIEX 資料」。
4. 確認月份與交易日筆數後，按「匯出全部 TAIEX 每日資料 CSV」。

## 安全
- 不呼叫網路 API，不重新下載資料。
- 不建立資料庫、不升級資料庫、不寫入或刪除任何資料。
- 讀取失敗時不會清除資料。
- CSV 欄位：date,open,high,low,close；日期為西元 YYYY-MM-DD。

## 部署路徑建議
`SmartStockAI2_TAIEX_Export_R1_2`
