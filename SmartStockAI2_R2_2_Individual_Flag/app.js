const $=id=>document.getElementById(id);
const FLAGS=[["r5","TAIEX 5 日報酬警訊"],["r20","TAIEX 20 日報酬警訊"],["below20","TAIEX 收盤低於 MA20"],["ma20ma60","MA20 低於 MA60"],["dd60","距 60 日高點回落警訊"]];
const PORTS=[["top5","前5名"],["top10","前10名"],["top15","前15名"]];
let exportRows=[];
function parseCSV(t){const rows=[];let row=[],s="",q=false;for(let i=0;i<t.length;i++){let c=t[i],n=t[i+1];if(c==='"'&&q&&n==='"'){s+='"';i++}else if(c==='"')q=!q;else if(c===','&&!q){row.push(s);s=""}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&n==='\n')i++;row.push(s);if(row.some(x=>x!==""))rows.push(row);row=[];s=""}else s+=c}row.push(s);if(row.some(x=>x!==""))rows.push(row);let h=rows.shift().map(x=>x.trim());return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,(r[i]??"").trim()])))}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const median=a=>{if(!a.length)return null;let b=[...a].sort((x,y)=>x-y),m=Math.floor(b.length/2);return b.length%2?b[m]:(b[m-1]+b[m])/2};
const n=(r,k)=>{let v=Number(r[k]);return Number.isFinite(v)?v:null};
const p=v=>v===null?"—":(v*100).toFixed(2)+"%";
const flags=r=>(r.warning_flags||"").split(";").map(x=>x.trim()).filter(Boolean);
function table(headers,rows){let w=document.createElement("div");w.className="table-wrap";let t=document.createElement("table"),th=document.createElement("thead"),tr=document.createElement("tr");headers.forEach(x=>{let c=document.createElement("th");c.textContent=x;tr.append(c)});th.append(tr);t.append(th);let b=document.createElement("tbody");rows.forEach(row=>{let tr=document.createElement("tr");row.forEach(x=>{let c=document.createElement("td");c.textContent=x;tr.append(c)});b.append(tr)});t.append(b);w.append(t);return w}
function analyze(rows){
 const required=["signal_date","warning_flags","market_regime","top5_net_return","top10_net_return","top15_net_return","TAIEX_net_return"];
 const missing=required.filter(k=>!(k in (rows[0]||{})));if(missing.length){$("status").textContent="CSV 欄位不符，缺少："+missing.join("、");return}
 const valid=rows.filter(r=>PORTS.every(([k])=>n(r,k+"_net_return")!==null)&&n(r,"TAIEX_net_return")!==null);
 if(!valid.length){$("status").textContent="沒有可用報酬資料。";return}
 $("status").textContent=`分析完成：${valid.length} 筆有效觀察。`;
 $("integrity").textContent=`CSV 資料列：${rows.length}\n有效觀察：${valid.length}\n訊號日期：${valid.map(r=>r.signal_date).sort()[0]} 至 ${valid.map(r=>r.signal_date).sort().at(-1)}\n警訊名稱：${FLAGS.map(x=>x[0]).join("、")}\n來源：使用者上傳的 R2.0 非重疊 CSV`;
 const results=$("results");results.innerHTML="";const regimes=$("regimes");regimes.innerHTML="";exportRows=[];
 FLAGS.forEach(([key,label])=>{
   const yes=valid.filter(r=>flags(r).includes(key)),no=valid.filter(r=>!flags(r).includes(key));
   const card=document.createElement("div");card.className="flag";let h=document.createElement("h3");h.textContent=`${label}（${key}）：有 ${yes.length} 筆／無 ${no.length} 筆`;card.append(h);
   let rowsOut=[];
   [["有警訊",yes],["無警訊",no]].forEach(([name,subset])=>{
      const regime=["多頭","盤整","空頭"].map(x=>`${x}${subset.filter(r=>r.market_regime===x).length}`).join("／");
      PORTS.forEach(([pk,pl])=>{
        const vals=subset.map(r=>n(r,pk+"_net_return")),ex=subset.map(r=>n(r,pk+"_net_return")-n(r,"TAIEX_net_return"));
        const item={flag:key,flag_label:label,condition:name,portfolio:pl,n:subset.length,regime,mean:mean(vals),median:median(vals),excess_mean:mean(ex),negative_n:subset.filter(r=>n(r,pk+"_net_return")<0).length,negative_rate:subset.length?subset.filter(r=>n(r,pk+"_net_return")<0).length/subset.length:null};
        exportRows.push(item);
        rowsOut.push([name,pl,subset.length,regime,p(item.mean),p(item.median),p(item.excess_mean),`${item.negative_n}/${subset.length}`,p(item.negative_rate)]);
      });
   });
   card.append(table(["狀態","組合","樣本數","多頭／盤整／空頭","平均淨報酬","中位數淨報酬","平均超額","負報酬筆數","負報酬比例"],rowsOut));
   results.append(card);
   const rr=[["有警訊",yes],["無警訊",no]].map(([name,sub])=>[`${key}｜${name}`,`多頭 ${sub.filter(r=>r.market_regime==="多頭").length}`,`盤整 ${sub.filter(r=>r.market_regime==="盤整").length}`,`空頭 ${sub.filter(r=>r.market_regime==="空頭").length}`]);
   regimes.append(table(["警訊狀態","多頭","盤整","空頭"],rr));
 });
 $("download").disabled=false;
}
$("file").addEventListener("change",async e=>{let f=e.target.files[0];if(!f)return;try{analyze(parseCSV(await f.text()))}catch(err){$("status").textContent="讀取失敗："+err.message}});
$("download").addEventListener("click",()=>{let cols=["flag","flag_label","condition","portfolio","n","regime","mean","median","excess_mean","negative_n","negative_rate"];let lines=[cols.join(","),...exportRows.map(r=>cols.map(k=>JSON.stringify(r[k]??"")).join(","))];let blob=new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="SmartStockAI2_R2_2_Individual_Flag.csv";a.click();URL.revokeObjectURL(a.href)});
