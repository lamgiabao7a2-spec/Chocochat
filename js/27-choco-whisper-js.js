(function(){
 let badgeEl=null;
 const _fmt=raw=>'CHỈ ĐẠO HẬU TRƯỜNG KÍN (Director Whisper — chỉ AI biết để diễn đạt ở lượt này, tuyệt đối KHÔNG nhắc lại hay để lộ ra thoại):\n'+raw;
 window.peekDirectorWhisper=function(cid){
  if(!cid||typeof opt==='undefined')return '';
  const raw=String(opt['whisper_'+cid]||'').trim();
  return raw?_fmt(raw):'';
 };
 window.consumeDirectorWhisper=function(cid){
  if(!cid||typeof opt==='undefined')return '';
  const raw=String(opt['whisper_'+cid]||'').trim();
  if(!raw)return '';
  if(!opt['whisperPin_'+cid]){
   delete opt['whisper_'+cid];
   if(typeof save==='function')save('opt',opt);
   setTimeout(()=>window.refreshDirectorWhisperBadge&&window.refreshDirectorWhisperBadge(),80);
  }
  return _fmt(raw);
 };
 window.refreshDirectorWhisperBadge=function(){
  const cid=(typeof cur!=='undefined'&&cur&&cur.id)?cur.id:'';
  const appOpen=document.getElementById('app')&&!document.getElementById('app').hidden;
  const raw=(cid&&typeof opt!=='undefined')?String(opt['whisper_'+cid]||'').trim():'';
  if(!appOpen||!raw){
   if(badgeEl){badgeEl.remove();badgeEl=null;}
   return;
  }
  if(!badgeEl){
   badgeEl=document.createElement('button');
   badgeEl.type='button';
   badgeEl.className='dw-badge';
   badgeEl.onclick=()=>window.openDirectorWhisper();
   document.body.append(badgeEl);
  }
  const pin=!!opt['whisperPin_'+cid];
  const short=raw.length>28?raw.slice(0,28).trim()+'…':raw;
  badgeEl.textContent='🤫 '+(pin?'[Ghim] ':'[1 lượt] ')+short;
 };
 window.openDirectorWhisper=function(){
  if(typeof cur==='undefined'||!cur||!cur.id){
   if(typeof toast==='function')toast('Hãy mở một cuộc trò chuyện trước.');return;
  }
  const cid=cur.id;
  const bg=document.createElement('div');bg.className='pi-bg';
  const card=document.createElement('div');card.className='pi-card';
  const head=document.createElement('div');head.className='pi-head';
  head.innerHTML='<h3>🤫 Lời thì thầm Đạo diễn</h3>';
  const closeB=document.createElement('button');closeB.className='gc-btn';closeB.textContent='×';closeB.onclick=()=>bg.remove();
  head.append(closeB);

  const hint=document.createElement('div');
  hint.style.cssText='font-size:12px;color:#9ca3af;line-height:1.45';
  hint.textContent='Gửi chỉ đạo kín cho AI ngay ở lượt kế tiếp — nhân vật không biết và lời nhắc này sẽ KHÔNG hiện thành tin nhắn trong khung chat.';

  const ta=document.createElement('textarea');ta.className='pi-ta';ta.rows=4;
  ta.placeholder='Ví dụ: Cho nhân vật ngập ngừng trước khi đáp, chưa tiết lộ bí mật vội, tập trung vào bầu không khí yên tĩnh…';
  ta.value=String(opt['whisper_'+cid]||'');

  const chipsWrap=document.createElement('div');chipsWrap.className='dw-chips';
  const presets=[
   'Hé lộ nhẹ một manh mối nhỏ, chưa nói thẳng',
   'Đổi nhịp chậm rãi và sâu lắng hơn',
   'Tạo chút căng thẳng ngầm dưới vẻ bình thường',
   'Tập trung miêu tả biểu cảm và cử chỉ nhỏ',
   'Cho nhân vật do dự hoặc giấu cảm xúc thật',
   'Gợi mở tự nhiên hướng chuyển cảnh mới'
  ];
  presets.forEach(p=>{
   const cb=document.createElement('button');cb.type='button';cb.className='dw-chip';cb.textContent=p;
   cb.onclick=()=>{ta.value=ta.value.trim()?(ta.value.trim()+'; '+p):p;ta.focus();};
   chipsWrap.append(cb);
  });

  const pinLbl=document.createElement('label');
  pinLbl.style.cssText='display:flex;align-items:center;gap:8px;font-size:12.5px;color:#e5e7eb;margin:6px 0 12px;cursor:pointer';
  const pinCb=document.createElement('input');pinCb.type='checkbox';pinCb.checked=!!opt['whisperPin_'+cid];
  pinCb.style.cssText='accent-color:#ec4899;width:16px;height:16px;margin:0';
  pinLbl.append(pinCb,Object.assign(document.createElement('span'),{textContent:'Ghim liên tục nhiều lượt (tắt = tự xóa sau 1 lượt gửi)'}));

  const foot=document.createElement('div');foot.style.cssText='display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
  const clrB=document.createElement('button');clrB.className='gc-btn';clrB.textContent='Xóa lời thì thầm';
  clrB.onclick=()=>{
   delete opt['whisper_'+cid];delete opt['whisperPin_'+cid];
   if(typeof save==='function')save('opt',opt);
   window.refreshDirectorWhisperBadge();
   bg.remove();
   if(typeof toast==='function')toast('Đã xóa lời thì thầm Đạo diễn.');
  };
  const saveB=document.createElement('button');saveB.className='gc-btn pri';
  saveB.style.cssText='background:#db2777;border-color:#f472b6';
  saveB.textContent='🤫 Gài lời thì thầm';
  saveB.onclick=()=>{
   const v=ta.value.trim();
   if(v){opt['whisper_'+cid]=v;opt['whisperPin_'+cid]=pinCb.checked;}
   else{delete opt['whisper_'+cid];delete opt['whisperPin_'+cid];}
   if(typeof save==='function')save('opt',opt);
   window.refreshDirectorWhisperBadge();
   bg.remove();
   if(typeof toast==='function')toast(v?(pinCb.checked?'🤫 Đã ghim lời thì thầm liên tục.':'🤫 Đã gài lời thì thầm cho lượt kế tiếp.'):'Đã tắt lời thì thầm.');
  };
  foot.append(clrB,saveB);
  card.append(head,hint,ta,chipsWrap,pinLbl,foot);
  bg.onclick=ev=>{if(ev.target===bg)bg.remove();};
  bg.append(card);document.body.append(bg);
  setTimeout(()=>ta.focus(),60);
 };
 // Keep floating badge synced when switching conversations/home
 setInterval(()=>{if(typeof window.refreshDirectorWhisperBadge==='function')window.refreshDirectorWhisperBadge();},1400);
})();
