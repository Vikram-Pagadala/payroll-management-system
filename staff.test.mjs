import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialStaff,addStaff,editStaff,addShift,requestLeave,decideLeave,removeShift,preview,loadStaff} from './staff-model.mjs';
const id='DEMO-101',p='2026-12',d='2026-12-09';
test('generated identities, status and rate validation',()=>{let s=addStaff(initialStaff(),'Finance',1000);assert.equal(s.employees.at(-1).id,'DEMO-107');s=editStaff(s,id,'Support',5000,false);assert.throws(()=>addShift(s,id,p,d,'09:00','10:00'));assert.throws(()=>editStaff(s,id,'Operations',-1,true));});
test('reject invalid dates, cross-period, inverted and overlapping shifts',()=>{let s=addShift(initialStaff(),id,p,d,'09:00','10:30');for(const [day,a,b] of [[d,'09:30','11:00'],[d,'10:30','10:00'],['2026-12-32','09:00','10:00'],['2026-11-10','09:00','10:00']])assert.throws(()=>addShift(s,id,p,day,a,b));assert.equal(addShift(s,id,p,d,'10:30','11:00').shifts.length,2);});
test('leave decisions reject overlaps and repeat transitions',()=>{let s=addShift(initialStaff(),id,p,d,'09:00','10:00');s=requestLeave(s,id,p,d,'paid');assert.throws(()=>decideLeave(s,0,'approved'));s=removeShift(s,0);s=decideLeave(s,0,'approved');assert.throws(()=>addShift(s,id,p,d,'09:00','10:00'));assert.throws(()=>decideLeave(s,0,'declined'));});
test('salary preview exact cents and isolated period; approved paid only',()=>{let s=editStaff(initialStaff(),id,'Finance',1001,true);s=addShift(s,id,p,d,'09:00','09:30');s=decideLeave(requestLeave(s,id,p,'2026-12-10','paid'),0,'approved');s=decideLeave(requestLeave(s,id,p,'2026-12-11','unpaid'),1,'approved');s=requestLeave(s,id,p,'2026-12-12','paid');let r=preview(s,id,p,10,20);assert.equal(r.minutes,510);assert.equal(r.base,8509);assert.equal(r.gross,8539);assert.equal(r.gross-r.deduction,r.net);assert.equal(preview(s,id,'2027-01').base,0);});
test('validated state round trip and corrupt reset',()=>{let s=addStaff(initialStaff(),'Finance',100);s=addShift(s,id,p,d,'09:00','10:00');s=decideLeave(requestLeave(s,id,p,'2026-12-10','paid'),0,'approved');s=editStaff(s,id,'Finance',1000,false);assert.deepEqual(loadStaff(JSON.stringify(s)),s);s.employees[0].name='<script>';assert.deepEqual(loadStaff(JSON.stringify(s)),initialStaff());});
test('entry includes workforce forms, script, style and navigation, existing WhatsApp',()=>{const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');for(const marker of ['id="staff-profile-form"','id="staff-shift-form"','id="staff-leave-form"','id="staff-preview"','data-view="staff"','staff-ui.mjs','staff.css','wa-drafts.mjs'])assert.ok(html.includes(marker),marker)});
test('staff entry wires profile, shift, leave and calculated preview through DOM',async()=>{
 const nodes=new Map();
 class Elem {
  constructor(id){this.id=id;this.value='';this.checked=false;this.events={};this.html='';this.textContent=''}
  set innerHTML(v){this.html=v;if(/<option/.test(v)){const options=[...v.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);if(!options.includes(this.value))this.value=options[0]||''}}
  get innerHTML(){return this.html}
  addEventListener(k,fn){this.events[k]=fn}
  fire(k,target={}){this.events[k]({preventDefault(){},target})}
 }
 const el=id=>{if(!nodes.has(id))nodes.set(id,new Elem(id));return nodes.get(id)};
 const storage=new Map(),old={};
 for(const [key,val] of Object.entries({document:{getElementById:el},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window:{confirm:()=>true}})){old[key]=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value:val,configurable:true})}
 try{
 el('staff-allowance').value=el('staff-bonus').value='0';await import('./staff-ui.mjs?test');
 el('staff-rate').value='20';el('staff-profile-form').fire('submit');assert.match(el('staff-status').textContent,/saved/);
 el('staff-shift-date').value=d;el('staff-start').value='09:00';el('staff-end').value='11:00';el('staff-shift-form').fire('submit');assert.match(el('staff-shifts').innerHTML,/09:00–11:00/);assert.match(el('staff-preview').innerHTML,/\$40\.00/);
 el('staff-leave-date').value='2026-12-10';el('staff-leave-kind').value='paid';el('staff-leave-form').fire('submit');assert.match(el('staff-leave').innerHTML,/pending/);
 el('staff-leave').fire('click',{closest:()=>({dataset:{leave:'0',decision:'approved'}})});assert.match(el('staff-preview').innerHTML,/\$200\.00/);assert.match(el('staff-leave').innerHTML,/approved/);
 el('staff-add').fire('click');assert.equal(el('staff-employee').value,'DEMO-107');assert.match(el('staff-summary').textContent,/7 total/);
 assert.equal(JSON.parse(storage.get('payledger.staff.v1')).employees.length,7);
 }finally{for(const key of Object.keys(old)){if(old[key])Object.defineProperty(globalThis,key,old[key]);else delete globalThis[key]}}
});
