import {initialState,calculate,PERIODS,MAX_CENTS} from './model.js?v=20270101-inr';
export const STAFF_KEY='payledger.staff.v1';
export const ROLES=['Engineering','Operations','Finance','Support'];
const period=p=>{if(!PERIODS.some(x=>x.id===p))throw Error('Choose a sample pay period.');return p};
export function initialStaff(){
 return {v:1,next:107,employees:initialState().runs[0].rows.map(r=>({id:r.id,name:r.name,team:r.team,active:true,rate:3000})),shifts:[],leave:[]};
}
const lookup=(s,id)=>{const e=s.employees.find(e=>e.id===id);if(!e)throw Error('Unknown sample employee.');return e};
const active=(s,id)=>{const e=lookup(s,id);if(!e.active)throw Error('Employee is inactive.');return e};
const integer=(n,min,max)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Invalid sample number.');return n};
function date(p,d){period(p);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!d.startsWith(p+'-')||!Number.isFinite(Date.parse(d))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)throw Error('Choose a valid date in this sample period.');return d}
function minute(t){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error('Enter a valid local time.');return +t.slice(0,2)*60 + +t.slice(3)}
function team(t){if(!ROLES.includes(t))throw Error('Choose a department.');return t}
export function addStaff(s,t,rate){
 if(s.employees.length>=30)throw Error('Sample directory limit reached.');
 let id='DEMO-'+s.next;return {...s,next:s.next+1,employees:[...s.employees,{id,name:'Sample staff '+s.next,team:team(t),active:true,rate:integer(rate,0,1000000)}]};
}
export function editStaff(s,id,t,rate,enabled){
 lookup(s,id);if(typeof enabled!=='boolean')throw Error('Invalid status.');
 return {...s,employees:s.employees.map(e=>e.id===id?{...e,team:team(t),rate:integer(rate,0,1000000),active:enabled}:e)};
}
export function addShift(s,id,p,d,start,end){
 active(s,id);date(p,d);let a=minute(start),b=minute(end);
 if(b<=a)throw Error('End must follow start on the same day.');
 if(s.shifts.length>=900)throw Error('Sample shift limit reached.');
 if(s.shifts.some(x=>x.id===id&&x.date===d&&a<x.end&&b>x.start))throw Error('Shifts overlap.');
 if(s.leave.some(x=>x.id===id&&x.date===d&&x.status==='approved'))throw Error('Approved leave conflicts with shift.');
 return {...s,shifts:[...s.shifts,{id,period:p,date:d,start:a,end:b}]};
}
export function removeShift(s,index){integer(index,0,s.shifts.length-1);return {...s,shifts:s.shifts.filter((_,i)=>i!==index)}}
export function requestLeave(s,id,p,d,kind){
 active(s,id);date(p,d);if(!['paid','unpaid'].includes(kind))throw Error('Choose a leave type.');
 if(s.leave.length>=900||s.leave.some(x=>x.id===id&&x.date===d&&x.status!=='declined'))throw Error('A request already exists or sample limit reached.');
 return {...s,leave:[...s.leave,{id,period:p,date:d,kind,status:'pending'}]};
}
export function decideLeave(s,index,decision){
 integer(index,0,s.leave.length-1);let x=s.leave[index];
 if(x.status!=='pending'||!['approved','declined'].includes(decision))throw Error('Request is no longer pending.');
 if(decision==='approved'&&s.shifts.some(y=>y.id===x.id&&y.date===x.date))throw Error('Remove conflicting scheduled shifts first.');
 return {...s,leave:s.leave.map((r,i)=>i===index?{...r,status:decision}:r)};
}
export function preview(s,id,p,allowance=0,bonus=0){
 const e=lookup(s,id);period(p);
 const shiftMinutes=s.shifts.filter(x=>x.id===id&&x.period===p).reduce((a,x)=>a+x.end-x.start,0);
 const paidDays=s.leave.filter(x=>x.id===id&&x.period===p&&x.kind==='paid'&&x.status==='approved').length;
 const unpaidDays=s.leave.filter(x=>x.id===id&&x.period===p&&x.kind==='unpaid'&&x.status==='approved').length;
 const minutes=shiftMinutes+paidDays*480;
 const base=integer(Math.floor((minutes*e.rate+30)/60),0,MAX_CENTS);
 return {shiftMinutes,paidDays,unpaidDays,minutes,rate:e.rate,base,...calculate({base,allowance,bonus})};
}
export function loadStaff(raw){
 if(!raw)return initialStaff();
 try{
 let s=JSON.parse(raw),seed=initialStaff();if(s.v!==1||!Array.isArray(s.employees)||s.employees.length<6||s.employees.length>30||s.next!==101+s.employees.length||!Array.isArray(s.shifts)||!Array.isArray(s.leave))throw Error();
 if(s.shifts.length>900||s.leave.length>900)throw Error();
 for(let i=0;i<s.employees.length;i++){const e=s.employees[i],id='DEMO-'+(101+i);if(e.id!==id||e.name!==(seed.employees[i]?.name||'Sample staff '+(101+i))||typeof e.active!=='boolean')throw Error();
 team(e.team);integer(e.rate,0,1000000);}
 let validated={...s,employees:s.employees.map(e=>({...e,active:true})),shifts:[],leave:[]};
 const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 for(const x of s.shifts){integer(x.start,0,1439);integer(x.end,0,1439);validated=addShift(validated,x.id,x.period,x.date,fmt(x.start),fmt(x.end));}
 for(const x of s.leave){validated=requestLeave(validated,x.id,x.period,x.date,x.kind);if(x.status!=='pending')validated=decideLeave(validated,validated.leave.length-1,x.status)}
 return {...validated,employees:s.employees.map(({id,name,team,active,rate})=>({id,name,team,active,rate}))};
 }catch{return initialStaff();}
}
