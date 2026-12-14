(() => {
const $ = id => document.getElementById(id);
const required = ['event_no','signal_date','entry_date','exit_date','market_regime','top5_net_return','top10_net_return','top15_net_return','TAIEX_net_return'];
const strategies = [
  {key:'top5_net_return',name:'前5名'},
  {key:'top10_net_return',name:'前10名'},
  {key:'top15_net_return',name:'前15名'}
];
let rows = [], auditRows = [];

function parseCSV(text){
  const out=[]; let row=[], field='', quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i], n=text[i+1];
    if(quoted){ if(c==='"' && n==='"'){field+='"';i++;} else if(c==='"'){quoted=false;} else field+=c; }
    else if(c==='"') quoted=true;
    else if(c===','){row.push(field);field='';}
    else if(c==='\n'){row.push(field);out.push(row);row=[];field='';}
    else if(c!=='\r') field+=c;
  }
  if(field.length||row.length){row.push(field);out.push(row);}
  if(!out.length) throw new Error('CSV 沒有資料。');
  const headers=out.shift().map(x=>x.trim().replace(/^\uFEFF/,''));
  return out.filter(r=>r.some(v=>v.trim()!=='')).map(r=>{
    const o={}; headers.forEach((h,i)=>o[h]=(r[i]??'').trim()); return o;
  });
}
function num(v){const x=Number(v);return Number.isFinite(x)?x:null;}
function pct(x){return x===null?'—':(x*100).toFixed(2)+'%';}
function mean(a){return a.length?a.reduce((s,x)=>s+x,0)/a.length:null;}
function median(a){if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);const m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;}
function table(headers, body){return `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}
function render(data){
  rows=data.map((r,i)=>({...r,_i:i}));
  const errors=[];
  rows.forEach((r,i)=>required.forEach(k=>{if(!(k in r)) errors.push(`第 ${i+1} 列缺少欄位 ${k}`);}));
  if(errors.length) throw new Error(errors.slice(0,5).join('；'));
  rows.forEach(r=>{for(const s of strategies.concat([{key:'TAIEX_net_return'}])) if(num(r[s.key])===null) errors.push(`事件 ${r.event_no} 的 ${s.key} 不是有效數值`);});
  if(errors.length) throw new Error(errors.slice(0,5).join('；'));
  const dates=rows.map(r=>r.signal_date).sort();
  const dup=rows.length-new Set(rows.map(r=>r.signal_date)).size;
  const overlap=[];
  const sorted=[...rows].sort((a,b)=>a.entry_date.localeCompare(b.entry_date));
  for(let i=1;i<sorted.length;i++) if(sorted[i].entry_date<=sorted[i-1].exit_date) overlap.push(sorted[i].event_no);
  $('quality').innerHTML=`事件筆數：<b>${rows.length}</b><br>訊號日期範圍：${dates[0]} 至 ${dates.at(-1)}<br>重複 signal_date：${dup}<br>進出場日期順序錯誤：${rows.filter(r=>!(r.signal_date<=r.entry_date&&r.entry_date<r.exit_date)).length}<br>依 entry_date 排序後的區間重疊提示：${overlap.length} 筆<br>市場環境：${Object.entries(countBy(rows,r=>r.market_regime)).map(([k,v])=>`${k} ${v}`).join('／')}<br><span class="muted">註：日期區間重疊提示依 CSV 的 entry_date/exit_date 作字串日期比較；僅作資料檢查。</span>`;
  const sens=[], excluded=[];
  for(const s of strategies){
    const ordered=[...rows].sort((a,b)=>num(b[s.key])-num(a[s.key]));
    for(const k of [0,1,2]){
      const removed=ordered.slice(0,k), removedSet=new Set(removed.map(r=>r._i));
      const kept=rows.filter(r=>!removedSet.has(r._i));
      const vals=kept.map(r=>num(r[s.key])), bench=kept.map(r=>num(r.TAIEX_net_return));
      sens.push([s.name,k===0?'全部':`排除最高 ${k} 筆`,kept.length,pct(mean(vals)),pct(median(vals)),pct(mean(bench)),pct(mean(vals)-mean(bench)),`${kept.filter((r)=>num(r[s.key])>num(r.TAIEX_net_return)).length}/${kept.length}`]);
      removed.forEach(r=>excluded.push({strategy:s.name,removed_rank:removed.indexOf(r)+1,event_no:r.event_no,signal_date:r.signal_date,return:num(r[s.key]),TAIEX:num(r.TAIEX_net_return),market_regime:r.market_regime}));
    }
  }
  $('sensitivity').innerHTML=table(['組合','情境','剩餘事件','組合平均','組合中位數','配對大盤平均','平均超額','勝過大盤'],sens);
  const regimes=Object.entries(countBy(rows,r=>r.market_regime)).map(([regime,n])=>{
    const rs=rows.filter(r=>r.market_regime===regime);
    return [regime,n,...strategies.map(s=>pct(mean(rs.map(r=>num(r[s.key]))))),pct(mean(rs.map(r=>num(r.TAIEX_net_return))))];
  });
  $('regimes').innerHTML=table(['市場環境','事件數','前5平均','前10平均','前15平均','TAIEX平均'],regimes);
  $('excluded').innerHTML=table(['組合','排除排名','事件','訊號日','該組合報酬','TAIEX報酬','環境'],excluded.map(x=>[x.strategy,x.removed_rank,x.event_no,x.signal_date,pct(x.return),pct(x.TAIEX),x.market_regime]));
  auditRows=[];
  sens.forEach(r=>auditRows.push({type:'sensitivity',strategy:r[0],scenario:r[1],remaining_events:r[2],strategy_mean:r[3],strategy_median:r[4],matched_TAIEX_mean:r[5],mean_excess:r[6],beats_TAIEX:r[7]}));
  excluded.forEach(r=>auditRows.push({type:'excluded_event',...r,return_pct:pct(r.return),TAIEX_pct:pct(r.TAIEX)}));
  const base=rows.length, reg=countBy(rows,r=>r.market_regime);
  const top5= sens.find(r=>r[0]==='前5名'&&r[1]==='全部');
  const top5one=sens.find(r=>r[0]==='前5名'&&r[1]==='排除最高 1 筆');
  const top5two=sens.find(r=>r[0]==='前5名'&&r[1]==='排除最高 2 筆');
  const empty=Object.entries(reg).filter(([k,v])=>v<5).map(([k,v])=>`${k}僅 ${v} 筆`);
  $('interpretation').innerHTML=`本次共有 ${base} 筆事件。<br>前5名平均報酬：${top5[3]}；排除最高1筆後：${top5one[3]}；排除最高2筆後：${top5two[3]}。<br>前5名平均超額報酬（相對同步保留事件的 TAIEX）：全部 ${top5[6]}；排除1筆 ${top5one[6]}；排除2筆 ${top5two[6]}。<br><br>${empty.length?`樣本不足提醒：${empty.join('、')}。`:'各市場環境樣本數均達5筆描述門檻。'}<br><span class="warn">判讀：這是事後敏感度檢查；即使排除極端值後仍為正，也不能視為可事前識別的策略優勢或統計顯著結果。</span>`;
  $('status').textContent=`完成：成功讀取 ${rows.length} 筆 R1.10 事件。`;
  $('download').disabled=false;
}
function countBy(arr,fn){return arr.reduce((o,r)=>{const k=fn(r)||'未標示';o[k]=(o[k]||0)+1;return o;},{});}
$('file').addEventListener('change',async e=>{
  const f=e.target.files[0]; if(!f)return;
  $('status').textContent='正在讀取 CSV…';
  try{const txt=await f.text();const data=parseCSV(txt);render(data);}
  catch(err){$('status').textContent='讀取失敗：'+err.message;$('quality').textContent='請確認選取的是 R1.10 非重疊事件 CSV。';}
});
$('download').addEventListener('click',()=>{
  if(!auditRows.length)return;
  const keys=[...new Set(auditRows.flatMap(o=>Object.keys(o)))];
  const esc=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const csv=[keys.map(esc).join(','),...auditRows.map(o=>keys.map(k=>esc(o[k])).join(','))].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));a.download='SmartStockAI2_R1_11_Extreme_Return_Audit.csv';a.click();URL.revokeObjectURL(a.href);
});
})();