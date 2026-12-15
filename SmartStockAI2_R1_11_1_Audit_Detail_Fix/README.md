# SmartStockAI 2.0｜R1.11.1 稽核明細修正

## 本版修正
R1.11 原始程式在「排除最高 1 筆」與「排除最高 2 筆」兩個情境都會列出最高報酬事件。因逐筆明細未輸出情境欄位，造成同一事件看起來像重複資料。

本版在逐筆排除明細及匯出 CSV 加入 `scenario`（排除情境）欄位。這些列分屬不同情境，不是重複納入敏感度計算。

## 不變項目
- 不修改 R1.11 的敏感度計算規則與統計結果。
- 不修改 R1.5 評分權重、R1.9 警訊門檻。
- 不連線、不讀寫原交易帳戶或 IndexedDB。
- 只讀取使用者選擇的 R1.10 CSV。

## 使用
1. 將四個檔案放入 GitHub 新資料夾 `SmartStockAI2_R1_11_1_Audit_Detail_Fix`。
2. 開啟 `https://smartstockai4444.github.io/SmartStockAI_v1/SmartStockAI2_R1_11_1_Audit_Detail_Fix/`
3. 匯入 `SmartStockAI2_R1_10_NonOverlap_Events.csv`。
4. 確認逐筆明細有「排除情境」欄位。
5. 可下載 R1.11.1 稽核摘要 CSV。

## 限制
本工具是明細呈現修正，不是新的績效驗證；14 筆事件仍屬小樣本，不可據此宣稱統計顯著或穩定獲利。
