const $=id=>document.getElementById(id);
let summaryRows=[];
function parseCSV(text){
  const rows=[];let row=[],cell="",q=false;
  for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
    if(c==='"'&&q&&n==='"'){cell+='"';i++}
    else if(c==='"')q=!q;
    else if(c===','&&!q){row.push(cell);cell=""}
    else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&n==='\n')i++;row.push(cell);if(row.some(v=>v!==""))rows.push(row);row=[];cell=""}
    else cell+=c;
  }
  row.push(cell);if(row.some(v=>v!==""))rows.push(row);
  const headers=rows.shift().map(x=>x.trim());
  return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,(r[i]??"").trim()])));
}
const num=(r,k)=>{const v=Number(r[k]);return Number.isFinite(v)?v:null};
const pct=v=>v===null?"—":(v*100).toFixed(2)+"%";
const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const med=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),m=Math.floor(b.length/2);return b.length%2?b[m]:(b[m-1]+b[m])/2};
const groups=[{name:"0–1 項",test:n=>n<=1},{name:"2 項",test:n=>n===2},{name:"3 項以上",test:n=>n>=3}];
function cell(v){return v===null?"—":pct(v)}
function render(rows){
  const required=["signal_date","warning_count","market_regime","top5_net_return","top10_net_return","top15_net_return","TAIEX_net_return","warning_flags"];
  const missing=required.filter(k=>!(k in (rows[0]||{})));
  if(missing.length){$("status").textContent="CSV 欄位不符，缺少："+missing.join("、");return}
  const valid=rows.filter(r=>num(r,"warning_count")!==null&&["top5_net_return","top10_net_return","top15_net_return","TAIEX_net_return"].every(k=>num(r,k)!==null));
  if(!valid.length){$("status").textContent="找不到可用觀察資料。";return}
  const dates=valid.map(r=>r.signal_date).sort();
  const regimes=["多頭","盤整","空頭"];
  $("status").textContent=`已載入 ${valid.length} 筆有效觀察。`;
  $("integrity").textContent=`資料列：${rows.length}\n有效觀察：${valid.length}\n訊號日期：${dates[0]} 至 ${dates.at(-1)}\n警訊數量範圍：${Math.min(...valid.map(r=>+r.warning_count))} 至 ${Math.max(...valid.map(r=>+r.warning_count))}\n市場環境欄位：${[...new Set(valid.map(r=>r.market_regime))].join("、")}\n資料來源：使用者上傳的 R2.0 CSV`;
  const body=$("groupTable").querySelector("tbody");body.innerHTML="";
  const eb=$("excessTable").querySelector("tbody");eb.innerHTML="";
  summaryRows=[];
  for(const g of groups){
    const subset=valid.filter(r=>g.test(+r.warning_count));
    const regime=regimes.map(x=>`${x}${subset.filter(r=>r.market_regime===x).length}`).join("／");
    const vals={};for(const k of ["top5_net_return","top10_net_return","top15_net_return","TAIEX_net_return"])vals[k]=avg(subset.map(r=>num(r,k)));
    const tr=document.createElement("tr");
    [g.name,subset.length,regime,cell(vals.top5_net_return),cell(vals.top10_net_return),cell(vals.top15_net_return),cell(vals.TAIEX_net_return)].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td)});body.append(tr);
    const excess=["top5_net_return","top10_net_return","top15_net_return"].map(k=>avg(subset.map(r=>num(r,k)-num(r,"TAIEX_net_return"))));
    const et=document.createElement("tr");
    [g.name,...excess.map(cell),`${subset.filter(r=>num(r,"top5_net_return")>0).length}/${subset.length}`].forEach(v=>{const td=document.createElement("td");td.textContent=v;et.append(td)});eb.append(et);
    summaryRows.push({group:g.name,n:subset.length,regime,top5_mean:vals.top5_net_return,top10_mean:vals.top10_net_return,top15_mean:vals.top15_net_return,taiex_mean:vals.TAIEX_net_return,top5_median:med(subset.map(r=>num(r,"top5_net_return"))),top5_positive:subset.filter(r=>num(r,"top5_net_return")>0).length,top5_excess:excess[0],top10_excess:excess[1],top15_excess:excess[2]});
  }
  const counts={};valid.forEach(r=>(r.warning_flags||"").split(/[;,|]/).map(s=>s.trim()).filter(Boolean).forEach(f=>counts[f]=(counts[f]||0)+1));
  $("flags").textContent=Object.keys(counts).length?Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}：${v} 筆`).join("\n"):"CSV 沒有可辨識的警訊項目。";
  $("download").disabled=false;
}
$("file").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const text=await f.text();const rows=parseCSV(text);render(rows)}catch(err){$("status").textContent="讀取失敗："+err.message}});
$("download").addEventListener("click",()=>{const cols=["group","n","regime","top5_mean","top10_mean","top15_mean","taiex_mean","top5_median","top5_positive","top5_excess","top10_excess","top15_excess"];const lines=[cols.join(","),...summaryRows.map(r=>cols.map(k=>JSON.stringify(r[k]??"")).join(","))];const blob=new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="SmartStockAI2_R2_1_Attribution_Summary.csv";a.click();URL.revokeObjectURL(a.href)});
