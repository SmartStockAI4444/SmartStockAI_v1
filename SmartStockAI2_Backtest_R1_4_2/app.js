(()=>{'use strict';
const STOCK_DB='SmartStockAI_MarketData',STOCK_STORE='months',INDEX_DB='SmartStockAI2_Research',INDEX_STORE='market';
const COST=.00585,HOLD=20,OFFSETS=[0,4,8,12,16],TOPS=[5,10,15];
const STOCKS=[["2330","台積電"],["2454","聯發科"],["2308","台達電"],["2382","廣達"],["3231","緯創"],["2317","鴻海"],["2303","聯電"],["2881","富邦金"],["2882","國泰金"],["2891","中信金"],["2886","兆豐金"],["2884","玉山金"],["2885","元大金"],["2892","第一金"],["5880","合庫金"],["2412","中華電"],["3045","台灣大"],["4904","遠傳"],["1301","台塑"],["1303","南亞"],["1326","台化"],["2002","中鋼"],["2603","長榮"],["2609","陽明"],["2615","萬海"],["2606","裕民"],["2618","長榮航"],["2610","華航"],["1216","統一"],["2912","統一超"],["2207","和泰車"],["2105","正新"],["1101","台泥"],["1102","亞泥"],["1402","遠東新"],["2357","華碩"],["2379","瑞昱"],["3034","聯詠"],["3008","大立光"],["3711","日月光投控"],["2345","智邦"],["2356","英業達"],["2376","技嘉"],["2377","微星"],["2324","仁寶"],["2353","宏碁"],["6669","緯穎"],["3661","世芯-KY"],["3443","創意"],["3017","奇鋐"]];
const $=id=>document.getElementById(id);
let exportRows=[];
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
const median=a=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y),n=b.length;return n?(n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2):NaN};
const num=x=>Number.isFinite(x)?String(x):'—';
const pct=x=>Number.isFinite(x)?(x*100).toFixed(2)+'%':'—';
const fmtNum=x=>Number.isFinite(x)?x.toFixed(1):'—';
function openDB(name,store){return new Promise((resolve,reject)=>{let q;try{q=indexedDB.open(name)}catch(e){reject(e);return}
q.onupgradeneeded=()=>{try{q.transaction.abort()}catch(_){}reject(Error('找不到既有資料庫 '+name+'；停止讀取，不建立新資料庫'))};
q.onerror=()=>reject(q.error||Error('無法開啟 '+name));q.onsuccess=()=>{const db=q.result;if(!db.objectStoreNames.contains(store)){db.close();reject(Error(name+' 缺少資料表 '+store));return}resolve(db)}})}
function allKeys(db,store){return new Promise((resolve,reject)=>{const q=db.transaction(store,'readonly').objectStore(store).getAllKeys();q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error||Error('讀取資料庫索引失敗'))})}
function get(db,store,key){return new Promise((resolve,reject)=>{const q=db.transaction(store,'readonly').objectStore(store).get(key);q.onsuccess=()=>resolve(q.result??null);q.onerror=()=>reject(q.error||Error('讀取資料失敗'))})}
function normStock(raw){const out=new Map();if(!Array.isArray(raw))return out;for(const r of raw){const d=String(Array.isArray(r)?r[0]:r?.date??r?.d??''),c=Number(String(Array.isArray(r)?r[1]:r?.close??r?.c??'').replace(/,/g,''));if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(c)&&c>0)out.set(d,c)}return out}
async function loadStock(db){const keys=(await allKeys(db,STOCK_STORE)).map(String),map=new Map();let objects=0,rows=0,stockCount=0;const months=new Set();
for(const [code] of STOCKS){const p=new Map(),ks=keys.filter(k=>k.startsWith(code+'_')).sort();for(const k of ks){const x=await get(db,STOCK_STORE,k);if(x){objects++;months.add(k.slice(code.length+1));for(const [d,c] of normStock(x))p.set(d,c)}}if(p.size)stockCount++;rows+=p.size;map.set(code,p)}
return {map,objects,rows,stockCount,months:[...months].sort()}}
async function loadIndex(db){const keys=(await allKeys(db,INDEX_STORE)).map(String).filter(k=>/^TAIEX_\d{8}$/.test(k)).sort(),map=new Map(),months=[];
for(const k of keys){const x=await get(db,INDEX_STORE,k);if(x){const arr=Array.isArray(x)?x:(Array.isArray(x.rows)?x.rows:[]);if(arr.length)months.push(k.slice(6));for(const r of arr){const d=String(r.date||r[0]||''),c=Number(String(r.close??r[4]??'').replace(/,/g,''));if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&c>0)map.set(d,c)}}}
return {map,months}}
function ranks(items,key){const a=[...items].sort((x,y)=>x[key]-y[key]),out=new Map();let i=0;while(i<a.length){let j=i+1;while(j<a.length&&Math.abs(a[j][key]-a[i][key])<1e-12)j++;const rank=(i+1+j)/2;for(let k=i;k<j;k++)out.set(a[k].code,100*(rank-1)/Math.max(1,a.length-1));i=j}return out}
function rankOn(date,dates,idx,stockMap,indexMap){const rows=[],indexNow=indexMap.get(date);if(!(indexNow>0))return rows;
for(const [code,name] of STOCKS){const p=stockMap.get(code),now=p?.get(date);if(!(now>0))continue;const ret={};let valid=true;
for(const d of [20,60,120]){const old=p.get(dates[idx-d]),oldIndex=indexMap.get(dates[idx-d]);if(!(old>0&&oldIndex>0)){valid=false;break}ret[d]=(now/old-1)-(indexNow/oldIndex-1)}if(!valid)continue;
const hist=[...p.entries()].filter(([d])=>d<=date).sort((a,b)=>a[0].localeCompare(b[0]));if(hist.length<120)continue;
const close=hist.at(-1)[1],ma={};for(const n of [20,60,120])ma[n]=mean(hist.slice(-n).map(x=>x[1]));
const vals={c20:close/ma[20]-1,c60:close/ma[60]-1,c120:close/ma[120]-1,m2060:ma[20]/ma[60]-1,m60120:ma[60]/ma[120]-1};
if(Object.values(vals).some(v=>!Number.isFinite(v)))continue;rows.push({code,name,ret,vals})}
if(rows.length<10)return rows;
let strength=new Map(rows.map(x=>[x.code,0])),trend=new Map(rows.map(x=>[x.code,0]));
for(const [d,w] of [[20,5],[60,9],[120,11]]){const r=ranks(rows.map(x=>({code:x.code,v:x.ret[d]})),'v');for(const x of rows)strength.set(x.code,strength.get(x.code)+r.get(x.code)*w/100)}
for(const [k,w] of [['c20',5],['c60',5],['c120',5],['m2060',5],['m60120',5]]){const r=ranks(rows.map(x=>({code:x.code,v:x.vals[k]})),'v');for(const x of rows)trend.set(x.code,trend.get(x.code)+r.get(x.code)*w/100)}
for(const x of rows)x.score=strength.get(x.code)+trend.get(x.code);return rows.sort((a,b)=>b.score-a.score)}
function signalsFor(stock,index,offset){const dates=[...index.map.keys()].sort(),out=[];
for(let i=120+offset;i<dates.length-HOLD-1;i+=HOLD){const date=dates[i],ranked=rankOn(date,dates,i,stock.map,index.map);if(ranked.length<15)continue;
const entry=dates[i+1],exit=dates[i+1+HOLD],b0=index.map.get(entry),b1=index.map.get(exit);if(!(b0>0&&b1>0))continue;
const ma60=mean(dates.slice(i-59,i+1).map(d=>index.map.get(d)).filter(Number.isFinite));if(!(ma60>0))continue;
const returns={};for(const n of TOPS){const rr=[];for(const x of ranked.slice(0,n)){const p=stock.map.get(x.code),a=p.get(entry),b=p.get(exit);if(a>0&&b>0)rr.push(b/a-1-COST)}if(rr.length===n)returns[n]=mean(rr)}
if(!TOPS.some(n=>Number.isFinite(returns[n])))continue;
const below=index.map.get(date)<ma60,adjusted={};for(const n of TOPS)if(Number.isFinite(returns[n]))adjusted[n]=returns[n]*(below?.5:1);
out.push({offset,signalDate:date,entryDate:entry,exitDate:exit,benchmark:b1/b0-1-COST,returns,adjusted,below,top5:ranked.slice(0,5).map(x=>x.code).join(';'),top10:ranked.slice(0,10).map(x=>x.code).join(';'),top15:ranked.slice(0,15).map(x=>x.code).join(';')})}
return out}
function split(signals){const cut=Math.floor(signals.length*.7),boundary=signals[cut]?.signalDate;return {formation:signals.slice(0,cut).filter(x=>!boundary||x.exitDate<boundary),oos:signals.slice(cut),boundary}}
function pathStats(rows,getValue){let nav=1,peak=1,dd=0;for(const x of [...rows].sort((a,b)=>a.signalDate.localeCompare(b.signalDate))){const r=getValue(x);if(!Number.isFinite(r))continue;nav*=1+r;peak=Math.max(peak,nav);dd=Math.min(dd,nav/peak-1)}return {total:nav-1,dd}}
function stats(rows,getValue){const a=rows.filter(x=>Number.isFinite(getValue(x))).sort((x,y)=>x.signalDate.localeCompare(y.signalDate));if(!a.length)return null;const r=a.map(getValue),b=a.map(x=>x.benchmark),p=pathStats(a,getValue);return {n:a.length,win:r.filter(x=>x>0).length/a.length,avg:mean(r),med:median(r),beat:r.filter((x,i)=>x>b[i]).length/a.length,total:p.total,dd:p.dd}}
function render(phases,stock,index){const summary=$('summaryRows'),phase=$('phaseRows'),detail=$('detailRows'),all=[];let diag=[];
diag.push(`股票資料庫：${STOCK_DB}（唯讀）`,`有資料股票：${stock.stockCount}/50｜有效日收盤列：${stock.rows}｜月份物件：${stock.objects}`,`股票月份鍵數：${stock.months.length}｜首末月份鍵：${stock.months[0]||'—'} 至 ${stock.months.at(-1)||'—'}`,`大盤資料庫：${INDEX_DB}（唯讀）`,`TAIEX 月份鍵數：${index.months.length}｜有效交易日：${index.map.size}`,`TAIEX 日期範圍：${[...index.map.keys()].sort()[0]||'—'} 至 ${[...index.map.keys()].sort().at(-1)||'—'}`);
const phaseRows=[],detailRows=[],summaryRows=[],statsBy={};for(const n of TOPS)statsBy[n]={full:[],reduced:[]};
for(const p of phases){const sp=split(p.signals),o=sp.oos,base={};for(const n of TOPS){base[n]=stats(o,x=>x.returns[n]);const reduced=stats(o,x=>x.adjusted[n]);if(base[n])statsBy[n].full.push(base[n]);if(reduced)statsBy[n].reduced.push(reduced)}
phaseRows.push(`<tr><td>+${p.offset} 日</td><td>${p.signals.length}</td><td>${sp.formation.length}</td><td>${o.length}</td><td>${pct(base[5]?.avg)}</td><td>${pct(base[10]?.avg)}</td><td>${pct(base[15]?.avg)}</td><td>${pct(mean(o.map(x=>x.benchmark)))}</td><td>${o.length<10?'樣本偏少':'可初步觀察'}</td></tr>`);
for(const n of TOPS)for(const [label,key] of [['全額','returns'],['MA60 降曝險','adjusted']]){const s=stats(o,x=>x[key][n]);detailRows.push(`<tr><td>+${p.offset} 日</td><td>前 ${n} 名｜${label}</td><td>${s?.n??0}</td><td>${pct(s?.win)}</td><td>${pct(s?.avg)}</td><td>${pct(s?.med)}</td><td>${pct(s?.beat)}</td><td>${pct(s?.total)}</td><td>${pct(s?.dd)}</td></tr>`)}
for(const x of p.signals)all.push({...x,period:sp.oos.includes(x)?'樣本外':'形成期'});
diag.push(`起點 +${p.offset} 日：訊號 ${p.signals.length} 筆；形成期可用 ${sp.formation.length} 筆；樣本外 ${sp.oos.length} 筆；樣本外有效完整訊號（前5） ${base[5]?.n??0} 筆`);
}
for(const n of TOPS){const a=statsBy[n].full,med=k=>median(a.map(x=>x[k]));summaryRows.push(`<tr><td>前 ${n} 名｜全額</td><td>${a.length}/5</td><td>${fmtNum(median(a.map(x=>x.n)))}</td><td>${pct(med('win'))}</td><td>${pct(med('avg'))}</td><td>${pct(med('beat'))}</td><td>${pct(med('dd'))}</td><td>${a.filter(x=>x.avg>0).length}/${a.length||0}</td></tr>`)}
summary.innerHTML=summaryRows.join('');phase.innerHTML=phaseRows.join('');detail.innerHTML=detailRows.join('');$('diagnostics').textContent=diag.join('\n');
const low=phases.filter(p=>split(p.signals).oos.length<10).length;
$('notes').innerHTML=`<ul><li>本次五組起點中，${low} 組樣本外少於 10 筆；樣本不足時不應下穩定性結論。</li><li>總覽的中位數只計入有有效績效的起點組；「有效起點組數」會明確顯示分母，沒有有效組別時以「—」呈現。</li><li>五組取樣起點持有區間可能重疊，不能合併樣本計算勝率或累積報酬。</li><li>固定 50 檔股票池存在存活者偏差；使用未調整收盤價，未納入股利、除權息、滑價、漲跌停無法成交、停牌及現金利息。</li><li>最大回撤以非重疊批次報酬建立研究 NAV，不是日頻真實帳戶回撤。</li><li>MA60 降曝險為次要對照：低於 MA60 時股票組合報酬乘 50%，現金報酬假設為 0%，不代表已證明能降低真實回撤。</li></ul>`;
exportRows=all;$('csv').disabled=!all.length;$('status').textContent='R1.4.1 計算完成。請先檢查五組起點的有效樣本數，再判讀報酬；樣本不足不代表策略有效或無效。'}
async function run(){const b=$('run');b.disabled=true;$('status').textContent='正在唯讀檢查既有資料庫…';$('diagnostics').textContent='讀取中…';
let sdb,idb;try{sdb=await openDB(STOCK_DB,STOCK_STORE);idb=await openDB(INDEX_DB,INDEX_STORE);$('status').textContent='正在讀取股票與 TAIEX 已保存資料…';const [stock,index]=await Promise.all([loadStock(sdb),loadIndex(idb)]);if(index.map.size<150)throw Error('TAIEX 可用交易日不足 150 日，請確認大盤資料已匯入');if(stock.stockCount<10)throw Error('有資料股票少於 10 檔，無法進行相對排名測試');const phases=OFFSETS.map(offset=>({offset,signals:signalsFor(stock,index,offset)}));if(phases.every(p=>p.signals.length===0))throw Error('五種取樣起點都沒有產生有效訊號；請檢查股票與 TAIEX 日期是否重疊、資料是否完整');render(phases,stock,index)}catch(e){$('status').textContent='執行未完成：'+String(e.message||e);$('diagnostics').textContent='本模組以唯讀方式存取資料。請確認股票行情資料庫及 TAIEX 大盤資料庫已在相同 GitHub Pages 網址來源建立，且資料格式符合 README 說明。'}finally{if(sdb)sdb.close();if(idb)idb.close();b.disabled=false}}
$('run').addEventListener('click',run);
$('csv').addEventListener('click',()=>{const head=['offset_days','period','signal_date','entry_date','exit_date','top5_codes','top5_return','top5_MA60_adjusted','top10_codes','top10_return','top10_MA60_adjusted','top15_codes','top15_return','top15_MA60_adjusted','TAIEX_net_return','below_MA60'];const rows=[head.join(',')];for(const x of exportRows){const vals=[x.offset,x.period,x.signalDate,x.entryDate,x.exitDate,x.top5,x.returns[5]??'',x.adjusted[5]??'',x.top10,x.returns[10]??'',x.adjusted[10]??'',x.top15,x.returns[15]??'',x.adjusted[15]??'',x.benchmark,x.below];rows.push(vals.map(v=>{const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(','))}const blob=new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='SmartStockAI2_R1_4_1_SamplingSensitivity.csv';a.click();URL.revokeObjectURL(url)});
})();