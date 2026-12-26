(()=>{
 function _aaEsc(t){return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
 function _aaMd(raw){
  let s=_aaEsc(raw);const cbs=[];
  s=s.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g,(_,l,c)=>{const i=cbs.length;cbs.push('<pre><code>'+c.replace(/^\n+|\n+$/g,'')+'</code></pre>');return '\x00CB'+i+'\x00';});
  const out=[];let ul=false,ol=false;
  const cl=()=>{if(ul){out.push('</ul>');ul=false;}if(ol){out.push('</ol>');ol=false;}};
  const fmt=(t)=>t.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
  for(const ln of s.split('\n')){
   const tr=ln.trim();if(!tr){cl();continue;}
   if(/^\x00CB\d+\x00$/.test(tr)){cl();out.push(tr);continue;}
   if(/^---+$/.test(tr)){cl();out.push('<hr>');continue;}
   const hm=tr.match(/^(#{1,3})\s+(.+)$/);if(hm){cl();out.push('<h'+hm[1].length+'>'+fmt(hm[2])+'</h'+hm[1].length+'>');continue;}
   const um=tr.match(/^(?:[-•*])\s+(.+)$/);if(um){if(ol){out.push('</ol>');ol=false;}if(!ul){out.push('<ul>');ul=true;}out.push('<li>'+fmt(um[1])+'</li>');continue;}
   const om=tr.match(/^(\d+)\.\s+(.+)$/);if(om){if(ul){out.push('</ul>');ul=false;}if(!ol){out.push('<ol>');ol=true;}out.push('<li>'+fmt(om[2])+'</li>');continue;}
   cl();out.push('<p>'+fmt(tr)+'</p>');
  }
  cl();return out.join('').replace(/\x00CB(\d+)\x00/g,(_,i)=>cbs[Number(i)]||'');
 }
 function _aaCopy(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(()=>{if(typeof toast==='function')toast('Đã sao chép!')}).catch(()=>_aaFbCopy(txt));}
  else _aaFbCopy(txt);
 }
 function _aaFbCopy(txt){const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();try{document.execCommand('copy');if(typeof toast==='function')toast('Đã sao chép!')}catch(e){}ta.remove();}

 // Downscale uploaded image for fast Gemini Vision calls & lean IndexedDB storage
 async function _aaShrinkImg(file){
  const url=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});
  const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url;});
  const maxDim=1024;
  const sc=Math.min(1,maxDim/Math.max(img.width,img.height));
  const w=Math.max(1,Math.round(img.width*sc)),h=Math.max(1,Math.round(img.height*sc));
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  cv.getContext('2d').drawImage(img,0,0,w,h);
  return cv.toDataURL('image/jpeg',0.84);
 }

 // Multi-thread storage per mode (migrates legacy single-thread chats automatically!)
 function _aaBucket(cid,mode){return mode==='free'?'free_global':(mode==='bot'?'bot_'+cid:'ooc_'+cid);}
 function _aaLegacyKey(cid,mode){return mode==='free'?'assistantFree_global':(mode==='bot'?'assistantBot_':'assistant_')+cid;}
 function _aaLoadThreads(cid,mode){
  const bk='aaThreads_'+_aaBucket(cid,mode);
  let threads=Array.isArray(opt[bk])?opt[bk]:null;
  if(!threads){
   threads=[];
   const legacy=opt[_aaLegacyKey(cid,mode)];
   if(Array.isArray(legacy)&&legacy.length){
    const firstUser=legacy.find(x=>x&&x.role==='user'&&x.text);
    threads.push({id:'th_'+Date.now(),title:(firstUser?String(firstUser.text).slice(0,38):'Cuộc trò chuyện cũ'),ts:Date.now(),msgs:legacy});
    opt[bk]=threads;if(typeof save==='function')save('opt',opt);
   }
  }
  return threads;
 }
 function _aaSaveThreads(cid,mode,threads){
  opt['aaThreads_'+_aaBucket(cid,mode)]=threads.slice(0,40);
  if(typeof save==='function')save('opt',opt);
 }
 function _aaGetActiveId(cid,mode,threads){
  const ak='aaActive_'+_aaBucket(cid,mode);
  const curId=opt[ak];
  if(curId&&threads.some(t=>t.id===curId))return curId;
  return threads[0]?threads[0].id:'';
 }
 function _aaSetActiveId(cid,mode,tid){
  opt['aaActive_'+_aaBucket(cid,mode)]=tid;
  if(typeof save==='function')save('opt',opt);
 }

 function _aaExtractActions(text){
  const actions=[];const re=/```choco-action\s*([\s\S]*?)```/gi;let m;
  while((m=re.exec(String(text||'')))!==null){try{const obj=JSON.parse(m[1].trim());if(obj&&obj.action)actions.push(obj);}catch(e){}}
  return {clean:String(text||'').replace(re,'').trim(),actions};
 }
 function _aaLooksLikeBotPrompt(txt){
  const s=String(txt||'');
  return s.length>=600&&/1\.\s*VAI TRÒ AI/i.test(s)&&/QUY TẮC NHẬP VAI|THIẾT LẬP CỐ ĐỊNH|THẾ GIỚI/i.test(s);
 }
 function _aaSaveFullPromptAsBot(fullText){
  const clean=String(fullText||'').trim();
  const lines=clean.split('\n').map(x=>x.trim()).filter(Boolean);
  let title=(lines[0]||'Bot mới').replace(/^[#*\-\s]+/,'').replace(/\s*—\s*BẢN NÉN.*$/i,'').trim().slice(0,60);
  if(/^(1\.|vai trò|chào|dưới đây|tôi đã)/i.test(title))title='Bot nhập vai mới';
  const grab=(re)=>{const m=clean.match(re);return m?m[1].trim():'';};
  const worldSec=grab(/2\.\s*THẾ GIỚI[^\n]*\n([\s\S]*?)(?=\n\s*3\.|$)/i);
  const userSec=grab(/3\.\s*NHÂN VẬT NGƯỜI DÙNG[^\n]*\n([\s\S]*?)(?=\n\s*4\.|$)/i);
  const castSec=grab(/5\.\s*[^\n]*NHÂN VẬT CHÍNH[^\n]*\n([\s\S]*?)(?=\n\s*6\.|$)/i);
  const genreSec=grab(/8\.\s*THỂ LOẠI[^\n]*\n([\s\S]*?)(?=\n\s*9\.|$)/i);
  const talkSec=grab(/10\.\s*HỘI THOẠI[^\n]*\n([\s\S]*?)(?=\n\s*11\.|$)/i);
  const hues=['#6366f1','#ec4899','#0ea5e9','#10b981','#f59e0b','#8b5cf6','#e11d48'];
  const bot={id:'bot_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),mine:true,hue:hues[Math.floor(Math.random()*hues.length)],name:title,tags:(genreSec.split('\n')[0]||'Nhập vai, Thế giới mở').slice(0,80),intro:(worldSec.split('\n')[0]||'Kịch bản nhập vai chi tiết 13 mục do Trợ lý AI tạo.').slice(0,220),bio:'AI dẫn truyện chuyên nghiệp tuân thủ nghiêm ngặt toàn bộ tài liệu nền 13 mục.',speech:(talkSec||'Tự nhiên, phân biệt rõ giọng điệu từng nhân vật.').slice(0,280),context:worldSec.slice(0,1200)||clean.slice(0,800),hi:'(Hệ thống đã sẵn sàng theo toàn bộ thiết lập 13 mục. Hãy gửi tin nhắn mở đầu cảnh hoặc hành động đầu tiên của bạn.)',brief:clean,cast:castSec.slice(0,2800),persona:userSec.slice(0,1000)};
  if(typeof CHARS!=='undefined'&&Array.isArray(CHARS)){CHARS.push(bot);if(typeof save==='function')save('chars',CHARS.filter(y=>y.mine));}
  else{const list=load('chars',[]);list.push(bot);save('chars',list);}
  return title;
 }
 function _aaApplyAction(cid,act){
  const t=String(act.action||'').trim();
  if(t==='set_request'){opt['oneTurn_'+cid]=String(act.text||act.note||'').trim();if(typeof save==='function')save('opt',opt);if(typeof window.syncReqBadge==='function')window.syncReqBadge();return 'Đã đẩy vào 🎬 Yêu cầu lượt tới!';}
  if(t==='add_lore'){
   const list=Array.isArray(opt['lorebook_'+cid])?opt['lorebook_'+cid]:[];
   list.unshift({id:'lb_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),title:String(act.title||'').trim(),category:['char','loc','item','lore'].includes(act.category)?act.category:'lore',content:String(act.content||'').trim(),keys:Array.isArray(act.keys)?act.keys:[],always:!!act.always,locked:false,priority:2,enabled:true});
   opt['lorebook_'+cid]=list;if(typeof save==='function')save('opt',opt);return 'Đã thêm vào 📘 Codex!';
  }
  if(t==='add_journal'){
   const list=Array.isArray(opt['journal_'+cid])?opt['journal_'+cid]:[];
   list.push({id:'jn_'+Date.now(),title:String(act.title||'Mốc truyện').trim(),summary:String(act.summary||act.content||'').trim(),time:String(act.time||''),location:String(act.location||''),pinned:!!act.pinned,msgIdx:Math.max(0,((typeof hist!=='undefined'&&hist[cid])||[]).length-1),ts:Date.now()});
   opt['journal_'+cid]=list;if(typeof save==='function')save('opt',opt);return 'Đã lưu vào 📖 Nhật ký!';
  }
  if(t==='add_rel'){
   const list=Array.isArray(opt['relWeb_'+cid])?opt['relWeb_'+cid]:[];
   const ex=list.find(r=>(r.a===act.a&&r.b===act.b)||(r.a===act.b&&r.b===act.a));
   if(ex){ex.type=String(act.type||'allies');ex.note=String(act.note||'');}else list.push({a:act.a,b:act.b,type:String(act.type||'allies'),note:String(act.note||'')});
   opt['relWeb_'+cid]=list;if(typeof save==='function')save('opt',opt);return 'Đã cập nhật 🕸 Quan hệ!';
  }
  if(t==='update_status'){
   const next={...(opt['statusBoard_'+cid]||{})};
   ['location','time','weather','outfit','condition','mood','task','upcoming'].forEach(k=>{if(act[k])next[k]=String(act[k]);});
   if(Number.isFinite(Number(act.energy)))next.energy=Math.max(0,Math.min(100,Math.round(Number(act.energy))));
   opt['statusBoard_'+cid]=next;if(typeof save==='function')save('opt',opt);return 'Đã cập nhật 📊 Status!';
  }
  throw Error('Hành động không hỗ trợ: '+t);
 }
 function _aaBuildContext(cid){
  if(cid==='_global')return '';
  const parts=[];
  if(typeof cur!=='undefined'&&cur)parts.push('=== TRUYỆN ===\nTên: '+(cur.name||'')+'\nTags: '+(cur.tags||'')+'\nBối cảnh: '+String(cur.context||'').slice(0,1800)+'\nCast: '+String(cur.cast||'').slice(0,1600)+'\nTài liệu nền: '+String(cur.brief||'').slice(0,5500));
  if(typeof me!=='undefined'&&me&&me.name)parts.push('=== PERSONA ===\n'+me.name+': '+String(me.desc||'').slice(0,700));
  const sb=opt['statusBoard_'+cid];if(sb)parts.push('=== STATUS ===\n'+JSON.stringify({location:sb.location,time:sb.time,outfit:sb.outfit,energy:sb.energy,mood:sb.mood,task:sb.task,items:sb.items,present:sb.present}));
  const lb=Array.isArray(opt['lorebook_'+cid])?opt['lorebook_'+cid]:[];if(lb.length)parts.push('=== CODEX ('+lb.length+') ===\n'+lb.slice(0,15).map(e=>'- ['+(e.category||'lore')+'] '+e.title+': '+String(e.content||'').slice(0,180)).join('\n'));
  const arcs=Array.isArray(opt['codexArcs_'+cid])?opt['codexArcs_'+cid]:[];const aa=arcs.find(a=>a.status==='active');if(aa)parts.push('=== ARC HIỆN TẠI ===\n'+aa.title+' — '+aa.chapter+': '+aa.summary);
  const h=((typeof hist!=='undefined'&&hist[cid])||[]).filter(m=>m.role==='user'||m.role==='assistant').slice(-12);
  if(h.length)parts.push('=== 12 TIN GẦN NHẤT ===\n'+h.map(m=>(m.role==='user'?'Người chơi: ':'AI: ')+String(m.content||'').replace(/<choices>[\s\S]*?<\/choices>/gi,'').slice(0,600)).join('\n---\n'));
  return parts.join('\n\n');
 }

 const BOT_ARCHITECT_SYS=`Bạn là Kiến trúc sư Bot Nhập Vai chuyên nghiệp. Viết PROMPT HỆ THỐNG (BẢN NÉN) ĐẦY ĐỦ 13 MỤC bằng tiếng Việt tự nhiên, chi tiết, sắc sảo (KHÔNG bọc trong JSON/code block):
TÊN TRUYỆN (IN HOA dòng đầu)
1. VAI TRÒ AI
2. THẾ GIỚI
3. NHÂN VẬT NGƯỜI DÙNG (nêu rõ không tự bịa thuộc tính)
4. CĂN CỨ / NƠI SINH SỐNG CHÍNH
5. CÁC NHÂN VẬT CHÍNH — THIẾT LẬP CỐ ĐỊNH (tuổi, quốc tịch, gia thế, ngoại hình, tính cách 2 chiều, sở thích, ràng buộc chống biến chất)
6. QUAN HỆ GIỮA TỪNG CẶP NHÂN VẬT (Liệt kê ĐỦ mọi cặp chéo A – B)
7. NPC VÀ THẾ GIỚI MỞ
8. THỂ LOẠI, NHỊP TRUYỆN
9. QUY TẮC NHẬP VAI TUYỆT ĐỐI (chống điều khiển người chơi)
10. HỘI THOẠI VÀ MIÊU TẢ
11. NHẤT QUÁN VÀ PHÁT TRIỂN
12. TUỔI CỐ ĐỊNH
13. CÁCH BẮT ĐẦU`;

 function _aaEnsureOverlay(){
  let ov=document.getElementById('chocoAiOverlay');
  if(ov)return ov;
  ov=document.createElement('div');ov.id='chocoAiOverlay';ov.hidden=true;
  ov.innerHTML=`
   <div class="cg-hdr">
    <button type="button" class="cg-icon-btn" id="cgHistBtn" title="Lịch sử cuộc trò chuyện">☰</button>
    <div class="cg-brand"><span class="cg-spark">✦</span><span>Trợ lý AI</span></div>
    <div class="cg-mode-tabs">
     <button type="button" class="cg-tab" data-mode="free">Đa năng</button>
     <button type="button" class="cg-tab" data-mode="ooc">OOC</button>
     <button type="button" class="cg-tab" data-mode="bot">Tạo Bot</button>
    </div>
    <button type="button" class="cg-icon-btn" id="cg3dBtn" title="Mở chế độ Trợ lý 3D">🧊</button>
    <button type="button" class="cg-icon-btn" id="cgNewBtn" title="Chat mới">＋</button>
    <button type="button" class="cg-icon-btn" id="cgCloseBtn" title="Đóng">✕</button>
   </div>
   <div class="cg-drawer-backdrop" id="cgBackdrop" hidden></div>
   <div class="cg-drawer" id="cgDrawer" hidden>
    <button type="button" class="cg-new-chat" id="cgDrawerNew">＋ Cuộc trò chuyện mới</button>
    <div class="cg-thread-list" id="cgThreadList"></div>
   </div>
   <div class="cg-scroll" id="cgScroll"><div class="cg-inner" id="cgInner"></div></div>
   <div class="cg-composer-wrap">
    <div class="cg-attach-bar" id="cgAttachBar" hidden></div>
    <div class="cg-composer">
     <button type="button" class="cg-icon-btn" id="cgAttachBtn" title="Đính kèm ảnh" style="font-size:18px">＋</button>
     <button type="button" class="cg-icon-btn" id="cgImgBtn" title="Vẽ ảnh từ mô tả" style="font-size:15px">🎨</button>
     <button type="button" class="cg-icon-btn" id="cgWebBtn" title="Bật/tắt Tìm web (Google Search)" style="font-size:15px">🌐</button>
     <input type="file" id="cgFileIn" accept="image/*" hidden>
     <textarea id="cgInput" rows="1" placeholder="Hỏi trợ lý hoặc mô tả bot..."></textarea>
     <button type="button" class="cg-send-btn" id="cgSendBtn" title="Gửi">↑</button>
    </div>
    <div class="cg-note" id="cgNote">Lưu nhiều luồng chat · Hỗ trợ gửi ảnh & tạo prompt dài 8192 token</div>
   </div>`;
  document.body.append(ov);
  return ov;
 }

 window.openAiAssistant=function(initMode){
  const hasCur=(typeof cur!=='undefined'&&cur&&cur.id);
  const cid=hasCur?cur.id:'_global';
  const ov=_aaEnsureOverlay();ov.hidden=false;
  const scrollEl=document.getElementById('cgScroll');
  const innerEl=document.getElementById('cgInner');
  const ta=document.getElementById('cgInput');
  const sendBtn=document.getElementById('cgSendBtn');
  const newBtn=document.getElementById('cgNewBtn');
  const closeBtn=document.getElementById('cgCloseBtn');
  const _b3d=document.getElementById('cg3dBtn');if(_b3d)_b3d.onclick=()=>{ov.hidden=true;if(typeof window.openVrm3dRoom==='function')window.openVrm3dRoom();};
  const histBtn=document.getElementById('cgHistBtn');
  const drawer=document.getElementById('cgDrawer');
  const backdrop=document.getElementById('cgBackdrop');
  const drawerNew=document.getElementById('cgDrawerNew');
  const threadListEl=document.getElementById('cgThreadList');
  const noteEl=document.getElementById('cgNote');
  const attachBtn=document.getElementById('cgAttachBtn');
  const fileIn=document.getElementById('cgFileIn');
  const attachBar=document.getElementById('cgAttachBar');
  const imgBtn=document.getElementById('cgImgBtn');
  const webBtn=document.getElementById('cgWebBtn');
  let webSearchOn=!!(typeof opt!=='undefined'&&opt.aaWebSearch);
  const paintWebBtn=()=>{
   if(!webBtn)return;
   webBtn.hidden=(mode!=='free');
   webBtn.classList.toggle('cg-web-on',webSearchOn&&mode==='free');
  };
  if(webBtn)webBtn.onclick=()=>{
   webSearchOn=!webSearchOn;
   if(typeof opt!=='undefined'){opt.aaWebSearch=webSearchOn;if(typeof save==='function')save('opt',opt);}
   paintWebBtn();
   if(typeof toast==='function')toast(webSearchOn?'🌐 Đã BẬT Tìm web (Google Search)':'🌐 Đã TẮT Tìm web');
  };
  let mode=(initMode==='bot'||initMode==='ooc'||initMode==='free')?initMode:(hasCur?(opt['aaLastMode']||'ooc'):'free');
  if(!hasCur&&mode==='ooc')mode='free';
  paintWebBtn();
  let streaming=false;
  let pendingImgData='';
  let pendingRefImgs=[]; // up to 3: [{data, role:'style'|'character'|'edit'}]
  let pendingRefMode='style_only'; // 'style_only' | 'edit_character' | 'full_ref'
  let pendingRatio='auto'; // 'auto' | '3:4' | '16:9' | '1:1'

  const _aaRoleToMode=r=>r==='character'?'edit_character':r==='edit'?'full_ref':'style_only';
  const _aaModeToRole=m=>m==='edit_character'?'character':m==='full_ref'?'edit':'style';
  const _aaRoleLabel=r=>r==='character'?'👤 NV':r==='edit'?'🖼 Sửa':'🎨 Nét';
  const _aaCycleRole=r=>r==='style'?'character':r==='character'?'edit':'style';

  const _aaPushRef=(data,role)=>{
   if(!data)return;
   const r=role||_aaModeToRole(pendingRefMode);
   if(pendingRefImgs.length>=3){pendingRefImgs.shift();}
   pendingRefImgs.push({data,role:r});
   pendingImgData=pendingRefImgs[0]?.data||'';
   paintAttach();
  };
  const _aaClearRefs=()=>{pendingRefImgs=[];pendingImgData='';paintAttach();};

  const paintAttach=()=>{
   if(pendingImgData&&!pendingRefImgs.length){
    pendingRefImgs=[{data:pendingImgData,role:_aaModeToRole(pendingRefMode)}];
   }
   if(!pendingRefImgs.length){attachBar.hidden=true;attachBar.replaceChildren();return;}
   pendingImgData=pendingRefImgs[0].data;
   attachBar.hidden=false;
   const slots=el('div',{style:'display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap'});
   pendingRefImgs.forEach((it,idx)=>{
    const rm=el('button',{type:'button',textContent:'×',onclick:()=>{
     pendingRefImgs.splice(idx,1);
     pendingImgData=pendingRefImgs[0]?.data||'';
     paintAttach();
    }});
    const chip=el('div',{className:'cg-attach-chip'},el('img',{src:it.data}),rm);
    const rb=el('button',{type:'button',className:'cg-slot-role '+it.role,title:'Chạm để đổi vai trò ảnh mẫu',textContent:_aaRoleLabel(it.role),onclick:()=>{
     it.role=_aaCycleRole(it.role);
     if(pendingRefImgs.length===1)pendingRefMode=_aaRoleToMode(it.role);
     paintAttach();
    }});
    slots.append(el('div',{className:'cg-ref-slot'},chip,rb));
   });
   if(pendingRefImgs.length<3){
    slots.append(el('button',{type:'button',className:'cg-add-ref',title:'Thêm ảnh mẫu (tối đa 3)',textContent:'+',onclick:()=>fileIn.click()}));
   }
   const ctrls=el('div',{className:'cg-ref-ctrls'});
   if(pendingRefImgs.length===1){
    [['style_only','🎨 Chỉ lấy nét'],['edit_character','👤 Giữ NV'],['full_ref','🖼 Sửa ảnh']].forEach(([id,lbl])=>{
     ctrls.append(el('button',{type:'button',className:'cg-mode-chip'+(pendingRefMode===id?' active':''),textContent:lbl,onclick:()=>{
      pendingRefMode=id;pendingRefImgs[0].role=_aaModeToRole(id);paintAttach();
     }}));
    });
   }else{
    ctrls.append(el('span',{style:'font-size:11px;color:#93c5fd',textContent:'Ghép '+pendingRefImgs.length+'/3 ảnh mẫu (chạm nhãn dưới ảnh để đổi vai trò)'}));
   }
   const rSel=el('select',{className:'cg-ratio-sel',title:'Tỉ lệ khung hình khi vẽ ảnh'});
   [['auto','Tự động'],['3:4','3:4 Bìa'],['16:9','16:9 Ngang'],['1:1','1:1 Vuông']].forEach(([v,t])=>{
    const o=el('option',{value:v,textContent:t});if(pendingRatio===v)o.selected=true;rSel.append(o);
   });
   rSel.onchange=()=>{pendingRatio=rSel.value;};
   ctrls.append(rSel);
   attachBar.replaceChildren(slots,ctrls);
  };
  attachBtn.onclick=()=>fileIn.click();
  fileIn.onchange=async()=>{
   const files=Array.from(fileIn.files||[]).slice(0,3);fileIn.value='';if(!files.length)return;
   try{
    for(const f of files){const d=await _aaShrinkImg(f);_aaPushRef(d);}
   }catch(e){if(typeof toast==='function')toast('Không đọc được ảnh này.');}
  };

  const toggleDrawer=(show)=>{drawer.hidden=!show;backdrop.hidden=!show;if(show)renderThreads();};
  histBtn.onclick=()=>toggleDrawer(drawer.hidden);
  backdrop.onclick=()=>toggleDrawer(false);

  const syncTabs=()=>{
   ov.querySelectorAll('.cg-tab').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
   ta.placeholder=mode==='bot'?'Mô tả ý tưởng bot (hoặc gửi ảnh nhân vật)…':mode==='free'?'Hỏi bất cứ điều gì như Gemini…':'Hỏi về truyện (soi lỗi, tóm tắt, Codex)…';
   noteEl.textContent=mode==='bot'?'Tạo Bot Pro · Lưu song song nhiều luồng · 8192 token':mode==='free'?'Đa năng · Lưu song song nhiều luồng · Gửi ảnh & vẽ ảnh':'OOC · Đọc Codex, Arc, Status, Nhật ký, Quan hệ';
  };
  const autoGrow=()=>{ta.style.height='auto';ta.style.height=Math.min(140,ta.scrollHeight)+'px';};

  function getCurThread(){
   const threads=_aaLoadThreads(cid,mode);
   const aid=_aaGetActiveId(cid,mode,threads);
   const th=threads.find(t=>t.id===aid)||null;
   return {threads,th};
  }
  function createNewThread(){
   if(streaming)return;
   _aaSetActiveId(cid,mode,'');
   const threads=_aaLoadThreads(cid,mode);
   const nt={id:'th_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),title:'Cuộc trò chuyện mới',ts:Date.now(),msgs:[]};
   threads.unshift(nt);
   _aaSaveThreads(cid,mode,threads);
   _aaSetActiveId(cid,mode,nt.id);
   toggleDrawer(false);renderLog();ta.focus();
  }
  newBtn.onclick=createNewThread;
  drawerNew.onclick=createNewThread;

  function renderThreads(){
   const {threads,th}=getCurThread();
   threadListEl.replaceChildren();
   if(!threads.length){threadListEl.append(el('div',{style:'font-size:12px;color:#6b7280;padding:12px;text-align:center',textContent:'Chưa có lịch sử chat nào.'}));return;}
   threads.forEach(item=>{
    const active=th&&th.id===item.id;
    const del=el('button',{type:'button',className:'cg-thread-del',textContent:'🗑',title:'Xóa',onclick:(e)=>{
     e.stopPropagation();
     const rest=_aaLoadThreads(cid,mode).filter(x=>x.id!==item.id);
     _aaSaveThreads(cid,mode,rest);
     if(active)_aaSetActiveId(cid,mode,rest[0]?rest[0].id:'');
     renderThreads();renderLog();
    }});
    const row=el('div',{className:'cg-thread'+(active?' active':''),onclick:()=>{_aaSetActiveId(cid,mode,item.id);toggleDrawer(false);renderLog();}},
     el('div',{className:'cg-thread-info'},
      el('div',{className:'cg-thread-title',textContent:item.title||'Cuộc trò chuyện'}),
      el('div',{className:'cg-thread-meta',textContent:(item.msgs||[]).length+' tin'})),
     del);
    threadListEl.append(row);
   });
  }

  function renderWelcome(){
   const w=el('div',{className:'cg-welcome'});
   w.append(el('div',{className:'cg-hello',textContent:mode==='bot'?'Xây dựng Bot chuẩn 13 mục':mode==='free'?'Xin chào! Hỏi tôi bất cứ điều gì':'Tôi có thể giúp gì cho truyện?'}),
    el('div',{className:'cg-sub',textContent:mode==='bot'?'Bấm ☰ để mở lại các bản prompt cũ, ＋ để bắt đầu chat mới hoặc gửi ảnh nhân vật để AI miêu tả ngoại hình chuẩn xác.':mode==='free'?'Hỗ trợ nhiều luồng chat (☰), đính kèm ảnh (＋) để phân tích, vẽ ảnh (🎨) và viết prompt dài tới 8192 token.':'Đọc trực tiếp Codex, Arc/Chap, Status, Nhật ký và 12 tin gần nhất mà không làm bẩn lịch sử RP.'}));
   const sugs=mode==='free'?[
    ['Phân tích ảnh / ngoại hình','Bấm ＋ đính kèm ảnh nhân vật để mô tả chi tiết cho prompt','Hãy mô tả thật chi tiết ngoại hình nhân vật trong ảnh tôi gửi (tóc, mắt, nét mặt, trang phục, phụ kiện, thần thái) để dùng trực tiếp trong prompt bot nhập vai.'],
    ['Viết prompt bot mới','Soạn đầy đủ bối cảnh & dàn nhân vật tới 8192 token','Giúp tôi lên ý tưởng và viết một prompt bot nhập vai hoàn chỉnh chuẩn 13 mục, đầy đủ quan hệ chéo từng cặp.'],
    ['Giải thích / dịch thuật','Dịch Anh–Trung–Nhật–Việt hoặc giải thích dễ hiểu','Hãy hỗ trợ dịch thuật tự nhiên hoặc giải thích ngắn gọn kèm ví dụ cho yêu cầu tiếp theo của tôi.'],
    ['Biên tập văn bản','Chuốt lại đoạn thoại hoặc miêu tả sắc gọn hơn','Hãy giúp tôi biên tập lại đoạn văn tôi gửi sau đây cho mượt mà, đúng sắc thái hơn.']
   ]:mode==='bot'?[
    ['Hào môn học viện','4 nữ chính tài phiệt, người chơi là học sinh học bổng','Tạo cho tôi 1 bot nhập vai chuẩn 13 mục bối cảnh học viện quốc tế hiện đại, 4 nữ chính 18 tuổi, quan hệ chéo chi tiết từng cặp, người chơi là học sinh học bổng 18 tuổi.'],
    ['Tu tiên hiện đại','Tông môn ẩn giữa đô thị, 3 nhân vật chính trái tính','Tạo cho tôi 1 bot nhập vai chuẩn 13 mục thể loại tu tiên hiện đại giữa thành phố lớn, 3 nhân vật chính trái tính và quan hệ chéo rõ ràng.'],
    ['Dinh thự bí ẩn','Trinh thám tâm lý quý tộc châu Âu','Tạo cho tôi 1 bot nhập vai chuẩn 13 mục bối cảnh dinh thự quý tộc châu Âu hiện đại, 4 nhân vật ai cũng có bí mật riêng.'],
    ['Nâng cấp bot đang chơi','Viết lại bot hiện tại thành bản nén 13 mục chặt chẽ','Hãy dựa vào dữ liệu truyện hiện tại để nâng cấp thành prompt bản nén chuẩn 13 mục đầy đủ, siết chặt mục 9 chống nói thay.']
   ]:[
    ['Tóm tắt tình hình','Đang ở đâu, ai có mặt, việc gì chưa xong','Tóm tắt ngắn gọn tình hình hiện tại: địa điểm, nhân vật có mặt, nhiệm vụ dở và Arc/Chap hiện tại.'],
    ['Soi lỗi & mâu thuẫn','Kiểm tra AI có bịa lore hay nói thay không','Kiểm tra các tin gần nhất xem AI có bịa sai Codex/Status, lộ bí mật hay nói thay người chơi không. Kèm choco-action set_request nếu cần sửa.'],
    ['Gợi ý 3 nước đi','3 hướng phản ứng hợp tính cách nhân vật','Gợi ý 3 cách phản ứng khác nhau hợp tính cách nhân vật của tôi trong tình huống hiện tại.'],
    ['Mở nút thắt mới','Đề xuất sự kiện bất ngờ đẩy mạch truyện','Đề xuất 1 sự kiện bất ngờ giúp đẩy Arc hiện tại tiến lên, kèm choco-action set_request.']
   ];
   const grid=el('div',{className:'cg-sug-grid'});
   sugs.forEach(([t,d,p])=>{const b=el('button',{type:'button',className:'cg-sug'},el('b',{textContent:t}),el('span',{textContent:d}));b.onclick=()=>ask(p);grid.append(b);});
   w.append(grid);return w;
  }

  function renderLog(){
   const {th}=getCurThread();
   const logs=(th&&Array.isArray(th.msgs))?th.msgs:[];
   innerEl.replaceChildren();
   if(!logs.length){innerEl.append(renderWelcome());return;}
   logs.forEach(m=>{
    if(m.role==='user'){
     const ub=el('div',{className:'cg-user-bub'});
     if(m.imgRef){
      const im=el('img',{});
      if(m.imgRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
       const c=window.chocoIdbPeek(m.imgRef);if(c)im.src=c;else window.chocoIdbGet(m.imgRef).then(d=>{if(d)im.src=d});
      }else im.src=m.imgRef;
      ub.append(im);
      const pinB=el('button',{type:'button',className:'cg-tool-btn',style:'margin-top:6px;font-size:11px',textContent:'📌 Ghim mẫu',onclick:async()=>{
       const src=(m.imgRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function')?await window.chocoIdbGet(m.imgRef):m.imgRef;
       if(!src)return;_aaPushRef(src,'style');ta.focus();if(typeof toast==='function')toast('Đã ghim ảnh mẫu ('+pendingRefImgs.length+'/3)! Chạm nhãn dưới ảnh để đổi vai trò.');
      }});
      ub.append(pinB);
     }
     if(m.text)ub.append(el('div',{textContent:m.text}));
     innerEl.append(el('div',{className:'cg-row user'},ub));
     return;
    }
    if(m.imgRef){
     const body=el('div',{className:'cg-asst-body'});
     if(m.text)body.append(el('p',{style:'margin:0 0 8px;color:#cbd5e1;font-size:13px',textContent:m.text}));
     const img=el('img',{style:'max-width:100%;max-height:60vh;border-radius:14px;border:1px solid rgba(255,255,255,.12);display:block;background:#15171c'});
     if(m.imgRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
      const c=window.chocoIdbPeek(m.imgRef);if(c)img.src=c;else window.chocoIdbGet(m.imgRef).then(d=>{if(d)img.src=d});
     }else img.src=m.imgRef;
     body.append(img,el('div',{className:'cg-toolbar'},
      el('button',{type:'button',className:'cg-tool-btn',textContent:'⬇ Tải ảnh',onclick:async()=>{
       const src=m.imgRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'?await window.chocoIdbGet(m.imgRef):m.imgRef;
       if(!src)return;const a=document.createElement('a');a.href=src;a.download='chocochat_ai_'+chocoTimestamp()+'.png';a.click();
      }}),
      el('button',{type:'button',className:'cg-tool-btn',textContent:'👤+ Lưu Hồ sơ NV',onclick:()=>_aaOpenSaveToProfile(m.imgRef)}),
      el('button',{type:'button',className:'cg-tool-btn',textContent:'📌 Ghim mẫu',onclick:async()=>{
       const src=m.imgRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'?await window.chocoIdbGet(m.imgRef):m.imgRef;
       if(!src)return;_aaPushRef(src,'edit');ta.focus();if(typeof toast==='function')toast('Đã ghim ảnh mẫu ('+pendingRefImgs.length+'/3)!');
      }}),
      el('button',{type:'button',className:'cg-tool-btn',textContent:'↻ Vẽ lại',onclick:()=>{
       if(streaming)return;const rp=m.prompt||'';if(!rp){if(typeof toast==='function')toast('Không có prompt lưu kèm.');return;}
       ta.value=rp;if(m.refData){pendingImgData=m.refData;paintAttach();}imgBtn.onclick();
      }}),
      el('button',{type:'button',className:'cg-tool-btn',textContent:'📋 Copy prompt',onclick:()=>_aaCopy(m.prompt||'')})));
     innerEl.append(el('div',{className:'cg-row'},el('div',{className:'cg-asst-wrap'},el('span',{className:'cg-spark',textContent:'✦'}),body)));
     return;
    }
    const {clean,actions}=_aaExtractActions(m.text);
    const body=el('div',{className:'cg-asst-body'});body.innerHTML=_aaMd(clean||'(Đề xuất hành động bên dưới)');
    if((mode==='bot'||mode==='free')&&_aaLooksLikeBotPrompt(clean)){
     const sb=el('button',{type:'button',className:'cg-tool-btn primary',textContent:'➕ Lưu toàn bộ thành Bot mới'});
     sb.onclick=()=>{try{const nm=_aaSaveFullPromptAsBot(clean);sb.disabled=true;sb.textContent='✓ Đã lưu Bot: '+nm;if(typeof toast==='function')toast('Đã lưu Bot mới "'+nm+'"!');}catch(e){if(typeof toast==='function')toast('Lỗi: '+(e&&e.message||e));}};
     body.append(el('div',{className:'cg-action-card bot'},el('div',{className:'cg-action-head',textContent:'✦ PROMPT BOT CHUẨN 13 MỤC ('+clean.length+' ký tự)'}),el('div',{className:'cg-action-text',textContent:'Lưu nguyên văn vào tài liệu nền (brief) — không cắt xén.'}),sb));
    }
    actions.forEach(a=>{
     const ab=el('button',{type:'button',className:'cg-tool-btn primary',textContent:'⚡ Áp dụng'});
     ab.onclick=()=>{try{const msg=_aaApplyAction(cid,a);ab.disabled=true;ab.textContent='✓ Đã áp dụng';if(typeof toast==='function')toast(msg);}catch(e){if(typeof toast==='function')toast('Lỗi: '+(e&&e.message||e));}};
     body.append(el('div',{className:'cg-action-card'},el('div',{className:'cg-action-head',textContent:'⚡ '+a.action}),el('div',{className:'cg-action-text',textContent:JSON.stringify(a,null,2)}),ab));
    });
    if(Array.isArray(m.sources)&&m.sources.length){
     body.append(el('div',{className:'cg-sources'},...m.sources.map(src=>el('a',{className:'cg-src-chip',href:src.uri,target:'_blank',rel:'noopener noreferrer',title:src.title||src.uri,textContent:'🔗 '+(src.title||src.uri)}))));
    }
    const tb=el('div',{className:'cg-toolbar'},
     el('button',{type:'button',className:'cg-tool-btn',textContent:'📋 Copy',onclick:()=>_aaCopy(clean||m.text)}),
     el('button',{type:'button',className:'cg-tool-btn',textContent:'▷▷ Viết tiếp',onclick:()=>continueMsg(m)}));
    if(mode==='ooc'&&hasCur){
     tb.append(el('button',{type:'button',className:'cg-tool-btn',textContent:'🎬 Đẩy vào Yêu cầu',onclick:()=>{opt['oneTurn_'+cid]=(clean||m.text).slice(0,900);if(typeof save==='function')save('opt',opt);if(typeof window.syncReqBadge==='function')window.syncReqBadge();if(typeof toast==='function')toast('Đã đẩy vào 🎬 Yêu cầu!');}}));
    }
    body.append(tb);
    innerEl.append(el('div',{className:'cg-row'},el('div',{className:'cg-asst-wrap'},el('span',{className:'cg-spark',textContent:'✦'}),body)));
   });
   scrollEl.scrollTop=scrollEl.scrollHeight;
  }

  function ensureActiveThread(seedTitle){
   const threads=_aaLoadThreads(cid,mode);
   const aid=_aaGetActiveId(cid,mode,threads);
   let th=threads.find(t=>t.id===aid);
   if(!th){
    th={id:'th_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),title:String(seedTitle||'Cuộc trò chuyện').slice(0,40),ts:Date.now(),msgs:[]};
    threads.unshift(th);_aaSetActiveId(cid,mode,th.id);
   }else if((!th.msgs||!th.msgs.length)&&seedTitle){
    th.title=String(seedTitle).slice(0,40);
   }
   return {threads,th};
  }

  function _aaOpenSaveToProfile(imgRef){
   if(typeof cur==='undefined'||!cur||!cur.id){
    if(typeof toast==='function')toast('Hãy mở một cuộc trò chuyện nhân vật trước.');
    return;
   }
   const pCid=cur.id;
   const allP=(typeof getProfilesMap==='function')?getProfilesMap():{};
   const pMap=(allP[pCid]&&typeof allP[pCid]==='object')?allP[pCid]:{};
   const names=[];
   const seen=new Set();
   const addN=nm=>{
    const n=String(nm||'').trim();if(!n)return;
    const k=(typeof normNpcName==='function'?normNpcName(n):n.toLowerCase());
    if(seen.has(k))return;seen.add(k);names.push({name:n,key:k});
   };
   if(cur.name)addN(cur.name);
   (typeof cur.cast==='string'?cur.cast.split('\n'):Array.isArray(cur.cast)?cur.cast:[]).forEach(l=>addN(typeof l==='string'?l.split('|')[0]:l&&l.name));
   try{const w=typeof rpWorld==='function'?rpWorld():{};(w.characters||[]).forEach(c=>addN(c&&c.name));}catch(e){}
   Object.keys(pMap).forEach(k=>addN(pMap[k]&&pMap[k].name||k));
   if(!names.length){if(typeof toast==='function')toast('Chưa có nhân vật nào trong truyện này.');return;}

   const bg=el('div',{className:'cg-prof-pick-bg'});
   const box=el('div',{className:'cg-prof-pick'});
   box.append(el('h4',{textContent:'Lưu ảnh vào Hồ sơ NV'}));
   box.append(el('p',{style:'margin:0 0 10px;font-size:12px;color:#9ca3af',textContent:'Chọn nhân vật để thêm trực tiếp vào bộ ảnh bổ sung (không cần tải về máy):'}));
   names.forEach(item=>{
    const rec=pMap[item.key]||{};
    const count=Array.isArray(rec.imgs)?rec.imgs.length:0;
    const b=el('button',{type:'button',className:'cg-prof-pick-btn',onclick:async()=>{
     try{
      let storeRef=imgRef;
      let rawData='';
      if(imgRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
       rawData=await window.chocoIdbGet(imgRef);
      }else if(imgRef.startsWith('data:')&&typeof window.chocoIdbPut==='function'){
       rawData=imgRef;
       storeRef=await window.chocoIdbPut(imgRef);
      }
      const nextAll=(typeof getProfilesMap==='function')?getProfilesMap():{};
      if(!nextAll[pCid]||typeof nextAll[pCid]!=='object')nextAll[pCid]={};
      const curRec=(nextAll[pCid][item.key]&&typeof nextAll[pCid][item.key]==='object')?nextAll[pCid][item.key]:{name:item.name};
      if(!Array.isArray(curRec.imgs))curRec.imgs=[];
      if(!curRec.imgs.includes(storeRef))curRec.imgs.push(storeRef);
      nextAll[pCid][item.key]=curRec;
      if(typeof save==='function')save('charProfiles',nextAll);
      else if(typeof window.chocoDataIdbSet==='function')window.chocoDataIdbSet('charProfiles',nextAll);else localStorage.setItem('charProfiles',JSON.stringify(nextAll));
      // Auto-detect orientation (L/P) for card filter
      if(rawData){
       const probe=new Image();
       probe.onload=()=>{
        try{
         if(typeof opt!=='undefined'){
          if(!opt.charCardOriMap||typeof opt.charCardOriMap!=='object')opt.charCardOriMap={};
          opt.charCardOriMap[storeRef]=probe.naturalWidth>probe.naturalHeight*1.08?'L':'P';
          if(typeof save==='function')save('opt',opt);
         }
        }catch(_){}
       };
       probe.src=rawData;
      }
      bg.remove();
      if(typeof toast==='function')toast('Đã lưu vào Hồ sơ NV: '+item.name+' ('+curRec.imgs.length+' ảnh)');
     }catch(err){
      if(typeof toast==='function')toast('Không lưu được ảnh vào Hồ sơ NV.');
     }
    }});
    b.append(el('span',{textContent:item.name}),el('span',{style:'font-size:11px;color:#93c5fd',textContent:count+' ảnh'}));
    box.append(b);
   });
   box.append(el('button',{type:'button',className:'cg-tool-btn',style:'margin-top:10px;width:100%;justify-content:center',textContent:'Đóng',onclick:()=>bg.remove()}));
   bg.onclick=ev=>{if(ev.target===bg)bg.remove();};
   bg.append(box);
   document.body.append(bg);
  }

    function _aaCollectThreadImgs(msgs){
   const list=[];
   (Array.isArray(msgs)?msgs:[]).forEach((m,mi)=>{
    if(m&&m.imgRef){
     list.push({idx:list.length,msgIdx:mi,role:m.role,ref:m.imgRef,desc:String(m.text||m.prompt||'').slice(0,90)});
    }
   });
   return list;
  }

  async function _aaSmartRoute(userText,msgs,hasNewAttach,explicitDraw,attachedDataUrl){
   // Fast multimodal LLM intent router + English image prompt composer
   const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.chat||0])||{};
   const fallbackEditRe=/^(?:hãy\s*)?(?:sửa|chỉnh\s*sửa|đổi|thay|biến|chuyển|tô|nhuộm|xóa|xoá|bỏ|thêm|cắt|mở\s*rộng|làm\s*(?:đậm|sáng|tối|mờ|nét|ảnh|bìa)|vẽ|tạo\s*ảnh|tạo\s*bìa|render|edit|recolor|redraw|restyle|change)\b|thành\s+tóc|đổi\s+màu|đổi\s+áo|đổi\s+nền|thay\s+nền|đậm\s+hơn|sáng\s+hơn|tối\s+hơn|mỉm\s*cười|cười\s+nhẹ|bỏ\s+chữ|xóa\s+chữ|cùng\s+nét|giống\s+nét|nét\s+giống|tương\s+tự\s+ảnh|theo\s+ảnh/i;
   const smartFallback=()=>{
    if(explicitDraw||(hasNewAttach&&fallbackEditRe.test(userText))){
     const isStyle=/tương\s*tự|cùng\s*nét|giống\s*nét|nét\s*giống|phong\s*cách|không\s*sao\s*chép|chỉ\s*lấy\s*nét/i.test(userText);
     return {action:'generate_image',ref_img_idx:hasNewAttach?-1:null,ref_mode:isStyle?'style_only':'full_ref',aspect_ratio:/ngang|16:9|landscape/i.test(userText)?'16:9':/dọc|bìa|poster|3:4/i.test(userText)?'3:4':'auto',image_prompt:userText};
    }
    return null;
   };
   if(!api.key)return smartFallback();
   const model=(api.model||'gemini-3.5-flash-lite').trim();
   const imgList=_aaCollectThreadImgs(msgs);
   const recent=msgs.slice(-8).map((m,i)=>{
    const im=imgList.find(x=>x.msgIdx===(msgs.length-Math.min(8,msgs.length)+i));
    return (m.role==='user'?'USER':'ASSISTANT')+(im?' [img#'+im.idx+']':'')+': '+String(m.text||'').slice(0,700);
   }).join('\n');
   const imgCatalog=imgList.length?imgList.map(x=>'- [img#'+x.idx+'] ('+(x.role==='user'?'ảnh người dùng gửi':'ảnh AI vẽ')+') '+x.desc).join('\n'):'(Chưa có ảnh nào trong luồng chat)';

   const sys='Bạn là bộ điều phối thông minh cho Trợ lý AI tạo/sửa ảnh & chat trong ChocoChatPro (chúng ta CÓ đầy đủ khả năng tạo ảnh mới VÀ chỉnh sửa trực tiếp ảnh có sẵn).\n'+
    'Đọc lịch sử chat, ảnh đính kèm (nếu có) và tin nhắn mới nhất của USER. Trả về DUY NHẤT 1 JSON hợp lệ:\n'+
    '{\n'+
    '  "action": "generate_image" | "chat",\n'+
    '  "ref_img_idx": số nguyên (-1 nếu dùng ảnh mới đính kèm; 0, 1... nếu trỏ tới [img#...] cũ; null nếu không dùng ảnh),\n'+
    '  "ref_mode": "style_only" | "edit_character" | "full_ref" | "none",\n'+
    '  "aspect_ratio": "3:4" | "16:9" | "1:1" | "auto",\n'+
    '  "image_prompt": "Detailed, precise English instruction for the image model (for full_ref edits, state BOTH what exact element to change AND explicitly say to preserve every other character, pose, outfit, face, background, title text, logo, art style, lighting and composition unchanged). Empty string if action is chat."\n'+
    '}\n'+
    'Quy tắc QUAN TRỌNG:\n'+
    '- '+(explicitDraw?'USER VỪA BẤM NÚT VẼ ẢNH (🎨) -> action BẮT BUỘC là "generate_image".':'MỌI yêu cầu TẠO ẢNH hoặc SỬA ẢNH trực tiếp — ví dụ: "sửa nhân vật nam thành tóc đen", "đổi màu tóc/mắt/áo", "thay nền", "bỏ kính", "thêm hiệu ứng", "xóa chữ", "tạo đi", "tạo tương tự ảnh tôi gửi", "cho ảnh có nét giống vậy", "cùng nét", "vẽ lại cười lên", "làm ảnh bìa giống ảnh đầu" -> BẮT BUỘC chọn action "generate_image"! CHỈ chọn "chat" khi USER hỏi thông tin, giải thích, dịch, viết prompt chữ, phân tích ảnh mà KHÔNG yêu cầu vẽ/sửa ảnh.')+'\n'+
    '- Trạng thái ảnh đính kèm mới: '+(hasNewAttach?'CÓ ảnh mới đính kèm (khi vẽ/sửa hãy đặt ref_img_idx: -1).':'Không có ảnh mới đính kèm. Nếu USER gửi yêu cầu chỉnh sửa tiếp nối ngắn gọn ("đậm màu hơn", "bỏ chữ góc trái", "đổi nền tối hơn", "cho cười nhẹ", "làm lại nét hơn") mà luồng đã có ảnh [img#...], HÃY TỰ chọn ref_img_idx là ảnh GẦN NHẤT ('+(imgList.length?imgList.length-1:'null')+') với ref_mode "full_ref" mà không cần USER nhắc lại.')+'\n'+
    '- Nếu USER muốn SỬA một chi tiết trên chính bức ảnh (đổi màu tóc, trang phục, xóa/thêm vật, sửa nền, sửa lỗi chữ): ref_mode BẮT BUỘC là "full_ref".\n'+
    '- Nếu USER muốn giữ nhận diện nhân vật nhưng vẽ tư thế/biểu cảm/bối cảnh mới: ref_mode là "edit_character".\n'+
    '- Nếu USER nói "tương tự ảnh", "cùng nét", "nét giống vậy", "giống phong cách", "không sao chép nhân vật", "chỉ lấy nét": ref_mode BẮT BUỘC là "style_only".\n'+
    '- Giữ aspect_ratio là "3:4" cho bìa/chân dung dọc, "16:9" cho cảnh ngang, "auto" nếu muốn giữ đúng tỷ lệ ảnh gốc khi sửa.';

   try{
    const parts=[];
    if(attachedDataUrl&&typeof parseDataUrl==='function'){
     const pObj=parseDataUrl(attachedDataUrl);
     if(pObj&&pObj.data)parts.push({inlineData:{mimeType:pObj.mimeType,data:pObj.data}});
    }
    parts.push({text:sys+'\n\nDANH SÁCH ẢNH TRONG LUỒNG:\n'+imgCatalog+'\n\nLỊCH SỬ GẦN ĐÂY:\n'+recent+'\n\nTIN MỚI NHẤT CỦA USER:\n'+userText});
    const ep='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
    const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':api.key},body:JSON.stringify({contents:[{parts}],generationConfig:{maxOutputTokens:700,temperature:0.1,responseMimeType:'application/json'}})});
    if(!r.ok)return smartFallback();
    const j=await r.json();
    const txt=(j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    const a=txt.indexOf('{'),b=txt.lastIndexOf('}');
    if(a===-1||b<=a)return smartFallback();
    const parsed=JSON.parse(txt.slice(a,b+1));
    if(parsed&&parsed.action==='chat'&&(hasNewAttach||imgList.length>0)&&fallbackEditRe.test(userText)){
     if(!hasNewAttach&&imgList.length>0){
      const isStyle=/tương\s*tự|cùng\s*nét|giống\s*nét|nét\s*giống|phong\s*cách|không\s*sao\s*chép|chỉ\s*lấy\s*nét/i.test(userText);
      return {action:'generate_image',ref_img_idx:imgList.length-1,ref_mode:isStyle?'style_only':'full_ref',aspect_ratio:'auto',image_prompt:userText};
     }
     return smartFallback()||parsed;
    }
    return parsed;
   }catch(e){return smartFallback();}
  }

  async function runImageGeneration(userText,explicitDraw,attachedSnapOverride,routeHint){
   const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.img||0])||{};
   if(!api.key){if(typeof toast==='function')toast('Chưa cấu hình API key Gemini.');return;}
   const imgModel=(api.imgModel||'gemini-3.1-flash-image-preview').trim();
   const refSnapList=pendingRefImgs.length?pendingRefImgs.map(x=>({...x})):(attachedSnapOverride?[{data:attachedSnapOverride,role:_aaModeToRole(pendingRefMode)}]:(pendingImgData?[{data:pendingImgData,role:_aaModeToRole(pendingRefMode)}]:[]));
   const attachedSnap=(attachedSnapOverride!==undefined)?attachedSnapOverride:(refSnapList[0]?.data||'');
   ta.value='';autoGrow();
   if(attachedSnapOverride===undefined){_aaClearRefs();}

   const {threads,th}=ensureActiveThread('🎨 '+(userText||'Vẽ ảnh'));
   const priorImgs=_aaCollectThreadImgs(th.msgs);
   let userImgRef='';
   if(attachedSnap){
    userImgRef=typeof window.chocoIdbPut==='function'?await window.chocoIdbPut(attachedSnap):attachedSnap;
   }

   // Push user bubble immediately so UX feels snappy
   th.msgs.push({role:'user',text:'🎨 '+(userText||'Tạo ảnh từ ảnh tham chiếu.'),imgRef:userImgRef||undefined});
   th.ts=Date.now();
   _aaSaveThreads(cid,mode,threads);renderLog();

   streaming=true;sendBtn.disabled=true;imgBtn.disabled=true;
   const liveBody=el('div',{className:'cg-asst-body',textContent:'Đang phân tích ngữ cảnh & vẽ ảnh…'});
   innerEl.append(el('div',{className:'cg-row'},el('div',{className:'cg-asst-wrap'},el('span',{className:'cg-spark',textContent:'✦'}),liveBody)));
   scrollEl.scrollTop=scrollEl.scrollHeight;

   try{
    const route=routeHint||await _aaSmartRoute(userText,th.msgs.slice(0,-1),!!attachedSnap,explicitDraw,attachedSnap);
    let refData='';
    let refMode='none';
    if(attachedSnap){
     refData=attachedSnap;
     refMode=(route&&route.ref_mode&&route.ref_mode!=='none')?route.ref_mode:pendingRefMode;
    }else if(route&&typeof route.ref_img_idx==='number'&&route.ref_img_idx>=0&&priorImgs[route.ref_img_idx]){
     const targetRef=priorImgs[route.ref_img_idx].ref;
     refData=targetRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'?await window.chocoIdbGet(targetRef):targetRef;
     refMode=(route.ref_mode&&route.ref_mode!=='none')?route.ref_mode:'style_only';
    }

    const finalPrompt=(route&&String(route.image_prompt||'').trim())||userText||'Create a clean, detailed anime-style illustration.';
    let ratio=(pendingRatio&&pendingRatio!=='auto')?pendingRatio:((route&&['3:4','16:9','1:1'].includes(route.aspect_ratio))?route.aspect_ratio:'1:1');
    if(pendingRatio==='auto'&&/ngang|phong cảnh|toàn cảnh|16:9|wide|landscape/i.test(userText))ratio='16:9';
    else if(pendingRatio==='auto'&&/dọc|bìa|chân dung|poster|3:4|portrait|vertical/i.test(userText))ratio='3:4';

    const modeLabel=refMode==='style_only'?'Chỉ lấy nét vẽ':refMode==='edit_character'?'Giữ nhân vật':refMode==='full_ref'?'Sửa trực tiếp':'Tạo mới';
    liveBody.textContent='Đang vẽ ảnh ('+ratio+' · '+modeLabel+') bằng '+imgModel+'…';

    const parts=[];
    if(refSnapList.length>1){
     const labels=[];
     refSnapList.forEach((it,idx)=>{
      const pObj=typeof parseDataUrl==='function'?parseDataUrl(it.data):null;
      if(pObj&&pObj.data)parts.push({inlineData:{mimeType:pObj.mimeType,data:pObj.data}});
      const desc=it.role==='style'?'ART STYLE, rendering, lighting, lineart, and color palette ONLY (do NOT copy its original characters/logos/text)':it.role==='character'?'CHARACTER IDENTITY (keep face, hair, eyes, and outfit faithful)':'BASE IMAGE TO EDIT DIRECTLY';
      labels.push('Reference Image '+(idx+1)+' = '+desc);
     });
     liveBody.textContent='Đang ghép '+refSnapList.length+' ảnh mẫu ('+ratio+') bằng '+imgModel+'…';
     parts.push({text:'Generate a single polished high-resolution illustration directly (no text reply) combining these '+refSnapList.length+' reference images: '+labels.join('; ')+'. User request: '+finalPrompt+'. Keep the visual quality cohesive, no watermarks.'});
    }else if(refData){
     const pObj=typeof parseDataUrl==='function'?parseDataUrl(refData):null;
     if(pObj&&pObj.data)parts.push({inlineData:{mimeType:pObj.mimeType,data:pObj.data}});
     if(refMode==='style_only'){
      parts.push({text:'Generate a brand-new high-resolution illustration image directly (no text reply). MATCH the exact artistic style of the attached reference image closely: same semi-realistic luminous anime / manhwa painterly rendering, delicate crisp lineart, glossy hair highlights, expressive detailed eyes with fine eyelashes, soft glowing atmospheric lighting, rich harmonious color palette, and overall polished aesthetic. Do NOT copy the original characters, faces, outfits, logos, or title text — invent completely fresh subjects matching this request: '+finalPrompt+'. Clean polished artwork, no watermarks.'});
     }else if(refMode==='edit_character'){
      parts.push({text:'Generate a new high-resolution illustration image directly (no text reply). Keep the EXACT character identity, facial features, hair, eyes, and exact painterly anime/manhwa art style from the attached reference image. Apply only the requested pose, expression, outfit, or scene changes cleanly: '+finalPrompt+'. Clean polished artwork, no watermarks.'});
     }else{
      parts.push({text:'Directly edit the attached reference image and output the edited image (no text reply). Apply ONLY this exact requested change: '+finalPrompt+'. CRITICAL: Keep the exact same art style, brushwork, lineart, lighting, color grading, framing, aspect ratio, background, all other characters, faces, expressions, poses, outfits, logos, and title typography completely faithful and unchanged except for the requested edit. Clean polished artwork, no watermarks.'});
     }
    }else{
     parts.push({text:'Generate an illustration image directly (no text reply). '+finalPrompt+'. Clean high-quality artwork, no watermarks.'});
    }

    const ep='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(imgModel)+':generateContent';
    const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':api.key},body:JSON.stringify({contents:[{parts}],generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:ratio}}})});
    if(!r.ok)throw Error('Lỗi '+r.status+': '+(await r.text()).slice(0,180));
    const j=await r.json();
    const part=(j.candidates?.[0]?.content?.parts||[]).find(x=>x.inlineData&&x.inlineData.data);
    if(!part)throw Error('Model không trả về ảnh.');
    const raw='data:'+(part.inlineData.mimeType||'image/png')+';base64,'+part.inlineData.data;
    const ref=typeof window.chocoIdbPut==='function'?await window.chocoIdbPut(raw):raw;
    const fresh=getCurThread();
    if(fresh.th){
     fresh.th.msgs.push({role:'assistant',text:'Đã vẽ xong ('+ratio+' · '+modeLabel+'):',imgRef:ref,prompt:finalPrompt,refData:refData||undefined});
     _aaSaveThreads(cid,mode,fresh.threads);
    }
   }catch(e){
    const fresh=getCurThread();
    if(fresh.th){fresh.th.msgs.push({role:'assistant',text:'⚠️ Không vẽ được ảnh: '+(e&&e.message||e)});_aaSaveThreads(cid,mode,fresh.threads);}
   }finally{streaming=false;sendBtn.disabled=false;imgBtn.disabled=false;renderLog();}
  }

  async function ask(text){
   if(streaming)return;
   const q=String(text||ta.value||'').trim();
   const imgSnap=pendingImgData;
   if(!q&&!imgSnap)return;
   if(typeof hasAI!=='function'||!hasAI()){if(typeof toast==='function')toast('Chưa cấu hình API Gemini trong Cài đặt.');return;}

   // Run Smart AI Router in Đa năng mode (or when message likely asks to draw/edit an image)
   if(mode==='free'&&q){
    const curTh=getCurThread().th;
    const curMsgs=(curTh&&Array.isArray(curTh.msgs))?curTh.msgs:[];
    const route=await _aaSmartRoute(q,curMsgs,!!imgSnap,false,imgSnap);
    if(route&&route.action==='generate_image'){
     ta.value='';autoGrow();
     await runImageGeneration(q,false,imgSnap,route);
     return;
    }
   }

   ta.value='';autoGrow();_aaClearRefs();

   let imgRef='';
   if(imgSnap){imgRef=typeof window.chocoIdbPut==='function'?await window.chocoIdbPut(imgSnap):imgSnap;}
   const {threads,th}=ensureActiveThread(q||'Phân tích ảnh');
   th.msgs.push({role:'user',text:q||'Hãy phân tích chi tiết hình ảnh này.',imgRef:imgRef||undefined});
   th.ts=Date.now();
   _aaSaveThreads(cid,mode,threads);renderLog();

   const liveBody=el('div',{className:'cg-asst-body'});liveBody.innerHTML='<span class="cg-cursor"></span>';
   innerEl.append(el('div',{className:'cg-row'},el('div',{className:'cg-asst-wrap'},el('span',{className:'cg-spark',textContent:'✦'}),liveBody)));
   scrollEl.scrollTop=scrollEl.scrollHeight;

   streaming=true;sendBtn.disabled=true;
   const _aaNow=new Date();
   const _aaTz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Ho_Chi_Minh';}catch(_){return 'Asia/Ho_Chi_Minh';}})();
   const _aaDateStr=(()=>{try{return new Intl.DateTimeFormat('vi-VN',{timeZone:_aaTz,weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'}).format(_aaNow);}catch(_){return _aaNow.toDateString();}})();
   const _aaTimeStr=(()=>{try{return new Intl.DateTimeFormat('vi-VN',{timeZone:_aaTz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(_aaNow);}catch(_){return _aaNow.toTimeString().slice(0,8);}})();
   const _aaLiveBlock='THỜI GIAN THỰC TẾ HIỆN TẠI (từ đồng hồ thiết bị người dùng): '+_aaDateStr+', '+_aaTimeStr+' (múi giờ '+_aaTz+'). Hãy dùng CHÍNH XÁC ngày giờ này khi được hỏi về thời gian, ngày tháng, thứ trong tuần hoặc khi lên lịch/tính toán mốc thời gian — tuyệt đối không tự đoán ngày giờ cũ.';
   const _aaAppGuide='BẠN ĐANG Ở TRONG ỨNG DỤNG CHOCOCHATPRO (chạy trực tiếp bằng Gemini API trên trình duyệt / Gemini Canvas).\n'
    +'Các tính năng hiện có của ChocoChatPro (chỉ nhắc đến các tính năng này, không bịa tính năng không tồn tại):\n'
    +'- Nhập vai (RP) với nhân vật/bot, hỗ trợ đa Persona, rẽ nhánh tin nhắn (🌿), vuốt/tạo lại phản hồi, cố định độ dài, rà chính tả, giao diện tối dịu mắt & nút cuộn nhanh xuống đáy.\n'
    +'- Nút ＋ (menu nhanh): chứa Hồ sơ NV (▣), Codex & Arc (📘, 6 tab thế giới/cốt truyện/bí mật), Status (📊), Nhật ký (📖), Quan hệ (🕸), Mốc lưu (🌿), Điện thoại mô phỏng (📱), Yêu cầu kịch bản (🎬), Trợ lý AI (🤖), Menu đầy đủ.\n'
    +'- Hồ sơ NV/NPC: cho phép tải nhiều ảnh bổ sung (lưu trong IndexedDB), tạo ảnh biểu cảm/tư thế/bối cảnh/mở rộng ngang 16:9 bằng AI từ ảnh gốc, và tự động chèn thẻ ảnh ngang 16:9 có sẵn ngay giữa lời thoại (miễn phí, không tốn token tạo ảnh).\n'
    +'- Nút ⚡ Lệnh: 14 lệnh RP nhanh dùng chung cho mọi thể loại (/LuckyRoll, /Event, /Quest, /Inventory, /POVSwitch, /Meanwhile, /Forum, /Audience, /Daydream, /Narrator, /Relations, /Admirer, /Advance, /Ending), công tắc 🔒 Giữ mạch truyện (Continuity Rules), và tùy chỉnh tần suất/số lượng/ẩn khung chữ/chỉ hiện ảnh ngang cho thẻ ảnh hồ sơ.\n'
    +'- Sao lưu & khôi phục dữ liệu: dùng nút ⬇ Tải file JSON (Chrome) và nhớ bật tùy chọn kèm ảnh bổ sung & ảnh AI trong Hồ sơ NV (mediaVault) để giữ nguyên toàn bộ ảnh khi cập nhật bản mới.\n'
    +'- Trợ lý AI (chính là bạn) có 3 chế độ: Đa năng (hỏi đáp tổng hợp, đọc/phân tích ảnh, CÓ khả năng TẠO ảnh mới VÀ CHỈNH SỬA TRỰC TIẾP ảnh người dùng gửi/ghim qua nút 📌 Dùng làm mẫu, 3 chế độ Chỉ lấy nét / Giữ NV / Sửa ảnh, chọn tỷ lệ 3:4 / 16:9 / 1:1, nút ↻ Vẽ lại — tuyệt đối không nói rằng không có tính năng chỉnh sửa ảnh), OOC (đọc Codex/Arc/Status/Nhật ký/Quan hệ của truyện đang mở và gợi ý thao tác nhanh), và Tạo Bot (soạn kịch bản nhập vai 13 mục).';
   const sysPrompt=mode==='free'
    ?('Bạn là trợ lý AI đa năng phong cách Gemini được tích hợp sẵn trong ChocoChatPro, có kiến thức tổng hợp sâu rộng và giao tiếp tự nhiên bằng tiếng Việt. Trả lời trực tiếp, rõ ràng, mạch lạc, dùng Markdown đẹp.\n\n'+_aaLiveBlock+'\n\n'+_aaAppGuide+'\n\nNếu người dùng gửi ảnh, hãy quan sát thật kỹ từng chi tiết trong ảnh để phân tích chính xác. Nếu được hỏi về tin tức/thời tiết/giá cả thời gian thực ngoài ngày giờ hiện tại, hãy nói rõ là bạn không truy cập internet trực tiếp.')
    :mode==='bot'
     ?(BOT_ARCHITECT_SYS+'\n\n'+_aaLiveBlock+'\n\nDỮ LIỆU TRUYỆN HIỆN TẠI (chỉ tham khảo nếu người dùng yêu cầu nâng cấp):\n'+_aaBuildContext(cid).slice(0,8000))
     :('Bạn là Trợ lý AI ngoài truyện (Copilot/OOC) trong ChocoChatPro. Đọc kỹ Codex, Arc/Chap, Status và tin nhắn gần nhất để trả lời sắc bén. Có thể kèm block ```choco-action {...} ``` (set_request, add_lore, add_journal, add_rel, update_status).\n\n'+_aaLiveBlock+'\n\n'+_aaBuildContext(cid));
   const maxTok=(mode==='bot'||mode==='free')?8192:4096;

   try{
    let finalText='';
    let groundingSources=[];
    if(mode==='free'&&webSearchOn&&!imgSnap){
     liveBody.innerHTML='<span style="color:#7dd3fc;font-size:13px">🌐 Đang tìm thông tin trên Google…</span> <span class="cg-cursor"></span>';
     const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.chat||0])||{};
     const model=(api.model||'gemini-3.5-flash-lite').trim();
     const histContents=th.msgs.slice(-8).map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.text||''}]}));
     const ep='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
     const bodyObj={
      systemInstruction:{parts:[{text:sysPrompt+'\nLưu ý: Bạn ĐANG được bật công cụ Google Search trực tiếp, hãy tra cứu dữ liệu mới nhất khi cần và trả lời chính xác.'}]},
      contents:histContents,
      tools:[{googleSearch:{}}],
      generationConfig:{maxOutputTokens:maxTok}
     };
     let okWeb=false;
     try{
      const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':api.key},body:JSON.stringify(bodyObj)});
      if(r.ok){
       const j=await r.json();
       const cand=j.candidates?.[0]||{};
       finalText=(cand.content?.parts||[]).map(x=>x.text||'').join('');
       const chunks=cand.groundingMetadata?.groundingChunks||[];
       const seenUri=new Set();
       groundingSources=chunks.map(c=>c&&c.web).filter(w=>w&&w.uri&&!seenUri.has(w.uri)&&(seenUri.add(w.uri),true)).slice(0,6).map(w=>({title:w.title||'',uri:w.uri}));
       okWeb=!!finalText.trim();
      }
     }catch(_){}
     if(!okWeb){
      if(typeof toast==='function')toast('Model/key hiện tại chưa hỗ trợ Tìm web — đã chuyển về trả lời thường.');
      const apiMsgs=[{role:'system',content:sysPrompt},...th.msgs.slice(-8).map(m=>({role:m.role,content:m.text||''}))];
      if(typeof chatStream==='function'){
       finalText=await chatStream(apiMsgs,(delta)=>{liveBody.innerHTML=_aaMd(delta)+'<span class="cg-cursor"></span>';if(scrollEl.scrollHeight-scrollEl.scrollTop-scrollEl.clientHeight<160)scrollEl.scrollTop=scrollEl.scrollHeight;},maxTok);
      }else finalText=await chat(apiMsgs,maxTok);
     }
    }else if(imgSnap){
     const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.chat||0])||{};
     const model=(api.model||'gemini-3.5-flash-lite').trim();
     const pObj=typeof parseDataUrl==='function'?parseDataUrl(imgSnap):null;
     const parts=[];
     if(pObj&&pObj.data)parts.push({inlineData:{mimeType:pObj.mimeType,data:pObj.data}});
     parts.push({text:sysPrompt+'\n\nYÊU CẦU CỦA NGƯỜI DÙNG:\n'+(q||'Hãy phân tích chi tiết hình ảnh này.')});
     const ep='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
     const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':api.key},body:JSON.stringify({contents:[{parts}],generationConfig:{maxOutputTokens:maxTok}})});
     if(!r.ok)throw Error('Lỗi '+r.status+': '+(await r.text()).slice(0,200));
     const j=await r.json();
     finalText=(j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
    }else{
     const apiMsgs=[{role:'system',content:sysPrompt},...th.msgs.slice(-8).map(m=>({role:m.role,content:m.text||''}))];
     if(typeof chatStream==='function'){
      finalText=await chatStream(apiMsgs,(delta)=>{liveBody.innerHTML=_aaMd(delta)+'<span class="cg-cursor"></span>';if(scrollEl.scrollHeight-scrollEl.scrollTop-scrollEl.clientHeight<160)scrollEl.scrollTop=scrollEl.scrollHeight;},maxTok);
     }else finalText=await chat(apiMsgs,maxTok);
    }
    const fresh=getCurThread();
    if(fresh.th){
     const rec={role:'assistant',text:String(finalText||'').trim()||'Không nhận được phản hồi.'};
     if(groundingSources.length)rec.sources=groundingSources;
     fresh.th.msgs.push(rec);
     _aaSaveThreads(cid,mode,fresh.threads);
    }
   }catch(e){
    const fresh=getCurThread();
    if(fresh.th){fresh.th.msgs.push({role:'assistant',text:'⚠️ Lỗi gọi AI: '+(e&&e.message||e)});_aaSaveThreads(cid,mode,fresh.threads);}
   }finally{streaming=false;sendBtn.disabled=false;renderLog();}
  }

  async function continueMsg(targetMsg){
   if(streaming||!targetMsg)return;
   const tail=String(targetMsg.text||'').slice(-600);
   streaming=true;sendBtn.disabled=true;
   const liveBody=el('div',{className:'cg-asst-body'});liveBody.innerHTML='<span class="cg-cursor"></span>';
   innerEl.append(el('div',{className:'cg-row'},el('div',{className:'cg-asst-wrap'},el('span',{className:'cg-spark',textContent:'✦'}),liveBody)));
   scrollEl.scrollTop=scrollEl.scrollHeight;
   const apiMsgs=[{role:'system',content:'Viết tiếp chính xác đoạn bị cắt giữa chừng. KHÔNG lặp lại đoạn cũ, nối liền ngay từ từ/câu đang dừng.'},{role:'user',content:'Đoạn cuối bị cắt:\n---\n'+tail+'\n---\nViết tiếp liền mạch.'}];
   try{
    let cont='';const mt=(mode==='bot'||mode==='free')?8192:4096;
    if(typeof chatStream==='function'){cont=await chatStream(apiMsgs,(d)=>{liveBody.innerHTML=_aaMd(d)+'<span class="cg-cursor"></span>';if(scrollEl.scrollHeight-scrollEl.scrollTop-scrollEl.clientHeight<160)scrollEl.scrollTop=scrollEl.scrollHeight;},mt);}
    else cont=await chat(apiMsgs,mt);
    const fresh=getCurThread();
    if(fresh.th){
     const li=fresh.th.msgs.map(x=>x.role).lastIndexOf('assistant');
     if(li>=0)fresh.th.msgs[li].text=String(fresh.th.msgs[li].text||'')+String(cont||'');
     _aaSaveThreads(cid,mode,fresh.threads);
    }
   }catch(e){if(typeof toast==='function')toast('Lỗi viết tiếp: '+(e&&e.message||e));}
   finally{streaming=false;sendBtn.disabled=false;renderLog();}
  }

  imgBtn.onclick=async()=>{
   if(streaming)return;
   const p=String(ta.value||'').trim();
   if(!p&&!pendingImgData){if(typeof toast==='function')toast('Nhập mô tả ảnh (hoặc đính kèm/ghim ảnh mẫu) rồi bấm 🎨');ta.focus();return;}
   await runImageGeneration(p,true);
  };

  ov.querySelectorAll('.cg-tab').forEach(b=>{
   b.onclick=()=>{if(streaming)return;if(b.dataset.mode==='ooc'&&!hasCur){if(typeof toast==='function')toast('Hãy mở một truyện trước để dùng OOC.');return;}mode=b.dataset.mode;opt['aaLastMode']=mode;if(typeof save==='function')save('opt',opt);toggleDrawer(false);syncTabs();renderLog();};
  });
  sendBtn.onclick=()=>ask();
  ta.oninput=autoGrow;
  ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask();}};
  closeBtn.onclick=()=>{ov.hidden=true;};

  syncTabs();renderLog();autoGrow();paintAttach();
 };
})();
