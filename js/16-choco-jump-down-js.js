(()=>{
 function ensureBtn(){
  let btn=document.getElementById('jumpDownBtn');
  if(btn)return btn;
  btn=document.createElement('button');
  btn.id='jumpDownBtn';
  btn.type='button';
  btn.setAttribute('aria-label','Xuống cuối trang');
  btn.title='Xuống cuối trang';
  btn.textContent='↓';
  btn.onclick=()=>{
   const log=document.getElementById('log');
   if(!log)return;
   try{log.scrollTo({top:log.scrollHeight,behavior:'smooth'});}
   catch(e){log.scrollTop=log.scrollHeight;}
  };
  document.body.appendChild(btn);
  return btn;
 }
 function updateJumpDownBtn(){
  const app=document.getElementById('app');
  const log=document.getElementById('log');
  const btn=ensureBtn();
  if(!app||app.hidden||!log){btn.classList.remove('show');return;}
  const acts=document.getElementById('acts');
  const foot=document.querySelector('#app footer');
  if(acts&&foot){
   const b=(foot.offsetHeight||62)+(acts.offsetHeight||44)+12;
   btn.style.bottom=b+'px';
  }
  const dist=log.scrollHeight-log.scrollTop-log.clientHeight;
  if(dist>110)btn.classList.add('show');
  else btn.classList.remove('show');
 }
 window.updateJumpDownBtn=updateJumpDownBtn;
 function wire(){
  ensureBtn();
  const log=document.getElementById('log');
  if(log&&!log._jdBound){
   log._jdBound=true;
   log.addEventListener('scroll',updateJumpDownBtn,{passive:true});
  }
  updateJumpDownBtn();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);
 else wire();
 window.addEventListener('resize',updateJumpDownBtn,{passive:true});
 setInterval(updateJumpDownBtn,700);
})();
