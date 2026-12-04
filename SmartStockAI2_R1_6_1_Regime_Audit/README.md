# SmartStockAI 2.0｜市場環境歷史診斷 R1.6.1

## 本版修正
R1.6 先排除無法分類日期，再對剩餘列切分 70%／30%。這會使樣本外起點可能偏離 R1.5。R1.6.1 改為完全沿用 R1.5 的流程：
1. 先建立 R1.5 可用訊號日期：`for (let i=120; i<dates.length-HOLD-1; i++)`，其中 `HOLD=20`。
2. 以完整可用訊號日期數計算 `cut=Math.floor(eligible.length*0.7)`。
3. 固定樣本外起點為 `eligible[cut]`。
4. 再逐日套用 R1.5 完全相同的 MA60 分類；無法分類者列為「資料不足」，不移動切分界線，也不當成盤整。

## 分類規則（完全沿用 R1.5）
- 多頭：訊號日 TAIEX 收盤高於 MA60，且目前 MA60 高於 20 個交易日前的 MA60。
- 空頭：訊號日 TAIEX 收盤低於 MA60，且目前 MA60 低於 20 個交易日前的 MA60。
- 其他情況：盤整。

## 輸出
- 全期間、形成期、樣本外的多頭／空頭／盤整／資料不足日期數。
- R1.5 固定日期切分界線及樣本外起始訊號日。
- 嚴格空頭條件的連續日期區間。
- 月度環境分布。

注意：統計單位是大盤可用訊號日期，不是股票排名成功的訊號筆數，也不是交易績效。

## 資料庫（唯讀）
`SmartStockAI2_Research` / `market`，key `TAIEX_YYYYMM01`；支援每筆資料的 `date`、`close` 欄位或陣列第 0 欄日期、第 4 欄收盤。
不建立、不寫入、不覆蓋任何資料庫，不讀寫股票行情資料或模擬帳戶。

## 部署
在 `SmartStockAI_v1` 的 `main` 分支建立新資料夾 `SmartStockAI2_R1_6_1_Regime_Audit`，上傳 `index.html`、`style.css`、`app.js`、`README.md`。不要覆蓋 R1.5、R1.6 或其他版本。

測試網址：
`https://smartstockai4444.github.io/SmartStockAI_v1/SmartStockAI2_R1_6_1_Regime_Audit/`
