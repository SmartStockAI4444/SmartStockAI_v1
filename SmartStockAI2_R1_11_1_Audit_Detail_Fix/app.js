(() => {
const $=id=>document.getElementById(id);
const required=['event_no','signal_date','entry_date','exit_date','market_regime','top5_net_return','top10_net_return','top15_net_return','TAIEX_net_return'];
const strategies=[{key:'top5_net_return',name:'前5名'},{key:'top10_net_return',name:'前10名'},{key:'top15_net_return',name:'前15名'}];
let auditRows=[];
function parseCSV(t){const a=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){let c=t[i],n=t[i+1];if(q){if(c==='"'&&n==='"'){f+='"';i++}else if(c==='"')q=false;else f+=c}else if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'){r.push(f);a.push(r);r=[];f=''}else if(c!=='\r')f+=c}if(f.length||r.length){r.push(f);a.push(r)}if(!a.length)throw Error('CSV 沒有資料');const h=a.shift().map(x=>x.trim().replace(/^\uFEFF/,''));return a.filter(x=>x.some(v=>v.trim())).map(x=>Object.fromEntries(h.map((k,i)=>[k,(x[i]??'').trim()])));}
const n=v=>{let x=Number(v);return Number.isFinite(x)?x:null}, p=x=>x===null?'—':(x*100).toFixed(2)+'%', avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null, med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
function tbl(h,rs){return `<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr>${r.map(x=>`<td>${x??''}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function render(data){
const errs=[];data.forEach((r,i)=>required.forEach(k=>{if(!(k in r))errs.push(`第${i+1}列缺少${k}`)}));if(errs.length)throw Error(errs.slice(0,5).join('；'));
data.forEach(r=>[...strategies.map(s=>s.key),'TAIEX_net_return'].forEach(k=>{if(n(r[k])===null)errs.push(`事件${r.event_no}的${k}不是有效數值`)}));if(errs.length)throw Error(errs.slice(0,5).join('；'));
const dates=data.map(r=>r.signal_date).sort(),dups=data.length-new Set(data.map(r=>r.signal_date)).size;
const regimes=data.reduce((o,r)=>(o[r.market_regime]=(o[r.market_regime]||0)+1,o),{});
$('quality').innerHTML=`事件筆數：<b>${data.length}</b><br>訊號日期：${dates[0]} 至 ${dates.at(-1)}<br>重複 signal_date：${dups}<br>市場環境：${Object.entries(regimes).map(([k,v])=>`${k} ${v}`).join('／')}<br><br>明細識別方式：組合＋排除情境＋排除排名。`;
const sens=[],excluded=[];
for(const s of strategies){const ordered=[...data].sort((a,b)=>n(b[s.key])-n(a[s.key]));for(const k of [0,1,2]){const removed=ordered.slice(0,k),set=new Set(removed);const kept=data.filter(r=>!set.has(r));const vals=kept.map(r=>n(r[s.key])),bench=kept.map(r=>n(r.TAIEX_net_return));sens.push([s.name,k?`排除最高 ${k} 筆`:'全部',kept.length,p(avg(vals)),p(med(vals)),p(avg(bench)),p(avg(vals)-avg(bench)),`${kept.filter(r=>n(r[s.key])>n(r.TAIEX_net_return)).length}/${kept.length}`]);removed.forEach((r,i)=>excluded.push({strategy:s.name,scenario:`排除最高 ${k} 筆`,removed_rank:i+1,event_no:r.event_no,signal_date:r.signal_date,return:n(r[s.key]),TAIEX:n(r.TAIEX_net_return),market_regime:r.market_regime}));}}
$('sensitivity').innerHTML=tbl(['組合','情境','剩餘事件','組合平均','組合中位數','配對大盤平均','平均超額','勝過大盤'],sens);
$('excluded').innerHTML=tbl(['組合','排除情境','排除排名','事件','訊號日','策略報酬','TAIEX報酬','環境'],excluded.map(x=>[x.strategy,x.scenario,x.removed_rank,x.event_no,x.signal_date,p(x.return),p(x.TAIEX),x.market_regime]));
auditRows=[];sens.forEach(r=>auditRows.push({type:'sensitivity',strategy:r[0],scenario:r[1],remaining_events:r[2],strategy_mean:r[3],matched_TAIEX_mean:r[5],mean_excess:r[6],beats_TAIEX:r[7]}));excluded.forEach(x=>auditRows.push({type:'excluded_event',...x,return_pct:p(x.return),TAIEX_pct:p(x.TAIEX)}));
const a=sens.find(x=>x[0]==='前5名'&&x[1]==='全部'),b=sens.find(x=>x[0]==='前5名'&&x[1]==='排除最高 1 筆'),c=sens.find(x=>x[0]==='前5名'&&x[1]==='排除最高 2 筆');
$('interpretation').innerHTML=`本次共 ${data.length} 筆事件。<br>前5名平均報酬：${a[3]}；排除最高1筆：${b[3]}；排除最高2筆：${c[3]}。<br>前5名平均超額報酬：${a[6]}、${b[6]}、${c[6]}。<br><span class="warn">本版修正的是明細情境標示，不改變原始計算結果。樣本數少，僅供研究，不代表穩定獲利。</span>`;
$('status').textContent=`完成：成功讀取 ${data.length} 筆事件；逐筆排除明細 ${excluded.length} 列（情境已標示）。`;$('download').disabled=false;
}
$('file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;$('status').textContent='正在讀取 CSV…';try{render(parseCSV(await f.text()))}catch(err){$('status').textContent='讀取失敗：'+err.message}});
$('download').addEventListener('click',()=>{if(!auditRows.length)return;const keys=[...new Set(auditRows.flatMap(x=>Object.keys(x)))],esc=v=>`"${String(v??'').replace(/"/g,'""')}"`;const csv=[keys.map(esc).join(','),...auditRows.map(o=>keys.map(k=>esc(o[k])).join(','))].join('\r\n');const u=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='SmartStockAI2_R1_11_1_Audit_Detail_Fix.csv';a.click();URL.revokeObjectURL(u)});
})();