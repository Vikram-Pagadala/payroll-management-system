/* Non-modal, actionable local walkthrough. Never auto-run record actions. */
(function(){
'use strict';
const config={"key":"payledger-tour.v2","mode":"button","steps":[["Choose a pay period","Click the highlighted Pay period dropdown to choose a sample payroll run. Draft runs can be edited; approved runs are locked.","overview","#period","",""],["Find compensation","Click the Search employees field to locate a sample employee within the selected register.","overview","#search","",""],["Edit draft amounts","Click Edit on a visible row of a draft period, then adjust sample base, allowance or bonus and save.","overview","#ledger tr:not([hidden]) button[data-edit]","#period","No editable row is visible. Choose a draft period in the highlighted dropdown and clear your register filters if necessary."],["Review the sample run","The highlighted action shows what the current draft or reviewed run permits. Review values before choosing it; the tour never marks or approves a run.","overview","#workflow [data-action]","#period","This run is approved and locked. Choose an available draft period to explore review controls."],["Plan staff and shifts","Click the highlighted sample employee dropdown and choose a period, then use Staff & shifts for profile changes, shift timings and leave decisions. Review the salary preview before opening the existing register.","staff","#staff-employee","",""],["Explore pay history","Click the highlighted period button to inspect that run and its sample totals.","runs","#history [data-period]","",""],["Read a sample statement","Click the Employee dropdown to inspect that employee’s illustrative earnings, deductions and net pay.","statements","#statement-employee","",""],["Compare periods","Click Reference period to choose the comparison baseline. The table shows exact-paise sample variances.","comparison","#baseline","",""],["Inspect team totals","Click a table sort button to order team totals. Use the nearby CSV button for a local export.","departments","#department-summary .apple-sort","#department-summary .apple-tools button","Use the available table tools to inspect team totals."],["Inspect the activity log","Click Event type to filter local setup, edit, review, approval and reopen activity. This is not a secure audit log.","audit","#event-filter","",""],["Schedule a sample appointment","Click Service, then select location, date and time. No external booking is submitted.","overview","#appointment-service","",""],["Export the register","Click Export register to download the current sample payroll register as a CSV. The tour does not download it automatically.","overview","[data-quick=export]","",""],["Reports & exports","Choose the highlighted Report type, then Status and From/To dates when available. Use Export filtered CSV or Print / Save as PDF for matching rows. Reset filters clears the choices.","departments",".report-kit select","",""]]};
const init=(doc,win)=>{
const $=id=>doc.getElementById(id),dialog=$('tour-dialog'),opener=$('tour-open');if(!dialog||!opener)return;
let current=0,returnTo=null,target=null,frame=0,active=false;
const seen=()=>{try{return win.localStorage.getItem(config.key)==='seen'}catch{return false}};
const remember=()=>{try{win.localStorage.setItem(config.key,'seen')}catch{}};
dialog.classList.add('guided-tour');dialog.setAttribute('aria-modal','false');dialog.setAttribute('aria-label','Interactive walkthrough');
const pointer=doc.createElement('div');pointer.className='guided-pointer';pointer.setAttribute('aria-hidden','true');pointer.textContent='↓ Click here';pointer.hidden=true;doc.body.append(pointer);
function clear(){if(target){target.classList.remove('guided-spotlight');target.removeAttribute('data-guide-target');target=null;}pointer.hidden=true;}
function visible(node){return Boolean(node&&!node.closest('[hidden]')&&node.getClientRects().length&&win.getComputedStyle(node).visibility!=='hidden'&&win.getComputedStyle(node).display!=='none'&&!node.disabled)}
function locate(selector){return selector?Array.from(doc.querySelectorAll(selector)).find(visible):null}
function route(key){if(config.mode==='button'){const nav=doc.querySelector('.sidebar [data-view="'+key+'"]');if(nav&&nav.getAttribute('aria-current')!=='page')nav.click()}else{if(win.location.hash!=='#'+key)win.location.hash=key}}
function position(){if(!active||!target||!visible(target)){pointer.hidden=true;return}
const rect=target.getBoundingClientRect(),vh=win.innerHeight,vw=win.innerWidth,dh=dialog.getBoundingClientRect().height;
const bottomInset=vw<768?76:20;const placeTop=rect.bottom>vh-dh-bottomInset-10;dialog.classList.toggle('guided-top',placeTop);
const top=rect.top<32;pointer.textContent=top?'↑ Click here':'↓ Click here';
pointer.style.left=Math.max(4,Math.min(vw-115,rect.left+rect.width/2-50))+'px';
pointer.style.top=(top?rect.bottom+4:rect.top-31)+'px';
pointer.hidden=(rect.bottom<=0||rect.top>=vh||rect.right<=0||rect.left>=vw);
}
function aim(focus=false){if(!active)return;const step=config.steps[current];clear();target=locate(step[3]);let fallback=false;if(!target&&step[4]){target=locate(step[4]);fallback=Boolean(target)}$('tour-description').textContent=fallback?step[5]:step[1];
$('tour-explore').disabled=!target;$('tour-explore').textContent=target?'Focus highlighted control ↗':'Control not available with current filters';
if(target){target.classList.add('guided-spotlight');target.setAttribute('data-guide-target','true');target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});if(focus)target.focus({preventScroll:true});position()}else{const area=$(step[2]);area?.scrollIntoView({block:'start'});dialog.classList.remove('guided-top')}
}
function render(){const step=config.steps[current];clear();$('tour-progress').textContent='Step '+(current+1)+' of '+config.steps.length;$('tour-heading').textContent=step[0];$('tour-description').textContent=step[1];$('tour-back').disabled=current===0;$('tour-next').textContent=current===config.steps.length-1?'Finish walkthrough':'Next →';route(step[2]);win.cancelAnimationFrame(frame);frame=win.requestAnimationFrame(()=>{aim();$('tour-heading').focus({preventScroll:true})})}
function open(){if(active||doc.body.classList.contains('workspace-locked'))return;active=true;current=0;returnTo=doc.activeElement;dialog.show();render()}
function finish(restore=true){remember();active=false;win.cancelAnimationFrame(frame);clear();if(dialog.open)dialog.close();if(restore){const isGood=returnTo?.isConnected&&!returnTo.closest('[hidden]')&&returnTo!==doc.body;(isGood?returnTo:opener).focus({preventScroll:true})}}
opener.addEventListener('click',open);$('tour-back').addEventListener('click',()=>{if(current>0){current--;render()}});$('tour-next').addEventListener('click',()=>{if(current===config.steps.length-1)finish();else{current++;render()}});$('tour-skip').addEventListener('click',()=>finish());$('tour-close').addEventListener('click',()=>finish());$('tour-explore').addEventListener('click',()=>aim(true));dialog.addEventListener('cancel',event=>{event.preventDefault();finish()});dialog.addEventListener('close',()=>{if(active)finish()});
doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&active&&!Array.from(doc.querySelectorAll('dialog[open]')).some(d=>d!==dialog)){e.preventDefault();finish()}});
win.addEventListener('resize',position);win.addEventListener('scroll',position,true);
doc.addEventListener('workspace:opened',()=>{if(!seen())open()});$('workspace-signout')?.addEventListener('click',()=>{if(active)finish(false)});
if(!seen()&&!doc.body.classList.contains('workspace-locked'))open();
return{open,finish,current:()=>current,aim};
};
if(typeof module!=='undefined'&&module.exports)module.exports={config,init};
else if(typeof document!=='undefined'){if(document.readyState==='complete')init(document,window);else document.addEventListener('DOMContentLoaded',()=>init(document,window),{once:true})}
})();
