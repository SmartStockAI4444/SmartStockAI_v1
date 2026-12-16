# R1.15 空手機會成本驗證

獨立研究頁面。匯入 R1.10 原始非重疊事件 CSV，以及涵蓋相同日期的 TAIEX 每日收盤 CSV。

支援事件欄位：signal_date、entry_date、exit_date、market_regime、top5_net_return。TAIEX 欄位需包含日期與收盤指數（日期/date/trade_date；收盤指數/收盤/close）。

比較原始策略／多頭限定策略在空手期間持有現金或持有 TAIEX 的情境，另列全期間持有 TAIEX 基準。事件整段報酬只於出場日入帳，事件內無每日持倉價格，因此不能計算完整每日股票組合回撤。未計交易成本、滑價、稅費及股息。

部署：將四個檔案放在 GitHub Pages 的 SmartStockAI2_R1_15_Idle_Opportunity_Cost 資料夾。
