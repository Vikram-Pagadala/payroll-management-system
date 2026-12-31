import {STAFF_KEY,initialStaff,loadStaff,ROLES,addStaff,editStaff,addShift,removeShift,requestLeave,decideLeave,preview} from './staff-model.mjs?v=20270101-inr';
import {money,parseCents,PERIODS} from './model.js?v=20270101-inr';
const $=id=>document.getElementById(id);
let s,storageOK=true;
try{s=loadStaff(localStorage.getItem(STAFF_KEY));}catch{s=initialStaff();storageOK=false}
const status=(message)=>{$('staff-status').textContent=message+(storageOK?'':' · Browser storage unavailable; changes are temporary.')};
const options=(values)=>values.map(v=>'<option value="'+v+'">'+v+'</option>').join('');
const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
function update(fn,msg){try{s=fn();try{localStorage.setItem(STAFF_KEY,JSON.stringify(s));storageOK=true}catch{storageOK=false}render();status(msg);globalThis.PortfolioMotion?.feedback($("staff-status"),storageOK?"success":"info");return true}catch(e){status(e.message);globalThis.PortfolioMotion?.feedback($("staff-status"),"error");return false}}
function render(){
 const sel=$('staff-employee'),old=sel.value;
 sel.innerHTML=s.employees.map(e=>'<option value="'+e.id+'">'+e.name+' · '+e.id+(e.active?'':' (inactive)')+'</option>').join('');
 if(s.employees.some(e=>e.id===old))sel.value=old;
 const e=s.employees.find(e=>e.id===sel.value);
 $('staff-team').value=e.team;$('staff-rate').value=(e.rate/100).toFixed(2);$('staff-active').checked=e.active;
 const p=$('staff-period').value;
 $('staff-shifts').innerHTML=s.shifts.map((x,i)=>({x,i})).filter(({x})=>x.id===e.id&&x.period===p).map(({x,i})=>'<li><span>'+x.date+' · '+time(x.start)+'–'+time(x.end)+'</span><button type="button" data-remove="'+i+'">Remove</button></li>').join('')||'<li>No shifts recorded.</li>';
 $('staff-leave').innerHTML=s.leave.map((x,i)=>({x,i})).filter(({x})=>x.id===e.id&&x.period===p).map(({x,i})=>'<li><span>'+x.date+' · '+x.kind+' · '+x.status+'</span>'+(x.status==='pending'?'<div><button type="button" data-leave="'+i+'" data-decision="approved">Approve</button> <button type="button" data-leave="'+i+'" data-decision="declined">Decline</button></div>':'')+'</li>').join('')||'<li>No leave requests.</li>';
 $('staff-summary').textContent=s.employees.filter(e=>e.active).length+' active sample employees · '+s.employees.length+' total';
 showPreview();
}
function showPreview(){
 try{const r=preview(s,$('staff-employee').value,$('staff-period').value,parseCents($('staff-allowance').value),parseCents($('staff-bonus').value));
 const pairs=[['Scheduled time',r.shiftMinutes+' min'],['Paid leave days',r.paidDays],['Unpaid leave days',r.unpaidDays],['Calculated base',money(r.base)],['Gross',money(r.gross)],['Illustrative deductions',money(r.deduction)],['Net',money(r.net)]];
 $('staff-preview').innerHTML=pairs.map(([label,val])=>'<div><dt>'+label+'</dt><dd>'+val+'</dd></div>').join('');$('staff-calc-error').textContent='';
 }catch(e){$('staff-preview').textContent='';$('staff-calc-error').textContent=e.message}
}
function init(){
 if(!$('staff-employee'))return;
 $('staff-team').innerHTML=options(ROLES);$('staff-period').innerHTML=PERIODS.map(p=>'<option value="'+p.id+'">'+p.label+'</option>').join('');$('staff-period').value='2026-12';
 $('staff-employee').addEventListener('change',render);$('staff-period').addEventListener('change',render);
 $('staff-profile-form').addEventListener('submit',ev=>{ev.preventDefault();update(()=>editStaff(s,$('staff-employee').value,$('staff-team').value,parseCents($('staff-rate').value),$('staff-active').checked),'Staff settings saved.')});
 $('staff-add').addEventListener('click',()=>{if(update(()=>addStaff(s,$('staff-team').value,parseCents($('staff-rate').value)),'Sample employee added.')){$('staff-employee').value=s.employees.at(-1).id;render()}});
 $('staff-shift-form').addEventListener('submit',ev=>{ev.preventDefault();update(()=>addShift(s,$('staff-employee').value,$('staff-period').value,$('staff-shift-date').value,$('staff-start').value,$('staff-end').value),'Shift saved.')});
 $('staff-leave-form').addEventListener('submit',ev=>{ev.preventDefault();update(()=>requestLeave(s,$('staff-employee').value,$('staff-period').value,$('staff-leave-date').value,$('staff-leave-kind').value),'Leave request recorded.')});
 $('staff-shifts').addEventListener('click',ev=>{const b=ev.target.closest('[data-remove]');if(b&&window.confirm('Remove this sample shift?'))update(()=>removeShift(s,Number(b.dataset.remove)),'Shift removed.')});
 $('staff-leave').addEventListener('click',ev=>{const b=ev.target.closest('[data-decision]');if(b)update(()=>decideLeave(s,Number(b.dataset.leave),b.dataset.decision),'Decision recorded.')});
 for(const id of ['staff-allowance','staff-bonus'])$(id).addEventListener('input',showPreview);
 $('staff-reset').addEventListener('click',()=>{if(window.confirm('Reset only local workforce planning records?'))update(initialStaff,'Workforce records reset.')});
 render();
}
if(typeof document!=='undefined')init();
