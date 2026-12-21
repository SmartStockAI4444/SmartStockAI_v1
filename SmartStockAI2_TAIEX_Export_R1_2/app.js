(()=>{'use strict';
const DB_NAME='SmartStockAI2_Research', STORE='market', PREFIX='TAIEX_';
const $=id=>document.getElementById(id);
let rows=[], months=[];
function openExistingDB(){
 return new Promise((resolve,reject)=>{
  if(!('indexedDB' in window)){reject(new Error('此瀏覽器不支援 IndexedDB'));return}
  // 不指定版本，避免觸發 onupgradeneeded；只開啟既有資料庫。
  const req=indexedDB.open(DB_NAME);
  req.onupgradeneeded=()=>{req.transaction.abort();reject(new Error('找不到既有資料庫。請回到原本 TAIEX 模組所在的瀏覽器與網域。'))};
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||new Error('資料庫開啟失敗'));
  req.onblocked=()=>reject(new Error('資料庫目前被其他頁面鎖定，請關閉原 TAIEX 頁面後重試'));
 });
}
function readAll(db){
 return new Promise((resolve,reject)=>{
  if(!db.objectStoreNames.contains(STORE)){reject(new Error('資料庫中找不到 market 資料表'));return}
  const tx=db.transaction(STORE,'readonly'), store=tx.objectStore(STORE), out=[];
  const req=store.openCursor();
  req.onsuccess=e=>{
   const cur=e.target.result;
   if(cur){if(String(cur.key).startsWith(PREFIX))out.push({key:String(cur.key),value:cur.value});cur.continue()}
   else resolve(out);
  };
  req.onerror=()=>reject(req.error||new Error('讀取資料失敗'));
  tx.onerror=()=>reject(tx.error||new Error('資料庫讀取交易失敗'));
 });
}
function validate(records){
 const all=[];
 for(const rec of records){
  const v=rec.value;
  if(!v||!Array.isArray(v.rows))continue;
  const month=String(v.month||rec.key.slice(PREFIX.length));
  months.push(month);
  for(const r of v.rows){
   if(!r||!r.date)continue;
   const d=String(r.date).slice(0,10), open=Number(r.open),high=Number(r.high),low=Number(r.low),close=Number(r.close);
   if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||![open,high,low,close].every(n=>Number.isFinite(n)&&n>0))continue;
   all.push({date:d,open,high,low,close});
  }
 }
 all.sort((a,b)=>a.date.localeCompare(b.date));
 const map=new Map();
 for(const r of all){
  if(map.has(r.date)){
   const old=map.get(r.date);
   if(old.open!==r.open||old.high!==r.high||old.low!==r.low||old.close!==r.close)throw new Error('同一日期存在不同價格：'+r.date+'。為避免錯誤，已停止匯出。');
  }else map.set(r.date,r);
 }
 return [...map.values()];
}
function showStatus(s,ok=false){$('status').textContent=s;$('status').style.color=ok?'#8ce0b2':'#b9cde0'}
async function load(){
 $('readBtn').disabled=true;showStatus('正在以唯讀方式讀取既有資料庫…');
 months=[];
 let db;
 try{
  db=await openExistingDB();
  const recs=await readAll(db);
  rows=validate(recs);
  months=[...new Set(months)].sort();
  if(!rows.length)throw new Error(recs.length
   ? `找到 ${recs.length} 個 TAIEX 月份資料項目，但日期／價格欄位未通過檢查。請回報此訊息。`
   : '資料庫已開啟，但沒有找到 TAIEX_ 月份資料。請確認本工具與原始模組使用相同網域。');
  const from=rows[0].date,to=rows.at(-1).date;
  $('audit').textContent=`資料庫：${DB_NAME}\\n資料表：${STORE}\\n月份資料筆數：${months.length}\\n每日交易資料：${rows.length} 筆\\n日期範圍：${from} 至 ${to}\\n讀取模式：唯讀`;
  $('checks').innerHTML=`<tr><td>月份資料</td><td>${months.length} 個</td></tr><tr><td>有效交易日</td><td>${rows.length} 筆</td></tr><tr><td>重複日期</td><td>已檢查並合併完全相同資料</td></tr><tr><td>資料寫入</td><td>沒有寫入</td></tr>`;
  $('recent').innerHTML=rows.slice(-10).reverse().map(r=>`<tr><td>${r.date}</td><td>${r.open.toFixed(2)}</td><td>${r.high.toFixed(2)}</td><td>${r.low.toFixed(2)}</td><td><b>${r.close.toFixed(2)}</b></td></tr>`).join('');
  $('exportBtn').disabled=false;
  showStatus(`成功讀取 ${rows.length} 筆 TAIEX 交易日資料。`,true);
 }catch(e){rows=[];$('exportBtn').disabled=true;showStatus('讀取失敗：'+(e.message||String(e)));}
 finally{if(db)db.close();$('readBtn').disabled=false;}
}
function csvCell(v){return '"'+String(v??'').replace(/"/g,'""')+'"'}
function exportCSV(){
 if(!rows.length)return;
 const header=['date','open','high','low','close'];
 const lines=[header.join(','),...rows.map(r=>[r.date,r.open.toFixed(2),r.high.toFixed(2),r.low.toFixed(2),r.close.toFixed(2)].map(csvCell).join(','))];
 const blob=new Blob(['\\uFEFF'+lines.join('\\r\\n')],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='SmartStockAI2_TAIEX_Daily_36M.csv';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
 showStatus(`已產生 CSV：${rows.length} 筆交易日資料。請確認手機下載資料夾。`,true);
}
$('readBtn').addEventListener('click',load);
$('exportBtn').addEventListener('click',exportCSV);
})();