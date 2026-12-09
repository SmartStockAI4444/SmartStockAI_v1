const $=id=>document.getElementById(id);
const REGIMES=['多頭','盤整','空頭'];
const GROUPS=['兩項皆無','僅 MA20 低於 MA60','僅 DD60','兩項同時'];
const PORTS=[['top5_net_return','前5名'],['top10_net_return','前10名'],['top15_net_return','前15名']];
const REQUIRED=['signal_date','entry_date','exit_date','warning_count','warning_flags','market_regime','top5_codes','top5_net_return','top10_codes','top10_net_return','top15_codes','top15_net_return','TAIEX_net_return'];
let cleanRows=[],auditRows=[],summaryRows=[];
function parseCSV(text){
 const rows=[];let row=[],v='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
  if(q){if(c==='"'&&n==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}
  else if(c==='"')q=true;else if(c===','){row.push(v);v='';}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&n==='\n')i++;row.push(v);v='';if(row.some(x=>x!==''))rows.push(row);row=[];}
  else v+=c;
 }
 row.push(v);if(row.some(x=>x!==''))rows.push(row);if(!rows.length)return[];
 const headers=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,''));
 return rows.map(a=>Object.fromEntries(headers.map((k,i)=>[k,(a[i]??'').trim()])));
}
const num=x=>{if(x===undefined||x===null||x==='')return null;const n=Number(x);return Number.isFinite(n)?n:null};
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const med=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),m=Math.floor(b.length/2);return b.length%2?b[m]:(b[m-1]+b[m])/2};
const pct=x=>x===null||x===undefined?'—':(x*100).toFixed(2)+'%';
const flags=r=>String(r.warning_flags||'').split(';').map(x=>x.trim()).filter(Boolean);
function group(r){const a=flags(r).includes('ma20ma60'),b=flags(r).includes('dd60');return a&&b?GROUPS[3]:a?GROUPS[1]:b?GROUPS[2]:GROUPS[0]}
function el(tag,cls,txt){const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x}
function table(headers,rows){const wrap=el('div','table-wrap'),t=el('table'),th=el('thead'),tr=el('tr');headers.forEach(x=>tr.append(el('th','',x)));th.append(tr);t.append(th);const tb=el('tbody');rows.forEach(row=>{const r=el('tr');row.forEach(x=>r.append(el('td','',String(x??'—'))));tb.append(r)});t.append(tb);wrap.append(t);return wrap}
function key(r){return r.signal_date}
function same(a,b){return REQUIRED.every(k=>(a[k]??'')===(b[k]??''))}
function dateOK(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T00:00:00Z'))}
function analyze(filesData){
 let all=[],fileErrors=[];
 for(const item of filesData){
  const rows=parseCSV(item.text);
  if(!rows.length){fileErrors.push(item.name+'：沒有資料');continue}
  const missing=REQUIRED.filter(k=>!(k in rows[0]));
  if(missing.length){fileErrors.push(item.name+'：缺少欄位 '+missing.join('、'));continue}
  rows.forEach((r,i)=>all.push({...r,_source:item.name,_line:i+2}));
 }
 if(!all.length)throw Error(fileErrors.join('；')||'沒有可用資料');
 const groups=new Map();
 all.forEach(r=>{if(!groups.has(key(r)))groups.set(key(r),[]);groups.get(key(r)).push(r)});
 let deduped=[],conflicts=[],duplicates=0;
 for(const [d,arr] of groups){
  if(!dateOK(d)){conflicts.push(...arr.map(r=>({...r,_audit:'日期格式錯誤'})));continue}
  if(arr.every(r=>same(r,arr[0]))){deduped.push(arr[0]);duplicates+=arr.length-1}
  else conflicts.push(...arr.map(r=>({...r,_audit:'同一 signal_date 內容衝突，排除'})));
 }
 deduped.sort((a,b)=>a.entry_date.localeCompare(b.entry_date)||a.signal_date.localeCompare(b.signal_date));
 const invalid=[],intervalOK=[];
 let maxExit='';
 for(const r of deduped){
  const bad=[];
  if(!dateOK(r.entry_date)||!dateOK(r.exit_date)||r.entry_date>r.exit_date)bad.push('進出場日期無效');
  if(!REGIMES.includes(r.market_regime))bad.push('市場環境無效');
  for(const [k] of PORTS)if(num(r[k])===null)bad.push('報酬欄位缺漏：'+k);
  if(num(r.TAIEX_net_return)===null)bad.push('TAIEX_net_return 缺漏');
  if(bad.length){invalid.push({...r,_audit:bad.join('；')});continue}
  if(maxExit && r.entry_date<=maxExit){invalid.push({...r,_audit:'持有區間重疊（進場日未晚於前一筆出場日）'});continue}
  intervalOK.push(r);maxExit=r.exit_date;
 }
 cleanRows=intervalOK.map(r=>({...r,_group:group(r)}));
 auditRows=[
  ...conflicts,
  ...invalid,
  ...cleanRows.map(r=>({...r,_audit:'納入乾淨樣本'}))
 ];
 render({raw:all.length,unique:deduped.length,duplicates,conflicts:conflicts.length,invalid:invalid.length,clean:cleanRows.length,fileErrors});
}
function render(q){
 const dates=cleanRows.map(r=>r.signal_date).sort();
 $('quality').textContent=
`讀取檔案數：${[...new Set(auditRows.map(r=>r._source))].length}
合併原始資料列：${q.raw}
不同 signal_date：${q.unique}
完全重複列（已去重）：${q.duplicates}
同日內容衝突（排除）：${q.conflicts}
日期／欄位錯誤或持有區間重疊（排除）：${q.invalid}
乾淨非重疊觀察：${q.clean}
乾淨樣本日期：${dates[0]||'—'} 至 ${dates.at(-1)||'—'}
市場環境：${REGIMES.map(g=>g+' '+cleanRows.filter(r=>r.market_regime===g).length+'筆').join('／')}
警訊組合：${GROUPS.map(g=>g+' '+cleanRows.filter(r=>r._group===g).length+'筆').join('；')}
${q.fileErrors.length?'檔案問題：'+q.fileErrors.join('；'):'所有成功讀取檔案皆符合必要欄位。'}
唯一鍵：signal_date；來源：使用者上傳的 R2.0 CSV`;
 $('regime').replaceChildren(table(['市場環境','乾淨觀察數','占比'],REGIMES.map(g=>{const n=cleanRows.filter(r=>r.market_regime===g).length;return[g,n,pct(cleanRows.length?n/cleanRows.length:null)]})));
 $('groups').replaceChildren(table(['警訊組合','多頭','盤整','空頭','合計'],GROUPS.map(g=>{const a=cleanRows.filter(r=>r._group===g);return[g,...REGIMES.map(x=>a.filter(r=>r.market_regime===x).length),a.length]})));
 $('returns').replaceChildren();
 PORTS.forEach(([k,label])=>{
  const block=el('div');block.append(el('h3','',label));
  block.append(table(['市場環境','樣本數','平均淨報酬','中位數淨報酬','平均超額報酬','負報酬比例','判讀'],REGIMES.map(reg=>{
   const a=cleanRows.filter(r=>r.market_regime===reg),v=a.map(r=>num(r[k])),ex=a.map(r=>num(r[k])-num(r.TAIEX_net_return));
   return[reg,a.length,pct(avg(v)),pct(med(v)),pct(avg(ex)),pct(a.length?a.filter(r=>num(r[k])<0).length/a.length:null),a.length<5?'樣本不足':'描述性'];
  })));
  $('returns').append(block);
 });
 const auditCounts=[['納入乾淨樣本',cleanRows.length],['完全重複已去重',q.duplicates],['同日內容衝突排除',q.conflicts],['日期／欄位錯誤或區間重疊排除',q.invalid]];
 $('audit').replaceChildren(table(['稽核狀態','筆數'],auditCounts));
 const notes=[];
 if(q.conflicts)notes.push('同一訊號日期存在不同內容，已全部排除，沒有自行挑選版本。');
 if(q.invalid)notes.push('日期、必要欄位錯誤或持有區間重疊的資料已排除於乾淨樣本。');
 const regimeCounts=REGIMES.map(g=>[g,cleanRows.filter(r=>r.market_regime===g).length]);
 const low=regimeCounts.filter(x=>x[1]<5).map(x=>x[0]);
 $('interpretation').replaceChildren(el('p','',`本次合併後有 ${cleanRows.length} 筆乾淨非重疊觀察。完全相同重複列 ${q.duplicates} 筆已去重；衝突及無效資料不納入分析。`));
 $('interpretation').append(el('p','',`目前樣本不足的市場環境：${low.length?low.join('、'):'無'}。每個市場環境至少 5 筆僅是初步描述門檻，不代表統計顯著。`));
 $('interpretation').append(el('div','note','研究定位：R2.6 是資料累積與品質稽核工具，不會自動產生新訊號。未來需重新匯出更新的 R2.0 CSV，再與舊快照合併；本工具會依 signal_date 去重。樣本累積前，不調整 R1.5 評分權重或 R1.9 警訊門檻。'));
 if(notes.length)$('interpretation').append(el('p','warn',notes.join(' ')));
 $('downloadClean').disabled=!cleanRows.length;$('downloadAudit').disabled=!auditRows.length;
 $('results').hidden=false;
 $('status').textContent=`完成：${cleanRows.length} 筆乾淨觀察；重複 ${q.duplicates} 筆；衝突 ${q.conflicts} 筆；無效／重疊 ${q.invalid} 筆。`;
}
function csvDownload(rows,cols,name){
 const esc=x=>'"'+String(x??'').replaceAll('"','""')+'"';
 const txt='\ufeff'+[cols.join(','),...rows.map(r=>cols.map(k=>esc(r[k])).join(','))].join('\r\n');
 const blob=new Blob([txt],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('files').addEventListener('change',async e=>{
 const files=[...e.target.files];if(!files.length)return;
 $('status').textContent=`正在讀取 ${files.length} 個 CSV…`;
 try{const data=await Promise.all(files.map(async f=>({name:f.name,text:await f.text()})));analyze(data)}
 catch(err){$('status').textContent='讀取失敗：'+err.message;$('results').hidden=true}
});
$('downloadClean').addEventListener('click',()=>csvDownload(cleanRows,REQUIRED,'SmartStockAI2_R2_6_Clean_NonOverlap.csv'));
$('downloadAudit').addEventListener('click',()=>csvDownload(auditRows,REQUIRED.concat(['_source','_line','_audit']),'SmartStockAI2_R2_6_Audit.csv'));
