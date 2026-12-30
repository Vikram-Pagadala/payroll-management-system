const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const sandbox={module:{exports:{}}};vm.runInNewContext(fs.readFileSync('workspace.js','utf8'),sandbox);const w=sandbox.module.exports;
test('public sign in credentials are exact for password and normalized email',()=>{assert.ok(w.credentials(w.config.email.toUpperCase(),'Admin#9999'));assert.ok(!w.credentials(w.config.email,'admin#9999'));assert.ok(!w.credentials(w.config.email,'Admin#3696'));assert.ok(!w.credentials('other@example.com','Admin#9999'));});
test('calendar validation rejects impossible dates',()=>{assert.equal(w.validDate('2028-02-29'),true);assert.equal(w.validDate('2027-02-29'),false);assert.equal(w.validDate('invalid'),false);});
test('appointment collision is limited to matching local slot',()=>{const r={service:w.config.services[0],location:w.config.locations[0],time:'09:00',date:'2027-01-04'};const prior=[];const next=w.addAppointment(prior,r);assert.equal(prior.length,0);assert.equal(next.length,1);assert.throws(()=>w.addAppointment(next,{...r,service:w.config.services[1]}),/already/);assert.equal(w.addAppointment(next,{...r,location:w.config.locations[1]}).length,2);assert.throws(()=>w.addAppointment(next,{...r,time:'00:00'}),/Choose/);});
test('sample schedule and corrupted storage',()=>{assert.equal(w.read({getItem:()=>null}).length,2);assert.equal(w.read({getItem:()=>'{oops'}).length,0);});
test('entry includes actual form, local map, scripts and safe account notice',()=>{const html=fs.readFileSync('index.html','utf8');for(const marker of ['workspace-login-form','workspace-signout','appointment-form','workspace-map','appointment-list','workspace.js','workspace.css','not secure account protection'])assert.ok(html.includes(marker),marker);});

test('entry integrates login, first visit event, map, add/cancel, session restore and sign out',()=>{
 class Element{
  constructor(){this.events={};this.children=[];this.attrs={};this.value='';this.textContent='';this.hidden=false;}
  addEventListener(event,fn){this.events[event]=fn;}
  emit(event){this.events[event]?.({preventDefault(){}});}
  append(...els){this.children.push(...els);if(!this.value&&els[0]?.value)this.value=els[0].value;}
  replaceChildren(...els){this.children=els;}
  setAttribute(key,val){this.attrs[key]=val;}
  getAttribute(key){return this.attrs[key];}
  querySelectorAll(){return this.children.filter(x=>x.attrs['data-map-location']);}
  focus(){}
  reset(){}
 }
 const nodes=new Map(); const node=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
 const classes=new Set(['workspace-locked']);let opened=0;const local=new Map(),session=new Map();
 const storage=m=>({getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 const doc={readyState:'complete',getElementById:node,createElement:()=>new Element(),querySelectorAll:()=>[],dispatchEvent:()=>{opened++},body:{classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)}}};
 const win={localStorage:storage(local),sessionStorage:storage(session),scrollTo(){}};
 const context={document:doc,window:win,Event:function Event(){}};
 vm.runInNewContext(fs.readFileSync('workspace.js','utf8'),context);
 assert.ok(classes.has('workspace-locked'));
 node('workspace-email').value=w.config.email;node('workspace-password').value='wrong';node('workspace-login-form').emit('submit');assert.ok(classes.has('workspace-locked'));assert.ok(node('workspace-login-error').textContent);
 node('workspace-use-account').emit('click');node('workspace-login-form').emit('submit');assert.ok(!classes.has('workspace-locked'));assert.equal(opened,1);assert.equal(node('workspace-password').value,'');
 const map=node('workspace-map');assert.equal(map.children.length,3);map.children[1].emit('click');assert.equal(node('appointment-location').value,w.config.locations[1]);assert.equal(map.children[1].attrs['aria-pressed'],'true');
 const initial=Number(node('appointment-count').textContent);node('appointment-date').value='2099-01-04';node('appointment-time').value='13:00';node('appointment-form').emit('submit');assert.equal(Number(node('appointment-count').textContent),initial+1);node('appointment-form').emit('submit');assert.equal(Number(node('appointment-count').textContent),initial+1);assert.match(node('appointment-status').textContent,/already/);
 node('appointment-list').children.at(-1).children[1].emit('click');assert.equal(Number(node('appointment-count').textContent),initial);
 node('workspace-signout').emit('click');assert.ok(classes.has('workspace-locked'));assert.equal(session.size,0);
});
