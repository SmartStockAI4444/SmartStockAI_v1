SmartStockAI 2.0｜R2.6 多檔讀取數顯示修正

本修正版只修正 app.js 的檔案數統計：
- 顯示「選取檔案數」
- 顯示「成功讀取檔案數」
- 成功讀取數在每個 CSV 通過必要欄位檢查後計數，不再從去重後的資料列反推來源檔案數。
- 完全重複資料仍依 signal_date 去重；其他研究規則不變。
- 不修改 R2.0 CSV、資料庫、評分權重、警訊門檻或模擬帳戶。

安裝方式：
1. 解壓縮本 ZIP。
2. 開啟 GitHub：SmartStockAI4444/SmartStockAI_v1/main/SmartStockAI2_R2_6_NonOverlap_Accumulator/
3. 點選 app.js，再按鉛筆編輯，將原內容全選刪除，貼上 ZIP 內 app.js 完整內容。
4. 按 Commit changes。
5. 重新開啟 R2.6 頁面並重新選取兩個 CSV 測試。

預期：兩個 CSV 均符合必要欄位時，顯示「選取檔案數：2」「成功讀取檔案數：2」。如果兩份內容完全相同，仍應顯示 54 原始列、27 個不同 signal_date、27 筆重複、27 筆乾淨觀察。
