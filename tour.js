/* Accessible, browser-local first-visit product tour. No external dependencies. */
(function(){
  'use strict';
  const config={"key": "payledger-tour.v1", "mode": "button", "steps": [["Welcome to PayLedger", "Explore sample compensation and approval workflows using sample amounts only. This browser-local educational project has no actual payroll, payments, employment or tax calculations.", "overview"], ["Choose a pay period", "Select November 2026 (approved), December 2026 (draft) or January 2027 (draft) to inspect sample gross pay, arbitrary deductions and net pay.", "runs"], ["Edit the draft register", "On Overview choose a draft run, search or filter the compensation register by department, then open Edit on a row to change sample base, allowance and bonus.", "overview"], ["Review and approve sample values", "Use Overview Run status to mark a draft reviewed, approve the reviewed run and reopen it when permitted. No actual payroll is sent.", "overview"], ["Inspect statements and comparisons", "Select an employee to view a sample statement. Period comparison shows exact-cent variance against a chosen reference run; department reports aggregate by team.", "statements"], ["Reports, log and calculations", "Explore Department reports, Activity log and Calculation guide. Export register on Overview downloads selected sample cents; Reset restores sample periods and event history.", "guide"]]};
  const init=(doc,win)=>{
    const $=id=>doc.getElementById(id),dialog=$('tour-dialog'),opener=$('tour-open');
    if(!dialog||!opener)return;
    let current=0,returnTo=null,leavingFor=null;
    const seen=()=>{try{return win.localStorage.getItem(config.key)==='seen'}catch{return false}};
    const remember=()=>{try{win.localStorage.setItem(config.key,'seen')}catch{/* storage disabled */}};
    function render(){
      const step=config.steps[current];
      $('tour-progress').textContent='Step '+(current+1)+' of '+config.steps.length;
      $('tour-heading').textContent=step[0];$('tour-description').textContent=step[1];
      $('tour-back').disabled=current===0;
      $('tour-next').textContent=current===config.steps.length-1?'Finish walkthrough':'Next →';
      $('tour-heading').focus();
    }
    function open(){
      if(dialog.open)return;
      current=0;returnTo=doc.activeElement;leavingFor=null;
      dialog.showModal();render();
    }
    function finish(){remember();if(dialog.open)dialog.close()}
    opener.addEventListener('click',open);
    $('tour-back').addEventListener('click',()=>{if(current>0){current--;render()}});
    $('tour-next').addEventListener('click',()=>{if(current===config.steps.length-1)finish();else{current++;render()}});
    $('tour-skip').addEventListener('click',finish);$('tour-close').addEventListener('click',finish);
    $('tour-explore').addEventListener('click',()=>{leavingFor=config.steps[current][2];finish()});
    dialog.addEventListener('cancel',event=>{event.preventDefault();finish()});
    dialog.addEventListener('close',()=>{
      remember();
      if(leavingFor){
        const key=leavingFor;leavingFor=null;
        const target=config.mode==='button'?doc.querySelector('[data-view="'+key+'"]'):doc.querySelector('a[href="#'+key+'"]');
        if(target){target.click();target.focus()}else if(config.mode==='anchor')win.location.hash=key;
      }else if(returnTo&&typeof returnTo.focus==='function'&&returnTo!==doc.body){returnTo.focus()}
      else opener.focus();
    });
    if(!seen()&&!doc.body?.classList?.contains('workspace-locked'))open();
    doc.addEventListener?.('workspace:opened',()=>{if(!seen())open();});
    return {open,finish,current:()=>current};
  };
  if(typeof module!=='undefined'&&module.exports)module.exports={config,init};
  else if(typeof document!=='undefined'){
    if(document.readyState==='complete')init(document,window);
    else document.addEventListener('DOMContentLoaded',()=>init(document,window),{once:true});
  }
})();
