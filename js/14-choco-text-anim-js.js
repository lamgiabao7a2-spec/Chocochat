(function(){
 let activeStop=null;
 window.animateMsgBubble=function(msgEl){
  if(!msgEl)return;
  const lk=(typeof load==='function'?load('chatLook',{}):{})||{};
  const mode=lk.textAnim||'stream';
  if(mode==='stream')return;
  const spd=Number(lk.textSpeed||2);
  const content=msgEl.querySelector('.assistant-content')||msgEl;
  const finalHtml=content.innerHTML;
  const plain=content.innerText||content.textContent||'';
  if(!plain.trim())return;

  if(typeof activeStop==='function'){activeStop();activeStop=null}

  if(mode==='fade'||mode==='slide'){
   const blocks=[...content.children];
   if(blocks.length){
    blocks.forEach((b,idx)=>{
     b.style.opacity='0';
     b.style.animationDelay=(idx*(spd===1?160:spd===3?55:95))+'ms';
     b.classList.add(mode==='fade'?'tx-fade':'tx-slide');
     setTimeout(()=>{b.style.opacity=''},(idx+1)*200+600);
    });
   }else{
    content.classList.add(mode==='fade'?'tx-fade':'tx-slide');
   }
   return;
  }

  let done=false,timer=null;
  const logEl=document.getElementById('log');
  const finish=()=>{
   if(done)return;done=true;
   clearInterval(timer);
   content.classList.remove('tx-caret');
   content.innerHTML=finalHtml;
   msgEl.removeEventListener('click',onTap);
   if(activeStop===finish)activeStop=null;
   if(typeof window.updateJumpDownBtn==='function')window.updateJumpDownBtn();
  };
  const onTap=(e)=>{if(!e.target.closest('button'))finish()};
  msgEl.addEventListener('click',onTap);
  activeStop=finish;

  // Keep any <scene> card visible immediately above the animating text
  const sc=content.querySelector('.scene');
  const scHtml=sc?sc.outerHTML:'';
  const textOnly=sc?plain.replace(sc.innerText||'','').trim():plain;
  const wrap=document.createElement('div');
  wrap.style.cssText='white-space:pre-wrap;line-height:1.6;min-height:1.6em';
  content.innerHTML=scHtml;
  content.append(wrap);
  content.classList.add('tx-caret');

  let lastScroll=0;
  const gentleScroll=()=>{
   if(!logEl)return;
   const now=Date.now();
   if(now-lastScroll<260)return;
   const dist=logEl.scrollHeight-logEl.scrollTop-logEl.clientHeight;
   if(dist<64){logEl.scrollTop=logEl.scrollHeight;lastScroll=now}
  };

  if(mode==='word'){
   const words=textOnly.split(/(\s+)/);
   let wi=0;
   const ms=spd===1?95:spd===3?32:58;
   timer=setInterval(()=>{
    wi+=2;
    if(wi>=words.length){finish();return}
    wrap.textContent=words.slice(0,wi).join('');
    gentleScroll();
   },ms);
   return;
  }
  // Typewriter mode (smooth textContent update, zero innerHTML flicker!)
  let i=0;
  const step=spd===1?2:spd===3?8:4;
  const ms=spd===1?28:spd===3?16:22;
  timer=setInterval(()=>{
   i+=step;
   if(i>=textOnly.length){finish();return}
   wrap.textContent=textOnly.slice(0,i);
   gentleScroll();
  },ms);
 };
})();
