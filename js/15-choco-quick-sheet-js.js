(function(){
 function getSheet(){
  let sh=document.getElementById('quickSheet');
  if(!sh){
   sh=document.createElement('div');sh.id='quickSheet';sh.hidden=true;
   const items=[
    ['📱','Điện thoại',()=>{sh.hidden=true;if(typeof window.openPhone==='function')window.openPhone('dm')}],
    ['🎨','Tạo ảnh',()=>{sh.hidden=true;const b=document.getElementById('imgBtn');if(b)b.click()}],
    ['🎬','Yêu cầu',()=>{sh.hidden=true;if(typeof window.openRequests==='function')window.openRequests()}],
    ['💡','Gợi ý',()=>{sh.hidden=true;const b=document.getElementById('tip');if(b)b.click()}],
    ['📊','Status',()=>{sh.hidden=true;if(typeof window.openStatusBoard==='function')window.openStatusBoard()}],
    ['🕸','Quan hệ',()=>{sh.hidden=true;if(typeof window.openRelWeb==='function')window.openRelWeb()}],
    ['📖','Nhật ký',()=>{sh.hidden=true;if(typeof window.openStoryJournal==='function')window.openStoryJournal()}],
    ['📘','Codex',()=>{sh.hidden=true;if(typeof window.openCodex==='function')window.openCodex()}],
    ['🤖','Trợ lý AI',()=>{sh.hidden=true;if(typeof window.openAiAssistant==='function')window.openAiAssistant()}],
    ['✨','Codex tự hành',()=>{sh.hidden=true;if(typeof window.openAutoCodex==='function')window.openAutoCodex()}],
    ['🔍','Soi Prompt',()=>{sh.hidden=true;if(typeof window.openPromptInspector==='function')window.openPromptInspector()}],
    ['🤫','Đạo diễn',()=>{sh.hidden=true;if(typeof window.openDirectorWhisper==='function')window.openDirectorWhisper()}],
    ['🌿','Mốc lưu',()=>{sh.hidden=true;if(typeof openSaveSlots==='function')openSaveSlots()}],
    ['▣','Hồ sơ NV',()=>{sh.hidden=true;if(typeof openProfiles==='function')openProfiles()}],
    ['🧊','Trợ lý 3D',()=>{sh.hidden=true;if(typeof window.openVrm3dRoom==='function')window.openVrm3dRoom()}],
    ['☰','Menu đầy đủ',()=>{sh.hidden=true;if(typeof menu==='function')menu()}]
   ];
   items.forEach(([ic,lb,fn,full])=>{
    const b=document.createElement('button');b.type='button';
    if(full==='span2'){b.style.cssText='grid-column:span 2;flex-direction:row;gap:8px;padding:9px 12px;background:rgba(255,255,255,.05)';}
    else if(full){b.style.cssText='grid-column:1/-1;flex-direction:row;gap:8px;padding:9px 12px;background:rgba(255,255,255,.04)';}
    b.innerHTML=`<span>${ic}</span><span>${lb}</span>`;
    b.onclick=fn;sh.append(b);
   });
   document.body.append(sh);
   document.addEventListener('click',(e)=>{
    if(sh.hidden)return;
    if(e.target.closest('#quickSheet')||e.target.closest('#more'))return;
    sh.hidden=true;
    const mb=document.getElementById('more');if(mb)mb.textContent='＋';
   });
  }
  return sh;
 }
 window.toggleQuickSheet=function(){
  const sh=getSheet();
  sh.hidden=!sh.hidden;
  const mb=document.getElementById('more');
  if(mb)mb.textContent=sh.hidden?'＋':'×';
 };
})();
