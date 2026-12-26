(function(){
 const STOPWORDS=new Set(['của','những','nhưng','không','được','trong','một','này','đó','với','cho','cũng','như','đang','đã','sẽ','rất','hơn','nhiều','người','lại','mình','bạn','tôi','cậu','anh','em','cô','hắn','nàng','thì','mà','hay','hoặc','vì','nên','khi','lúc','từ','đến','vào','ra','lên','xuống','có','là','và','các','đây','kia','nào','sao','gì','ai','thế','vậy','nhé','nha','ạ','ơi','rồi','vẫn','chỉ','còn','đều','tại','theo','qua','về','cùng','nếu','tuy','dù','bởi','để','chưa','chẳng','từng','hết','ngay','luôn','quá','thật','nhìn','nói','hỏi','nghe','thấy','biết','nghĩ','muốn','làm','đi','đứng','ngồi','bước','cười','khẽ','nhẹ','mắt','tay','lòng','giọng','tiếng','mặt']);
 const DEFAULT_CLICHES=[
  'khẽ nhếch môi','khóe môi cong lên','ánh mắt sâu thẳm','không khí đặc quánh',
  'trái tim hẫng đi một nhịp','đôi đồng tử co rút','một cảm giác khó tả',
  'nụ cười đầy ẩn ý','chậm rãi cất giọng','bóng lưng cô độc',
  'hít một hơi thật sâu','lồng ngực thắt lại','im lặng bao trùm'
 ];
 const _normTok=s=>String(s||'').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu,' ');
 const _extractTerms=text=>{
  const raw=_normTok(text).split(/\s+/).filter(w=>w.length>=2&&!STOPWORDS.has(w));
  const out=new Set(raw);
  for(let i=0;i<raw.length-1;i++){
   const bi=raw[i]+' '+raw[i+1];
   if(bi.length>=5)out.add(bi);
  }
  return Array.from(out);
 };
 const _stripTags=t=>String(t||'').replace(/<(status|choices|scene|letter)[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/\s+/g,' ').trim();
 const _estTok=t=>t?Math.ceil(String(t).length/3.5):0;

 // ---------- 1. 🧠 Smart Recall (0 API local history lookup) ----------
 window.getSmartRecallReminder=function(cid,userText,recentHist){
  if(!cid||typeof opt==='undefined'||opt['smartRecall_'+cid]===false)return '';
  const all=(typeof hist!=='undefined'&&Array.isArray(hist[cid]))?hist[cid]:[];
  const winRaw=Number(opt['histWin_'+cid]);
  const win=Number.isFinite(winRaw)?winRaw:24;
  if(win===0||all.length<=win)return '';
  const older=all.slice(0,-win).filter(m=>m&&!m.metaCmd&&m.content);
  if(!older.length)return '';
  const queryText=[String(userText||''),...(Array.isArray(recentHist)?recentHist.slice(-2).map(m=>String(m&&m.content||'')):[])].join(' ');
  const terms=_extractTerms(queryText);
  if(!terms.length)return '';
  const scored=[];
  for(let idx=0;idx<older.length;idx++){
   const clean=_stripTags(older[idx].content);
   if(clean.length<25)continue;
   const hay=_normTok(clean);
   let score=0;
   for(const t of terms){
    if(hay.includes(t))score+=t.includes(' ')?3.2:1.2;
   }
   if(score>=2.4)scored.push({idx,score,role:older[idx].role==='user'?'Người chơi':'AI',clean});
  }
  if(!scored.length)return '';
  scored.sort((a,b)=>b.score-a.score||b.idx-a.idx);
  const picked=scored.slice(0,3);
  const lines=picked.map(x=>{
   const snip=x.clean.length>320?x.clean.slice(0,320).trim()+'…':x.clean;
   return '- [Lượt #'+(x.idx+1)+' · '+x.role+'] '+snip;
  });
  return 'KÝ ỨC NGUYÊN VĂN TÌM ĐƯỢC TỪ LỊCH SỬ CŨ (Smart Recall — tham chiếu chính xác nếu liên quan, không nhắc lộ hệ thống):\n'+lines.join('\n');
 };

 // ---------- 2. 🧹 Chống lặp văn (Anti-Cliché Guard) ----------
 window.getAntiClicheReminder=function(cid,recentHist){
  if(!cid||typeof opt==='undefined'||opt['antiCliche_'+cid]===false)return '';
  const customRaw=String(opt['antiClicheCustom_'+cid]||'').trim();
  const custom=customRaw?customRaw.split(/[,\n]+/).map(x=>x.trim()).filter(Boolean):[];
  const banned=[...DEFAULT_CLICHES,...custom].slice(0,25);
  const prevAsst=Array.isArray(recentHist)?recentHist.filter(m=>m&&m.role==='assistant'&&m.content).slice(-2):[];
  const openers=prevAsst.map(m=>_stripTags(m.content).slice(0,55).trim()).filter(x=>x.length>=12);
  let txt='QUY TẮC CHỐNG LẶP VĂN (Anti-Cliché Guard):\n'
   +'- TUYỆT ĐỐI TRÁNH dùng các cụm sáo mòn sau: '+banned.map(x=>'"'+x+'"').join(', ')+'.\n'
   +'- Đa dạng hóa động từ, nhịp câu và chi tiết giác quan tự nhiên; ưu tiên miêu tả hành động cụ thể thay vì nói sáo rỗng.';
  if(openers.length){
   txt+='\n- Không lặp lại cấu trúc mở đầu hoặc cử chỉ từ 2 lượt trước (đã dùng: '+openers.map(x=>'"'+x+'…"').join(' | ')+').';
  }
  return txt;
 };

 // ---------- 3. 🔍 Prompt Inspector (Soi gói dữ liệu & Token) ----------
 window.openPromptInspector=function(){
  if(typeof cur==='undefined'||!cur||!cur.id){
   if(typeof toast==='function')toast('Hãy mở một cuộc trò chuyện trước.');return;
  }
  const cid=cur.id;
  const draft=(document.getElementById('in')||{}).value||'';
  const hAll=(typeof hist!=='undefined'&&Array.isArray(hist[cid]))?hist[cid]:[];
  const _curWinR=Number(opt['histWin_'+cid]);
  const _curWin=Number.isFinite(_curWinR)?_curWinR:24;
  const _getRecent=()=>_curWin===0?hAll:hAll.slice(-_curWin);
  let recent=_getRecent();

  const buildBlocks=()=>{
   const wR=Number(opt['histWin_'+cid]);
   const wN=Number.isFinite(wR)?wR:24;
   recent=wN===0?hAll:hAll.slice(-wN);
   const sr=window.getSmartRecallReminder(cid,draft,recent);
   const ac=window.getAntiClicheReminder(cid,recent);
   const wh=typeof window.peekDirectorWhisper==='function'?window.peekDirectorWhisper(cid):'';
   const lr=typeof window.getLorebookReminder==='function'?window.getLorebookReminder(cid,draft,recent):'';
   const sb=typeof window.getStatusBoardReminder==='function'?window.getStatusBoardReminder(cid):'';
   const rw=typeof window.getRelWebReminder==='function'?window.getRelWebReminder(cid):'';
   const jn=typeof window.getJournalMemoryReminder==='function'?window.getJournalMemoryReminder(cid,draft):'';
   const pc=typeof window.getPacingVoiceReminder==='function'?window.getPacingVoiceReminder(cid,recent):'';
   const mp=typeof memoryPrompt==='function'?memoryPrompt(cid):'';
   const snap=window._chocoLastPromptSnapshot&&window._chocoLastPromptSnapshot.cid===cid?window._chocoLastPromptSnapshot:null;
   if(snap&&!draft.trim()&&snap.histWin===wN)return snap.blocks;
   return [
    {name:'System / Bot Brief (ước tính)',text:String(cur.brief||cur.bio||cur.intro||''),color:'#93c5fd'},
    {name:'Memory Pyramid (memoryPrompt)',text:mp,color:'#34d399'},
    {name:'Lịch sử chat gần nhất ('+recent.length+' lượt)',text:recent.map(m=>(m.role==='user'?'USER':'AI')+': '+_stripTags(m.content)).join('\n\n'),color:'#cbd5e1'},
    {name:'Nhật ký (Journal)',text:jn,color:'#fcd34d'},
    {name:'Codex & Arc',text:lr,color:'#a78bfa'},
    {name:'Mạng Quan hệ',text:rw,color:'#f9a8d4'},
    {name:'Status Board',text:sb,color:'#6ee7b7'},
    {name:'Nhịp truyện / Pacing',text:pc,color:'#fdba74'},
    {name:'🧠 Smart Recall (lịch sử cũ)',text:sr,color:'#38bdf8'},
    {name:'🧹 Chống lặp văn (Anti-Cliché)',text:ac,color:'#fca5a5'},
    {name:'🤫 Lời thì thầm Đạo diễn',text:wh,color:'#f472b6'}
   ];
  };

  const bg=document.createElement('div');bg.className='pi-bg';
  const card=document.createElement('div');card.className='pi-card';
  const head=document.createElement('div');head.className='pi-head';
  head.innerHTML='<h3>🔍 Soi Prompt & Ước tính Token</h3>';
  const closeB=document.createElement('button');closeB.className='gc-btn';closeB.textContent='×';closeB.onclick=()=>bg.remove();
  head.append(closeB);

  const ctrls=document.createElement('div');ctrls.className='pi-ctrl';
  const totalTxt=document.createElement('div');totalTxt.style.cssText='font-size:12.5px;color:#cbd5e1';
  const meter=document.createElement('div');meter.className='pi-meter';
  const listEl=document.createElement('div');

  const customLabel=document.createElement('div');customLabel.style.cssText='font-size:11.5px;color:#94a3b8;margin-top:12px';
  customLabel.textContent='Cụm từ cấm bổ sung cho Chống lặp văn (cách nhau bằng dấu phẩy hoặc xuống dòng):';
  const customTa=document.createElement('textarea');customTa.className='pi-ta';customTa.rows=2;
  customTa.placeholder='Ví dụ: bất giác, ánh mắt phức tạp, thở dài thườn thượt...';
  customTa.value=String(opt['antiClicheCustom_'+cid]||'');
  customTa.onchange=()=>{opt['antiClicheCustom_'+cid]=customTa.value;if(typeof save==='function')save('opt',opt);renderAllBlocks();if(typeof toast==='function')toast('Đã cập nhật danh sách chống lặp văn.');};

  const mkChip=(key,txt)=>{
   const lb=document.createElement('label');lb.className='pi-chip';
   const cb=document.createElement('input');cb.type='checkbox';cb.checked=opt[key]!==false;
   cb.onchange=()=>{opt[key]=cb.checked;if(typeof save==='function')save('opt',opt);renderAllBlocks();};
   lb.append(cb,Object.assign(document.createElement('span'),{textContent:txt}));
   return lb;
  };
  const winWrap=document.createElement('div');
  winWrap.style.cssText='display:flex;align-items:center;gap:8px;width:100%;margin:4px 0 6px;padding:7px 10px;border-radius:10px;background:#1b2232;border:1px solid rgba(56,189,248,.28);font-size:12px;color:#e0f2fe';
  const winLbl=document.createElement('span');winLbl.textContent='📜 Cửa sổ lịch sử gửi kèm:';
  const winSel=document.createElement('select');
  winSel.style.cssText='margin-left:auto;background:#0f172a;color:#bae6fd;border:1px solid rgba(125,211,252,.4);border-radius:8px;padding:4px 8px;font-size:12px';
  const curWinVal=Number.isFinite(Number(opt['histWin_'+cid]))?Number(opt['histWin_'+cid]):24;
  [[12,'12 lượt cuối (nhẹ nhất)'],[24,'24 lượt cuối (khuyên dùng)'],[40,'40 lượt cuối'],[80,'80 lượt cuối (cũ)'],[0,'Toàn bộ lịch sử']].forEach(([val,lbl])=>{
   const o=document.createElement('option');o.value=String(val);o.textContent=lbl;if(curWinVal===val)o.selected=true;winSel.append(o);
  });
  winSel.onchange=()=>{
   opt['histWin_'+cid]=Number(winSel.value);
   if(typeof save==='function')save('opt',opt);
   renderAllBlocks();
   if(typeof toast==='function')toast('Đã đổi cửa sổ lịch sử: '+(Number(winSel.value)===0?'Toàn bộ':winSel.value+' lượt cuối'));
  };
  winWrap.append(winLbl,winSel);
  ctrls.append(
   winWrap,
   mkChip('smartRecall_'+cid,'🧠 Smart Recall'),
   mkChip('antiCliche_'+cid,'🧹 Chống lặp văn'),
   mkChip('continuity_'+cid,'🔒 Continuity Rules')
  );

  const renderAllBlocks=()=>{
   const blocks=buildBlocks();
   const totalChars=blocks.reduce((sum,b)=>sum+(b.text?b.text.length:0),0);
   const totalTok=_estTok('x'.repeat(totalChars));
   totalTxt.innerHTML='Tổng ước tính lượt này: <strong style="color:#7dd3fc">~'+totalTok.toLocaleString('vi-VN')+' token</strong> ('+totalChars.toLocaleString('vi-VN')+' ký tự) · '+hAll.length+' lượt trong lịch sử.';
   meter.innerHTML='';
   if(totalChars>0){
    blocks.forEach(b=>{
     if(!b.text)return;
     const seg=document.createElement('div');seg.className='pi-seg';
     seg.style.cssText='width:'+Math.max(1,(b.text.length/totalChars)*100).toFixed(2)+'%;background:'+b.color;
     seg.title=b.name;meter.append(seg);
    });
   }
   listEl.innerHTML='';
   blocks.forEach(b=>{
    const d=document.createElement('details');d.className='pi-blk';
    const sm=document.createElement('summary');
    const tok=_estTok(b.text);
    sm.innerHTML='<span style="display:flex;align-items:center;gap:7px"><i style="width:9px;height:9px;border-radius:50%;background:'+b.color+';display:inline-block"></i>'+b.name+'</span><span style="font-weight:400;color:'+(tok?'#93c5fd':'#64748b')+'">'+(tok?'~'+tok+' tok':'trống')+'</span>';
    const pre=document.createElement('pre');
    pre.textContent=b.text||'(Không có dữ liệu hoặc đang tắt ở lượt này.)';
    d.append(sm,pre);listEl.append(d);
   });
  };
  renderAllBlocks();
  card.append(head,ctrls,totalTxt,meter,listEl,customLabel,customTa);
  bg.onclick=ev=>{if(ev.target===bg)bg.remove();};
  bg.append(card);document.body.append(bg);
 };
})();
