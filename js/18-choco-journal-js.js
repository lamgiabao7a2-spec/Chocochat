(()=>{
 const norm=(s)=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
 function getJournal(cid){
  const arr=opt['journal_'+cid];
  return Array.isArray(arr)?arr:[];
 }
 function saveJournal(cid,arr){
  opt['journal_'+cid]=arr;
  if(typeof save==='function')save('opt',opt);
 }
 function isRecallOn(cid){
  return opt['journalRecall_'+cid]!==false;
 }
 function cleanMsg(m){
  return String((m&&m.content)||'').replace(/<(scene|status|choices|image|video)>[\s\S]*?<\/\1>/gi,'').replace(/\s+/g,' ').trim();
 }
 function getKeywords(text){
  const stop=new Set(['anh','chi','em','toi','ban','minh','cau','co','chu','ong','ba','nay','kia','day','do','tai','trong','ngoai','cho','cua','voi','hay','nhung','khong','duoc','mot','hai','ba','bon','nam','sau','bay','tam','chin','muoi','roi','dang','se','da','rat','qua','lam','khi','luc','neu','thi','ma','va','nhu','la','co','di','ve','den','noi','nghe','nhin','thay','hoi','biet','muon','can','phai','nua','thoi','nhe','nha','a','o','u','e','i']);
  return norm(text).split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!stop.has(w));
 }
 // Invisible smart memory recall (userText + recent context + Vietnamese bigram scoring)
 window.getJournalMemoryReminder=function(cid,userText){
  if(!cid||!isRecallOn(cid))return '';
  const list=getJournal(cid);
  if(!list.length)return '';
  const pinned=list.filter(x=>x.pinned).slice(-4);
  const recent=list.filter(x=>!x.pinned).slice(-2);
  let ctxText=String(userText||'');
  try{
   const hArr=(typeof hist!=='undefined'&&hist[cid])||[];
   const tailTxt=hArr.filter(m=>m.role==='user'||m.role==='assistant').slice(-3).map(m=>String(m.content||'').replace(/<[^>]+>/g,' ').slice(0,450)).join(' ');
   ctxText=ctxText+' '+tailTxt;
  }catch(err){}
  const uWords=getKeywords(ctxText);
  const rawTokens=norm(ctxText).split(/[^a-z0-9]+/).filter(w=>w.length>=2);
  const bigrams=[];
  for(let i=0;i<rawTokens.length-1&&bigrams.length<40;i++){
   bigrams.push(rawTokens[i]+' '+rawTokens[i+1]);
  }
  const matched=[];
  if(uWords.length||bigrams.length){
   for(const e of list){
    if(pinned.includes(e)||recent.includes(e))continue;
    const hay=norm([e.title,e.location,e.summary,(e.chars||[]).join(' ')].join(' '));
    let score=0;
    const seenW=new Set();
    for(const w of uWords){if(!seenW.has(w)&&hay.includes(w)){seenW.add(w);score+=1;}}
    const seenB=new Set();
    for(const b of bigrams){if(!seenB.has(b)&&hay.includes(b)){seenB.add(b);score+=3;}}
    if(score>=3||(uWords.length===1&&score>=1))matched.push({e,score});
   }
   matched.sort((a,b)=>b.score-a.score);
  }
  const picked=[...pinned,...matched.slice(0,3).map(x=>x.e),...recent];
  const seen=new Set();
  const lines=[];
  for(const e of picked){
   if(!e||seen.has(e.id))continue;seen.add(e.id);
   const meta=[e.time,e.location].filter(Boolean).join(' · ');
   lines.push(`- ${e.pinned?'[Ký ức quan trọng] ':''}${e.title||'Mốc truyện'}${meta?' ('+meta+')':''}: ${e.summary||''}`);
  }
  if(!lines.length)return '';
  return `[GỢI NHẮC KÝ ỨC CỐT TRUYỆN — nhớ tự nhiên các chi tiết/lời hứa cũ nếu phù hợp, không nhắc cứng máy móc]:\n`+lines.join('\n');
 };

 function jumpToMsg(idx){
  const log=document.getElementById('log');
  if(!log)return;
  const kids=log.querySelectorAll('.msg');
  const target=kids[Math.max(0,Math.min(kids.length-1,idx))];
  if(!target)return;
  try{target.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){target.scrollIntoView();}
  const oldBg=target.style.background;
  target.style.transition='background .4s ease';
  target.style.background='rgba(251,191,36,.2)';
  setTimeout(()=>{target.style.background=oldBg||'';},1600);
 }

 function openEditEntry(cid,entry,onDone){
  const tIn=el('input',{type:'text',placeholder:'Tiêu đề chương / mốc (ví dụ: Chương 1 · Buổi gặp đầu)',value:(entry&&entry.title)||'',style:'width:100%'});
  const tmIn=el('input',{type:'text',placeholder:'Thời gian (ví dụ: Sáng thứ 2, 07:00)',value:(entry&&entry.time)||'',style:'width:100%'});
  const lcIn=el('input',{type:'text',placeholder:'Địa điểm (ví dụ: Dinh thự Laurent)',value:(entry&&entry.location)||'',style:'width:100%'});
  const chIn=el('input',{type:'text',placeholder:'Nhân vật (ngăn cách bằng dấu phẩy)',value:(entry&&Array.isArray(entry.chars)?entry.chars.join(', '):''),style:'width:100%'});
  const smIn=el('textarea',{rows:4,placeholder:'Tóm tắt diễn biến chính, lời hứa, chi tiết đáng nhớ...',value:(entry&&entry.summary)||'',style:'width:100%'});
  const pinChk=el('input',{type:'checkbox',checked:!!(entry&&entry.pinned)});
  const pinLbl=el('label',{style:'display:flex;align-items:center;gap:8px;font-size:13px'},pinChk,'📌 Ghim làm ký ức gợi nhắc (AI luôn nhớ)');
  const sv=btn('Lưu mốc nhật ký',()=>{
   const arr=getJournal(cid);
   const chars=chIn.value.split(',').map(x=>x.trim()).filter(Boolean);
   const hLen=(typeof hist!=='undefined'&&Array.isArray(hist[cid]))?hist[cid].length:0;
   if(entry){
    const hit=arr.find(x=>x.id===entry.id);
    if(hit){
     hit.title=tIn.value.trim()||'Mốc truyện';
     hit.time=tmIn.value.trim();
     hit.location=lcIn.value.trim();
     hit.chars=chars;
     hit.summary=smIn.value.trim();
     hit.pinned=pinChk.checked;
    }
   }else{
    arr.push({
     id:'j_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),
     title:tIn.value.trim()||('Mốc #'+(arr.length+1)),
     time:tmIn.value.trim(),
     location:lcIn.value.trim(),
     chars,
     summary:smIn.value.trim(),
     pinned:pinChk.checked,
     msgRange:[Math.max(0,hLen-1),Math.max(0,hLen-1)],
     createdAt:Date.now()
    });
   }
   saveJournal(cid,arr);
   if(onDone)onDone();
  });
  dialog(entry?'✎ Sửa mốc nhật ký':'＋ Thêm mốc nhật ký',
   el('div',{style:'display:grid;gap:8px'},tIn,tmIn,lcIn,chIn,smIn,pinLbl,sv));
 }

 async function aiSummarizeNew(cid,statusEl,onDone){
  const h=(typeof hist!=='undefined'&&Array.isArray(hist[cid]))?hist[cid]:[];
  if(!h.length)return toast('Chưa có lịch sử chat để tóm tắt.');
  if(typeof hasAI==='function'&&!hasAI())return toast('Chưa kết nối API AI.');
  const arr=getJournal(cid);
  const lastDone=arr.reduce((mx,e)=>Math.max(mx,(e.msgRange&&Number.isFinite(e.msgRange[1]))?e.msgRange[1]:-1),-1);
  const start=Math.max(0,lastDone+1);
  const end=h.length-1;
  if(start>end){
   toast('Đã tóm tắt hết tới tin mới nhất! Dùng "Thêm mốc tay" nếu muốn ghi thêm.');
   return;
  }
  // Cap chunk size for fast low-token summary
  const sliceStart=Math.max(start,end-23);
  const excerpt=h.slice(sliceStart,end+1).map((m,k)=>{
   const who=m.role==='user'?'Người chơi':(cur&&cur.name?cur.name:'AI');
   return `#${sliceStart+k+1} ${who}: ${cleanMsg(m).slice(0,550)}`;
  }).join('\n');
  statusEl.textContent='⏳ Đang nhờ AI tóm tắt tin #'+(sliceStart+1)+'–#'+(end+1)+'...';
  const prompt='Bạn là người chép nhật ký cốt truyện roleplay. Hãy tóm tắt NGẮN GỌN diễn biến dưới đây thành MỘT mốc nhật ký để gợi nhắc ký ức về sau (nhấn mạnh lời hứa, sự kiện mới, thay đổi quan hệ).\n'
   +'CHỈ trả về JSON hợp lệ duy nhất dạng: {"title":"Tên chương/mốc ngắn","time":"Thời gian trong truyện hoặc trống","location":"Địa điểm chính","summary":"Tóm tắt 2-3 câu rõ ý","chars":["Tên1","Tên2"]}\n\n'
   +'DIỄN BIẾN:\n'+excerpt;
  try{
   const raw=await chat([{role:'user',content:prompt}],420);
   const mJson=String(raw||'').replace(/```json|```/gi,'').match(/\{[\s\S]*\}/);
   if(!mJson)throw Error('AI chưa trả JSON hợp lệ');
   const obj=JSON.parse(mJson[0]);
   arr.push({
    id:'j_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),
    title:String(obj.title||('Mốc #'+(arr.length+1))).trim(),
    time:String(obj.time||'').trim(),
    location:String(obj.location||'').trim(),
    summary:String(obj.summary||'').trim(),
    chars:Array.isArray(obj.chars)?obj.chars.map(x=>String(x).trim()).filter(Boolean):[],
    pinned:false,
    msgRange:[sliceStart,end],
    createdAt:Date.now()
   });
   saveJournal(cid,arr);
   statusEl.textContent='✅ Đã lưu mốc mới (tin #'+(sliceStart+1)+'–#'+(end+1)+')!';
   if(onDone)onDone();
  }catch(e){
   statusEl.textContent='Chưa tóm tắt được: '+(e.message||e);
  }
 }

 window.openStoryJournal=function(){
  if(typeof cur==='undefined'||!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
  const cid=cur.id;
  const statusEl=el('p',{className:'cc-hint',style:'margin:4px 0 6px',textContent:'Gom diễn biến theo từng mốc ngắn để xem lại mạch truyện dài và tự gợi nhắc ký ức cho AI.'});
  const recallChk=el('input',{type:'checkbox',checked:isRecallOn(cid)});
  recallChk.onchange=()=>{opt['journalRecall_'+cid]=recallChk.checked;if(typeof save==='function')save('opt',opt);toast(recallChk.checked?'Đã bật gợi nhắc ký ức tự động!':'Đã tắt gợi nhắc ký ức tự động.');};
  const recallRow=el('label',{style:'display:flex;align-items:center;gap:8px;font-size:12.5px;padding:7px 10px;border-radius:10px;background:rgba(125,211,252,.08);border:1px solid rgba(125,211,252,.22);margin-bottom:6px'},
   recallChk,'🧠 Tự động gợi nhắc ký ức (ghim + khớp từ khóa + 2 mốc gần nhất)');
  const listBox=el('div',{className:'jn-list'});
  const topBar=el('div',{style:'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px'});
  const aiBtn=btn('✨ AI tóm tắt mốc mới',()=>{aiBtn.disabled=true;aiSummarizeNew(cid,statusEl,()=>{aiBtn.disabled=false;paint();}).finally(()=>{aiBtn.disabled=false;});});
  aiBtn.style.cssText='background:linear-gradient(135deg,#38bdf8,#6366f1);color:#fff;border:0';
  const addBtn=btn('＋ Thêm tay',()=>openEditEntry(cid,null,()=>window.openStoryJournal()));
  topBar.append(aiBtn,addBtn);

  const paint=()=>{
   const arr=getJournal(cid);
   listBox.replaceChildren();
   if(!arr.length){
    listBox.append(el('p',{className:'cc-hint',style:'margin:8px 0',textContent:'Chưa có mốc nhật ký nào. Bấm "✨ AI tóm tắt mốc mới" để tự ghi lại chặng truyện hiện tại.'}));
    return;
   }
   arr.slice().reverse().forEach(e=>{
    const card=el('div',{className:'jn-item'+(e.pinned?' pinned':'')});
    const head=el('div',{style:'display:flex;justify-content:space-between;align-items:flex-start;gap:8px'});
    head.append(el('b',{style:'font-size:14px;line-height:1.3',textContent:e.title||'Mốc truyện'}));
    if(e.msgRange&&Number.isFinite(e.msgRange[0])){
     head.append(el('span',{style:'font-size:10.5px;opacity:.65;white-space:nowrap',textContent:'#'+(e.msgRange[0]+1)+(e.msgRange[1]>e.msgRange[0]?'–'+(e.msgRange[1]+1):'')}));
    }
    card.append(head);
    const metaParts=[e.time?'🕒 '+e.time:'',e.location?'📍 '+e.location:''].filter(Boolean);
    if(metaParts.length||((e.chars||[]).length)){
     const mRow=el('div',{className:'jn-meta'});
     metaParts.forEach(t=>mRow.append(el('span',{className:'jn-pill',textContent:t})));
     (e.chars||[]).slice(0,5).forEach(nm=>mRow.append(el('span',{className:'jn-pill',textContent:'👤 '+nm})));
     card.append(mRow);
    }
    if(e.summary)card.append(el('div',{className:'jn-sum',textContent:e.summary}));
    const acts=el('div',{className:'jn-acts'});
    const pinB=el('button',{type:'button',className:'jn-btn'+(e.pinned?' on':''),textContent:e.pinned?'📌 Đã ghim ký ức':'📌 Ghim ký ức',onclick:()=>{
     e.pinned=!e.pinned;saveJournal(cid,arr);paint();
    }});
    acts.append(pinB);
    if(e.msgRange&&Number.isFinite(e.msgRange[0])){
     acts.append(el('button',{type:'button',className:'jn-btn',textContent:'↗ Tới tin',onclick:()=>{$('dlg').close();jumpToMsg(e.msgRange[0]);}}));
    }
    acts.append(el('button',{type:'button',className:'jn-btn',textContent:'✎',onclick:()=>openEditEntry(cid,e,()=>window.openStoryJournal())}));
    acts.append(el('button',{type:'button',className:'jn-btn',textContent:'🗑',onclick:()=>{
     const next=arr.filter(x=>x.id!==e.id);saveJournal(cid,next);paint();
    }}));
    card.append(acts);
    listBox.append(card);
   });
  };
  paint();
  dialog('📖 Nhật ký & Gợi nhắc ký ức',statusEl,recallRow,topBar,listBox);
 };
})();
