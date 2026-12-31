/* Public sample workspace access, local schedule and illustrative location map. */
(function(){
'use strict';
const config={"brand": "PayLedger", "email": "admin@payledger.com", "locations": ["Finance office", "Payroll service desk", "Remote consultation hub"], "services": ["Compensation review", "Payroll query", "Period reconciliation", "Approval check-in"]};
const prefix=config.brand.toLowerCase()+'-workspace-v2:';
function credentials(email,password){return String(email).trim().toLowerCase()===config.email&&password==='Admin#9999';}
function validDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const dt=new Date(value+'T00:00:00Z');return !Number.isNaN(dt.valueOf())&&dt.toISOString().slice(0,10)===value;}
const slots=['09:00','09:30','10:00','10:30','11:00','11:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30'];
function validRecord(r){return !!r&&config.services.includes(r.service)&&config.locations.includes(r.location)&&validDate(r.date)&&slots.includes(r.time);}
function addAppointment(records,record){
 if(!validRecord(record))throw new Error('Choose a service, location, valid date and time.');
 if(records.some(r=>r.location===record.location&&r.date===record.date&&r.time===record.time))throw new Error('This location already has a booking at the selected time.');
 return [...records,{service:record.service,location:record.location,date:record.date,time:record.time}];
}
function read(storage){try{const items=JSON.parse(storage.getItem(prefix+'appointments')||'null');return Array.isArray(items)?items.filter(validRecord):[{service:config.services[0],location:config.locations[0],date:'2027-01-04',time:'09:00'},{service:config.services[1],location:config.locations[1],date:'2027-01-05',time:'10:30'}];}catch{return [];}}
function init(doc,win){
 const $=id=>doc.getElementById(id);let storage;try{storage=win.localStorage}catch{};let records=read(storage||{getItem:()=>null}),loggedIn=false;
 const login=$('workspace-login'),form=$('workspace-login-form'),logout=$('workspace-signout'),notice=$('workspace-login-error');
 function setSession(value){try{if(value)win.sessionStorage.setItem(prefix+'session','1');else win.sessionStorage.removeItem(prefix+'session');}catch{}}
 function unlock(triggerTour){
  loggedIn=true;doc.body.classList.remove('workspace-locked');login.hidden=true;
  if(triggerTour){win.scrollTo(0,0);$('main').setAttribute('tabindex','-1');$('main').focus();doc.dispatchEvent(new Event('workspace:opened'));}
 }
 function lock(){
  loggedIn=false;setSession(false);doc.querySelectorAll('dialog[open]').forEach(d=>d.close());
  doc.body.classList.add('workspace-locked');login.hidden=false;form.reset();notice.textContent='';
  win.scrollTo(0,0);$('workspace-email').focus();
 }
 form.addEventListener('submit',e=>{e.preventDefault();if(!credentials($('workspace-email').value,$('workspace-password').value)){notice.textContent='Use the shared sample account details shown below.';return;}notice.textContent='';$('workspace-password').value='';setSession(true);unlock(true);});
 logout.addEventListener('click',lock);
 $('workspace-use-account').addEventListener('click',()=>{$('workspace-email').value=config.email;$('workspace-password').value='Admin#9999';notice.textContent='';$('workspace-email').focus();});
 try{if(win.sessionStorage.getItem(prefix+'session')==='1')unlock(false);}catch{}
 const svc=$('appointment-service'),loc=$('appointment-location'),date=$('appointment-date'),time=$('appointment-time'),status=$('appointment-status'),list=$('appointment-list'),map=$('workspace-map'),counter=$('appointment-count');
 function options(node,values){values.forEach(value=>{const option=doc.createElement('option');option.value=value;option.textContent=value;node.append(option);});}
 options(svc,config.services);options(loc,config.locations);options(time,slots);
 const today=new Date(),localDate=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');date.min=localDate;date.value=localDate;
 function save(){try{storage.setItem(prefix+'appointments',JSON.stringify(records));return true;}catch{return false;}}
 function render(){
  list.replaceChildren();counter.textContent=String(records.length);
  const sorted=records.map((r,index)=>({r,index})).sort((a,b)=>(a.r.date+' '+a.r.time).localeCompare(b.r.date+' '+b.r.time));
  if(!sorted.length){const li=doc.createElement('li');li.textContent='No scheduled appointments.';list.append(li);}
  sorted.forEach(({r,index})=>{const li=doc.createElement('li'),content=doc.createElement('div'),title=doc.createElement('strong'),detail=doc.createElement('small'),cancel=doc.createElement('button');
   title.textContent=r.service;detail.textContent=r.date+' · '+r.time+' · '+r.location;content.append(title,detail);
   cancel.textContent='Cancel';cancel.type='button';cancel.setAttribute('aria-label','Cancel '+r.service+' on '+r.date+' at '+r.time);cancel.addEventListener('click',()=>{if(!loggedIn)return;records=records.filter((_,i)=>i!==index);const stored=save();render();status.textContent=stored?'Appointment cancelled locally.':'Appointment cancelled for this session only.';svc.focus();});li.append(content,cancel);list.append(li);
  });
 }
 function highlight(value){[...map.querySelectorAll('[data-map-location]')].forEach(el=>{const active=el.getAttribute('data-map-location')===value;el.setAttribute('aria-pressed',String(active));});$('workspace-map-status').textContent='Selected: '+value;}
 config.locations.forEach((value,index)=>{const button=doc.createElement('button');button.type='button';button.className='map-marker marker-'+(index+1);button.textContent=(index+1)+'. '+value;button.setAttribute('data-map-location',value);button.addEventListener('click',()=>{loc.value=value;highlight(value);});map.append(button);});
 loc.addEventListener('change',()=>highlight(loc.value));highlight(loc.value);
 $('appointment-form').addEventListener('submit',e=>{e.preventDefault();if(!loggedIn)return;try{if(date.value<localDate)throw new Error('Choose today or a future date.');records=addAppointment(records,{service:svc.value,location:loc.value,date:date.value,time:time.value});const stored=save();render();status.textContent=stored?'Appointment added to this browser.':'Appointment added for this session only.';}catch(err){status.textContent=err.message;}});
 render();
}
const api={config,credentials,validDate,validRecord,addAppointment,read};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>init(document,window),{once:true});else init(document,window);
}
})();
