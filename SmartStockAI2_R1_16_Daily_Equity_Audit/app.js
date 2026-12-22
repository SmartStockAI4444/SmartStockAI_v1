const $=id=>document.getElementById(id);
let events=null,indexRows=null,lastRows=[];
function parseCSV(text){
 text=String(text||"").replace(/^\uFEFF/,"");
 const out=[];let row=[],field="",q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(c==='"'){if(q&&text[i+1]==='"'){field+='"';i++;}else q=!q;}
  else if(c===","&&!q){row.push(field);field="";}
  else if((c==="\n"||c==="\r")&&!q){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field);if(row.some(x=>x.trim()!==""))out.push(row);row=[];field="";}
  else field+=c;
 }
 row.push(field);if(row.some(x=>x.trim()!==""))out.push(row);
 if(out.length<2)throw Error("CSV沒有資料列");
 const heads=out[0].map(x=>x.trim());
 return out.slice(1).map(a=>Object.fromEntries(heads.map((h,i)=>[h,(a[i]??"").trim()])));
}
function readFile(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||""));r.onerror=()=>rej(Error("檔案讀取失敗，請重新選擇"));r.readAsText(file,"UTF-8");});}
function date(s){let x=String(s||"").trim().replace(/\//g,"-");const m=x.match(/^(\d{3})-(\d{1,2})-(\d{1,2})$/);if(m)x=`${+m[1]+1911}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;if(/^\d{8}$/.test(x))x=`${x.slice(0,4)}-${x.slice(4,6)}-${x.slice(6,8)}`;return /^\d{4}-\d{2}-\d{2}$/.test(x)?x:null;}
function num(v){const n=Number(String(v??"").replace(/[,元％%]/g,""));return Number.isFinite(n)?n:NaN;}
function pct(v){const n=num(v);return Number.isFinite(n)?(String(v).includes("%")||String(v).includes("％")?n/100:n):NaN;}
function fmt(x){return Number.isFinite(x)?(x*100).toFixed(2)+"%":"—";}
function money(x){return Math.round(x).toLocaleString("zh-TW");}
function status(id,s,ok=false){$(id).textContent=s;$(id).className="status "+(ok?"good":"");}
function check(){ $("run").disabled=!(events&&indexRows); }
$("loadEvents").onclick=async()=>{try{const f=$("events").files[0];if(!f)throw Error("請先選擇 R1.10 CSV");const a=parseCSV(await readFile(f));const req=["signal_date","entry_date","exit_date","market_regime","top5_net_return"];const miss=req.filter(k=>!(k in a[0]));if(miss.length)throw Error("缺少欄位："+miss.join("、"));events=a.map(r=>({signal:date(r.signal_date),entry:date(r.entry_date),exit:date(r.exit_date),regime:r.market_regime,ret:pct(r.top5_net_return)})).filter(x=>x.signal&&x.entry&&x.exit&&Number.isFinite(x.ret)).sort((a,b)=>a.entry.localeCompare(b.entry));if(!events.length)throw Error("沒有有效事件");status("eventStatus",`成功讀取 ${events.length} 筆事件：${f.name}`,true);}catch(e){events=null;status("eventStatus","匯入失敗："+e.message);}check();};
$("loadIndex").onclick=async()=>{try{const f=$("index").files[0];if(!f)throw Error("請先選擇 TAIEX CSV");const a=parseCSV(await readFile(f));if(!("date" in a[0])||!("close" in a[0]))throw Error("CSV必須包含 date、close 欄位");indexRows=a.map(r=>({date:date(r.date),close:num(r.close)})).filter(x=>x.date&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));if(indexRows.length<2)throw Error("有效資料不足");for(let i=1;i<indexRows.length;i++)if(indexRows[i].date===indexRows[i-1].date)throw Error("TAIEX CSV有重複日期："+indexRows[i].date);status("indexStatus",`成功讀取 ${indexRows.length} 個交易日：${indexRows[0].date} 至 ${indexRows.at(-1).date}`,true);}catch(e){indexRows=null;status("indexStatus","匯入失敗："+e.message);}check();};
function dd(vals){let peak=vals[0]||1,m=0;for(const v of vals){peak=Math.max(peak,v);m=Math.max(m,(peak-v)/peak);}return m;}
function run(){
 const cap=num($("capital").value);if(!(cap>0)){status("runStatus","起始資金必須大於0");return;}
 const first=events[0].entry,last=events.reduce((v,e)=>e.exit>v?e.exit:v,events[0].exit);
 const ix=indexRows.filter(x=>x.date>=first&&x.date<=last);
 if(!ix.length||ix[0].date>first||ix.at(-1).date<last){status("runStatus","TAIEX資料未涵蓋事件區間");return;}
 const map=new Map(ix.map((x,i)=>[x.date,i]));
 for(const e of events)if(!map.has(e.entry)||!map.has(e.exit)){status("runStatus",`事件日期未對應交易日：${e.entry} / ${e.exit}`);return;}
 const strategies=[
  {name:"原始策略＋現金空手",pick:()=>true,market:false},
  {name:"多頭限定＋現金空手",pick:e=>e.regime==="多頭",market:false},
  {name:"原始策略＋空手持有TAIEX",pick:()=>true,market:true},
  {name:"多頭限定＋空手持有TAIEX",pick:e=>e.regime==="多頭",market:true}
 ];
 const results=[];
 for(const st of strategies){
  const selected=events.filter(st.pick);let cash=cap,peak=cap,maxObservedDD=0,idleDays=0,idleFactor=1,prevExit=null,used=[],curve=[],cursor=0;
  // One common event horizon for every strategy. All non-event days before/between/after selected events are treated as idle.
  const active=selected.map(e=>({...e,si:map.get(e.entry),ei:map.get(e.exit)}));
  let dayCapital=cap;
  for(let i=0;i<ix.length;i++){
   const day=ix[i];const ev=active.find(e=>e.ei===i);
   const inside=active.some(e=>i>=e.si&&i<=e.ei);
   if(!inside){
    if(st.market&&i>0){const r=day.close/ix[i-1].close;dayCapital*=r;idleFactor*=r;}
    idleDays++;
   }
   if(ev){const before=dayCapital;dayCapital*=1+ev.ret;used.push({event:ev,before,after:dayCapital});}
   curve.push(dayCapital);peak=Math.max(peak,dayCapital);maxObservedDD=Math.max(maxObservedDD,(peak-dayCapital)/peak);
  }
  results.push({name:st.name,count:selected.length,end:dayCapital,total:dayCapital/cap-1,dd:maxObservedDD,idleDays,idleReturn:idleFactor-1,curve,used,ddLabel:"事件階梯可觀測回撤"});
 }
 const full= indexRows;
 const fullBuy=cap*full.at(-1).close/full[0].close-1;
 const samePeriodBuy=cap*ix.at(-1).close/ix[0].close-1;
 const fullCurve=full.map(x=>cap*x.close/full[0].close);
 const sameCurve=ix.map(x=>cap*x.close/ix[0].close);
 const legacyTAIEX=ix.at(-1).close/ix[0].close-1;
 render(results,{first,last,ix,full,fullBuy,samePeriodBuy,legacyTAIEX,fullDD:dd(fullCurve),sameDD:dd(sameCurve)},cap);
 lastRows=[];
 for(const r of results)for(const u of r.used)lastRows.push([r.name,u.event.signal,u.event.entry,u.event.exit,u.event.regime,u.event.ret,u.before,u.after]);
 lastRows.push(["TAIEX完整資料期",full[0].date,full.at(-1).date,"", "基準",fullBuy,cap,cap*(1+fullBuy)]);
 status("runStatus","R1.16 稽核完成。事件內每日股票組合價格仍不可觀測。",true);
}
function render(out,b,cap){
 $("results").hidden=false;
 $("quality").innerHTML=`事件 ${events.length} 筆；事件區間 TAIEX ${b.ix.length} 個交易日（${b.first} 至 ${b.last}）；完整 TAIEX ${b.full.length} 個交易日（${b.full[0].date} 至 ${b.full.at(-1).date}）。`;
 $("summary").innerHTML="<tr><th>策略</th><th>事件數</th><th>期末資產</th><th>累積報酬</th><th>可觀測回撤</th><th>空手日</th><th>空手TAIEX複合報酬</th></tr>"+out.map(x=>`<tr><td>${x.name}</td><td>${x.count}</td><td>${money(x.end)}</td><td>${fmt(x.total)}</td><td>${fmt(x.dd)}</td><td>${x.idleDays}</td><td>${fmt(x.idleReturn)}</td></tr>`).join("");
 $("benchmark").innerHTML=`<p><b>R1.15 原本的 TAIEX 基準（事件區間）</b>：${b.ix[0].date} 收盤 ${b.ix[0].close.toLocaleString()} → ${b.ix.at(-1).date} 收盤 ${b.ix.at(-1).close.toLocaleString()}，報酬 <b>${fmt(b.legacyTAIEX)}</b>。</p><p><b>相同事件區間 TAIEX 買進持有</b>：${fmt(b.samePeriodBuy)}；可觀測每日收盤最大回撤 ${fmt(b.sameDD)}。</p><p><b>完整 CSV 期間 TAIEX 買進持有</b>：${b.full[0].date} → ${b.full.at(-1).date}，${b.full.length} 個交易日，報酬 <b>${fmt(b.fullBuy)}</b>；每日收盤最大回撤 ${fmt(b.fullDD)}。</p>`;
 $("ddnote").textContent="事件策略回撤是以每日空手大盤變動及事件出場日一次入帳所形成的「事件階梯可觀測回撤」。事件持有期間缺少每日股票組合價格，無法計算該期間內的真實最大回撤；不得與TAIEX每日收盤最大回撤直接視為同一風險指標。";
 $("details").innerHTML="<tr><th>策略</th><th>訊號日</th><th>進場日</th><th>出場日</th><th>環境</th><th>事件報酬</th><th>投入前</th><th>投入後</th></tr>"+out.flatMap(r=>r.used.map(u=>`<tr><td>${r.name}</td><td>${u.event.signal}</td><td>${u.event.entry}</td><td>${u.event.exit}</td><td>${u.event.regime}</td><td>${fmt(u.event.ret)}</td><td>${money(u.before)}</td><td>${money(u.after)}</td></tr>`)).join("");
 draw(out,b,cap);
}
function draw(out,b,cap){const c=$("chart"),ctx=c.getContext("2d"),w=c.clientWidth*devicePixelRatio,h=280;c.width=w;c.height=h;ctx.clearRect(0,0,w,h);const series=[...out.map(x=>({name:x.name,vals:x.curve})),{name:"TAIEX同期間買進持有",vals:b.sameCurve}];const all=series.flatMap(s=>s.vals);let lo=Math.min(...all)*.97,hi=Math.max(...all)*1.03;const p=32;ctx.font="12px sans-serif";series.forEach((s,j)=>{ctx.beginPath();ctx.lineWidth=2;ctx.strokeStyle=["#70c5ff","#8ce0b2","#f3c66b","#d9a6ff","#ffffff"][j];s.vals.forEach((v,i)=>{const x=p+i/(Math.max(1,s.vals.length-1))*(w-2*p),y=h-p-(v-lo)/(hi-lo)*(h-2*p);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.fillText(s.name,p,16+j*17);});}
$("run").onclick=run;
$("download").onclick=()=>{const rows=[["strategy","signal_date","entry_date","exit_date","regime","event_return","capital_before","capital_after"],...lastRows];const csv="\uFEFF"+rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="SmartStockAI2_R1_16_Audit_Detail.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
