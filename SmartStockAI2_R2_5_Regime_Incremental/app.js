const $=id=>document.getElementById(id);
const GROUPS=['兩項皆無','僅 MA20 低於 MA60','僅 DD60','兩項同時'];
const REGIMES=['多頭','盤整','空頭'];
const PORTS=[['top5_net_return','前5名'],['top10_net_return','前10名'],['top15_net_return','前15名']];
let outputRows=[];
function parseCSV(text){const rows=[];let row=[],v='',q=false;for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(q){if(c==='"'&&n==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}else if(c==='"')q=true;else if(c===','){row.push(v);v='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&n==='\n')i++;row.push(v);v='';if(row.some(x=>x!==''))rows.push(row);row=[];}else v+=c;}row.push(v);if(row.some(x=>x!==''))rows.push(row);if(!rows.length)return[];const h=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,''));return rows.map(a=>Object.fromEntries(h.map((k,i)=>[k,(a[i]??'').trim()])))}
const num=x=>{if(x===undefined||x===null||x==='')return null;const z=Number(x);return Number.isFinite(z)?z:null};
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const med=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),m=Math.floor(b.length/2);return b.length%2?b[m]:(b[m-1]+b[m])/2};
const pct=x=>x===null||x===undefined?'—':(x*100).toFixed(2)+'%';
const flags=r=>String(r.warning_flags||'').split(';').map(x=>x.trim()).filter(Boolean);
function group(r){const a=flags(r).includes('ma20ma60'),b=flags(r).includes('dd60');return a&&b?GROUPS[3]:a?GROUPS[1]:b?GROUPS[2]:GROUPS[0]}
function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x}
function makeTable(headers,rows){const wrap=el('div','table-wrap'),t=el('table'),head=el('thead'),tr=el('tr');headers.forEach(h=>tr.append(el('th','',h)));head.append(tr);t.append(head);const body=el('tbody');rows.forEach(r=>{const tr=el('tr');r.forEach(v=>tr.append(el('td','',String(v??'—'))));body.append(tr)});t.append(body);wrap.append(t);return wrap}
function analyze(raw){
 const required=['signal_date','warning_flags','market_regime','top5_net_return','top10_net_return','top15_net_return','TAIEX_net_return'];
 const missing=required.filter(k=>!(k in (raw[0]||{})));if(missing.length)throw Error('CSV 缺少必要欄位：'+missing.join('、'));
 const valid=raw.filter(r=>r.signal_date&&REGIMES.includes(r.market_regime)&&PORTS.every(([k])=>num(r[k])!==null)&&num(r.TAIEX_net_return)!==null).map(r=>({...r,_group:group(r)}));
 if(!valid.length)throw Error('沒有符合日期、市場環境及報酬欄位的有效觀察');
 const dates=valid.map(r=>r.signal_date).sort();
 $('quality').textContent=`原始資料列：${raw.length}\n有效觀察：${valid.length}\n訊號日期：${dates[0]} 至 ${dates.at(-1)}\n市場環境：${REGIMES.map(g=>g+' '+valid.filter(r=>r.market_regime===g).length+'筆').join('／')}\n警訊組合：${GROUPS.map(g=>g+' '+valid.filter(r=>r._group===g).length+'筆').join('；')}\n分析方向：固定警訊組合，檢查市場環境差異\n來源：使用者上傳的 R2.0 非重疊 CSV`;
 $('distribution').replaceChildren(makeTable(['警訊組別','多頭','盤整','空頭','合計'],GROUPS.map(g=>{const a=valid.filter(r=>r._group===g);return[g,...REGIMES.map(reg=>a.filter(r=>r.market_regime===reg).length),a.length]})));
 const root=$('stratified');root.replaceChildren();outputRows=[];
 PORTS.forEach(([key,label])=>{
   const section=el('div','group');section.append(el('h3','',label+'｜固定警訊組合內比較'));
   GROUPS.forEach(g=>{
     const base=valid.filter(r=>r._group===g);
     const rows=REGIMES.map(reg=>{
       const a=base.filter(r=>r.market_regime===reg),v=a.map(r=>num(r[key])),ex=a.map(r=>num(r[key])-num(r.TAIEX_net_return));
       const o={portfolio:label,warning_group:g,regime:reg,n:a.length,mean:avg(v),median:med(v),excess:avg(ex),negative:a.length?a.filter(r=>num(r[key])<0).length/a.length:null};
       outputRows.push(o);
       return[reg,a.length,pct(o.mean),pct(o.median),pct(o.excess),pct(o.negative),a.length<5?'樣本不足':'描述性'];
     });
     const box=el('div');box.append(el('h3','',g+'（'+base.length+'筆）'));box.append(makeTable(['市場環境','樣本數','平均淨報酬','中位數淨報酬','平均超額報酬','負報酬比例','判讀'],rows));section.append(box);
   });
   root.append(section);
 });
 const pairs=[];let supported=0;
 GROUPS.forEach(g=>{const a=valid.filter(r=>r._group===g);for(let i=0;i<REGIMES.length;i++)for(let j=i+1;j<REGIMES.length;j++){
   const x=a.filter(r=>r.market_regime===REGIMES[i]),y=a.filter(r=>r.market_regime===REGIMES[j]),ok=x.length>=5&&y.length>=5;if(ok)supported++;
   pairs.push([g,REGIMES[i],x.length,REGIMES[j],y.length,ok?'可作描述性對照':'共同樣本不足']);
 }});
 $('support').replaceChildren(makeTable(['固定警訊組別','環境 A','A 樣本','環境 B','B 樣本','可比較性'],pairs));
 const possible=GROUPS.length*3;
 $('supportNote').textContent=`共同樣本門檻：同一警訊組合內，兩種市場環境各至少 5 筆。\n符合門檻的環境配對：${supported}／${possible}。\n${supported===0?'目前沒有任何警訊組合在兩種市場環境中同時具備最低樣本，無法估計市場環境的獨立增額效果。':'部分配對具備最低樣本，可作有限的分層描述；仍不代表統計顯著或可預測未來。'}\n未達門檻的組別只顯示原始描述統計；不跨警訊組合合併、不補值、不計算推定效果。`;
 const interp=el('div');
 interp.append(el('p','',`本次有效觀察 ${valid.length} 筆。R2.5 固定警訊組合後，檢查市場環境差異；這與 R2.4 固定市場環境後檢查警訊差異，屬於互補的兩個方向。`));
 interp.append(el('p','',`共同樣本配對達標：${supported}／${possible}。`));
 interp.append(el('div','note',supported===0?'研究結論：目前資料無法把市場環境的獨立效果與警訊組合分離。R2.4 與 R2.5 都應視為探索性描述，不能宣稱市場環境或警訊具有獨立預測力。':'研究結論：只有達到共同樣本門檻的配對可作有限描述；不可把分層平均報酬當成預測能力證明。'));
 interp.append(el('p','',`下一步應優先累積不同市場環境下、相同警訊組合的非重疊觀察；在共同樣本不足前，不調整 R1.5 評分權重或 R1.9 警訊門檻。`));
 $('interpretation').replaceChildren(interp);
 $('download').disabled=false;$('status').textContent=`分析完成：${valid.length} 筆有效觀察；請先看共同樣本檢查。`;
}
$('file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{analyze(parseCSV(await f.text()));$('results').hidden=false;}catch(err){$('status').textContent='讀取失敗：'+err.message;$('results').hidden=true;}});
$('download').addEventListener('click',()=>{const cols=['portfolio','warning_group','regime','n','mean','median','excess','negative'];const esc=x=>'"'+String(x??'').replaceAll('"','""')+'"';const csv='\ufeff'+[cols.join(','),...outputRows.map(r=>cols.map(k=>esc(r[k])).join(','))].join('\r\n');const a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='SmartStockAI2_R2_5_Regime_Incremental.csv';a.click();URL.revokeObjectURL(u)});