/* Read-only reports for browser-local sample records. No network or storage writes. */
(function(root){
'use strict';
const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
function filterRows(rows,from='',to='',status='',dated=true){
 if(dated&&((from&&!dateOK(from))||(to&&!dateOK(to))||(from&&to&&from>to)))throw Error('Choose a valid date range: From must not be after To.');
 return rows.filter(r=>(!status||r.status===status)&&(!dated||(!from||r.end>=from)&&(!to||r.start<=to)));
}
const raw=v=>v&&typeof v==='object'?v.value:v;
const visible=v=>v&&typeof v==='object'?v.display:v;
function csvCell(v){v=raw(v);let s=String(v??'');if(typeof v!=='number'&&/^[\s\uFEFF]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function toCSV(headers,rows){return [headers,...rows.map(r=>r.cells)].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';}
const count=(rows,key)=>rows.filter(r=>r.status===key).length;
const sum=(rows,i)=>rows.reduce((a,r)=>a+Number(raw(r.cells[i])||0),0);
const inr=(v,scale=1)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:scale===100?2:0,maximumFractionDigits:scale===100?2:0}).format(v/scale);
const cash=(v,scale=1)=>({value:v,display:inr(v,scale)});
const api={dateOK,filterRows,toCSV,count,sum,inr,cash};
if(typeof module==='object'&&module.exports){module.exports=api;return;}
const doc=root.document;
const node=(tag,value,cls)=>{const n=doc.createElement(tag);if(value!==undefined)n.textContent=String(value);if(cls)n.className=cls;return n;};
const opt=(value,label)=>{const n=node('option',label);n.value=value;return n};
function makeTable(headers,rows){
 const table=node('table');const head=node('thead'),tr=node('tr');headers.forEach(h=>{const th=node('th',h);th.scope='col';tr.append(th)});head.append(tr);const body=node('tbody');
 for(const r of rows){const tr=node('tr');r.cells.forEach((c,i)=>{const td=node('td',visible(c));td.dataset.label=headers[i];tr.append(td)});body.append(tr)}
 table.append(head,body);return table;
}
let refresh=()=>{};
function mount(host,brand,provider){
 if(!host||host.querySelector('.report-kit'))return;
 const style=node('style');style.textContent=
 '.report-kit{min-width:0;max-width:100%;margin-top:24px;padding:clamp(14px,2vw,24px);border-radius:16px;background:var(--apple-surface,var(--surface,transparent));color:inherit}.report-kit h2{margin:0 0 8px}.report-kit p{line-height:1.5;overflow-wrap:anywhere}.report-kit .rk-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:12px}.report-kit label{display:grid;gap:6px;min-width:0;font-weight:600;font-size:.85rem}.report-kit :is(input,select,button){box-sizing:border-box;min-height:44px;max-width:100%;min-width:0;font:inherit;border-radius:8px;padding:8px;overflow-wrap:anywhere}.report-kit :is(input,select){border:1px solid currentColor;background:var(--apple-surface,var(--surface,Canvas));color:var(--apple-text,var(--text,CanvasText))}.report-kit button{cursor:pointer;color:inherit;background:var(--apple-soft,var(--surface,Canvas));border:1px solid currentColor}.report-kit button:disabled{opacity:.55;cursor:not-allowed}.report-kit :is(input,select,button):focus-visible{outline:3px solid var(--apple-accent,#0071e3);outline-offset:2px}.report-kit .rk-actions{display:flex;flex-wrap:wrap;gap:8px;margin-block:12px}.report-kit .rk-actions button{flex:1 1 130px}.report-kit .rk-summary{display:flex;flex-wrap:wrap;gap:8px;margin-block:12px}.report-kit .rk-summary span{display:inline-flex;align-items:center;gap:6px;padding:8px 10px;min-width:0;line-height:1.5;border-radius:8px;background:var(--apple-soft,var(--surface,transparent));overflow-wrap:anywhere}.report-kit .rk-wrap{overflow:auto;max-width:100%;min-width:0}.report-kit table{border-collapse:collapse;width:100%;min-width:0;color:inherit;white-space:normal}.report-kit :is(th,td){padding:10px 8px;text-align:left;white-space:normal;overflow-wrap:anywhere;border-bottom:1px solid var(--apple-border,var(--line,#8a8a8a));line-height:1.4}.report-kit [hidden]{display:none!important}.rk-print-root{display:none!important}@media(max-width:767px){.report-kit .rk-wrap{overflow:visible}.report-kit table,.report-kit tbody,.report-kit tr{display:block;width:100%;min-width:0}.report-kit thead{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.report-kit tr{padding:6px 0;border-bottom:1px solid var(--apple-border,var(--line,#8a8a8a))}.report-kit td{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;border:0;padding:8px 4px;align-items:start}.report-kit td:before{content:attr(data-label);font-weight:600}.report-kit .rk-filters{grid-template-columns:1fr}}@media print{body.rk-print> :not(.rk-print-root){display:none!important}body.rk-print{display:block!important;min-width:0!important;overflow:visible!important;background:white!important;color:black!important;margin:0!important}body.rk-print>.rk-print-root{display:block!important;position:static!important;width:100%!important;color:black!important;background:white!important;font:12pt system-ui;padding:8px}body.rk-print .rk-print-root table{display:table!important;width:100%;border-collapse:collapse}body.rk-print .rk-print-root thead{display:table-header-group!important;position:static!important;width:auto!important;height:auto!important;clip:auto!important;clip-path:none!important}body.rk-print .rk-print-root tbody{display:table-row-group!important}body.rk-print .rk-print-root tr{display:table-row!important;break-inside:avoid}body.rk-print .rk-print-root :is(th,td){display:table-cell!important;border:1px solid #999;padding:6px;white-space:normal!important;overflow-wrap:anywhere;color:black!important;background:white!important}body.rk-print .rk-print-root td:before{display:none!important}body.rk-print .rk-print-root h1{font-size:18pt;color:black!important}body.rk-print .rk-print-root p{color:black!important}}';
 doc.head.append(style);
 const box=node('section',undefined,'report-kit');box.setAttribute('aria-labelledby','rk-title');
 const title=node('h2','Reports & exports');title.id='rk-title';
 const note=node('p','Read-only reports use the current local sample records. Filter first, then export matching rows.');
 const filters=node('div',undefined,'rk-filters'),type=node('select'),status=node('select'),from=node('input'),to=node('input');from.type=to.type='date';
 function label(text,control){const l=node('label',text);l.append(control);return l;}
 const fromL=label('From (inclusive)',from),toL=label('To (inclusive)',to);
 filters.append(label('Report type',type),label('Status',status),fromL,toL);
 const hint=node('p'),live=node('p');live.setAttribute('role','status');live.setAttribute('aria-live','polite');
 const summary=node('div',undefined,'rk-summary'),wrap=node('div',undefined,'rk-wrap'),actions=node('div',undefined,'rk-actions');
 const reset=node('button','Reset filters'),csv=node('button','Export filtered CSV'),print=node('button','Print / Save as PDF');reset.type=csv.type=print.type='button';actions.append(reset,csv,print);box.append(title,note,filters,hint,actions,live,summary,wrap);host.append(box);
 let current=null;
 function render(resetType=false){
  try{
   const data=provider();const old=type.value;type.replaceChildren(...data.map(d=>opt(d.id,d.title)));if(data.some(d=>d.id===old))type.value=old;
   const d=data.find(x=>x.id===type.value)||data[0];if(!d)throw Error('No report types available.');
   const prev=resetType?'':status.value,choices=[...new Set(d.rows.map(r=>r.status))].filter(Boolean).sort();
   status.replaceChildren(opt('','All statuses'),...choices.map(s=>opt(s,s)));if(choices.includes(prev))status.value=prev;
   fromL.hidden=toL.hidden=!d.dated;from.disabled=to.disabled=!d.dated;if(!d.dated)from.value=to.value='';
   hint.textContent=d.note;
   const rows=filterRows(d.rows,from.value,to.value,status.value,d.dated);
   const totals=[['Matching rows',rows.length],...choices.map(k=>[k,count(rows,k)]),...(d.totals?d.totals(rows):[])];
   summary.replaceChildren(...totals.map(([k,v])=>node('span',k+': '+v)));
   wrap.replaceChildren(rows.length?makeTable(d.headers,rows):node('p','No records match these filters.'));
   live.textContent=rows.length?rows.length+' matching row'+(rows.length===1?'':'s')+'.':'No matching rows.';
   current={d,rows,totals,from:from.value,to:to.value,status:status.value};csv.disabled=print.disabled=!rows.length;
  }catch(e){current=null;summary.replaceChildren();wrap.replaceChildren();live.textContent=e.message;csv.disabled=print.disabled=true}
 }
 type.addEventListener('change',()=>{from.value=to.value='';render(true)});for(const f of [status,from,to])f.addEventListener('change',()=>render());
 reset.addEventListener('click',()=>{status.value=from.value=to.value='';render()});
 csv.addEventListener('click',()=>{if(!current)return;const u=URL.createObjectURL(new Blob([toCSV(current.d.csvHeaders||current.d.headers,current.rows)],{type:'text/csv;charset=utf-8'}));const a=node('a');a.href=u;a.download=brand.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+current.d.id+'.csv';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);live.textContent='Matching records exported.'});
 print.addEventListener('click',()=>{if(!current)return;const c=current,page=node('section',undefined,'rk-print-root');const cleanup=()=>{doc.body.classList.remove('rk-print');page.remove()};page.append(node('h1',brand+' — '+c.d.title),node('p','Generated '+new Date().toISOString().slice(0,10)+' (UTC)'),node('p',c.d.note),node('p','From: '+(c.from||'Any')+' · To: '+(c.to||'Any')+' · Status: '+(c.status||'All statuses')),node('p',c.totals.map(([k,v])=>k+': '+v).join(' | ')),makeTable(c.d.headers,c.rows));doc.body.append(page);doc.body.classList.add('rk-print');root.addEventListener('afterprint',cleanup,{once:true});try{root.print()}catch(e){cleanup();live.textContent='Print could not open. Please try again.'}});
 refresh=render;render();
}
root.PortfolioReports={...api,mount,refresh:()=>refresh()};
})(globalThis);
