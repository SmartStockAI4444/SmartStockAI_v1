# SmartStockAI 2.0｜R1.11 極端報酬敏感度檢查

## 用途
讀取 R1.10 匯出的 `SmartStockAI2_R1_10_NonOverlap_Events.csv`，檢查前5／前10／前15名報酬是否過度依賴少數極端正報酬事件。

## 研究規則
- 每個組合各自依報酬由高至低排序。
- 分別呈現全部事件、排除最高1筆、排除最高2筆。
- 排除某組合的事件時，TAIEX 同步排除相同事件，維持配對比較。
- 另按 CSV 的 `market_regime` 顯示原始樣本描述統計。
- 不修改 R1.5 評分權重、R1.9 警訊門檻或任何資料庫。

## 使用方式
1. 將本資料夾四個檔案放入 GitHub 新資料夾 `SmartStockAI2_R1_11_Extreme_Return_Audit`。
2. 開啟 GitHub Pages：
   `https://smartstockai4444.github.io/SmartStockAI_v1/SmartStockAI2_R1_11_Extreme_Return_Audit/`
3. 選擇 R1.10 匯出的 CSV。
4. 檢查敏感度表、市場環境表及逐筆排除明細。
5. 可下載 R1.11 稽核摘要 CSV。

## 限制
- 本工具只分析輸入 CSV 的報酬欄位，不重新抓取行情，也不重新計算個股價格報酬。
- 報酬的價格來源、成本、除權息及成交日仍須回查原始資料及程式。
- 排除極端值是事後敏感度測試，不代表事前可辨識。
- 小樣本、環境分布不均，不可宣稱統計顯著或穩定獲利。
- 完全獨立靜態頁面，不連線、不讀寫原交易帳戶或 IndexedDB。
