(()=>{
 const CATS=[
  ['all','Tất cả'],
  ['char','Nhân vật'],
  ['loc','Địa điểm'],
  ['item','Vật phẩm'],
  ['lore','Luật & Tổ chức'],
  ['arc','Arc / Chap']
 ];
 const CAT_LABEL={char:'Nhân vật',loc:'Địa điểm',item:'Vật phẩm',lore:'Luật & Tổ chức'};
 const ARC_STATUS={active:'Đang diễn ra',done:'Hoàn thành',planned:'Dự kiến'};

 function _cxNorm(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ').trim();}
 function _cxLoad(cid){
  if(typeof opt==='undefined'||!cid)return [];
  const arr=opt['lorebook_'+cid];
  if(!Array.isArray(arr))return [];
  return arr.filter(x=>x&&typeof x==='object'&&(x.title||x.content)).map(x=>({
   id:x.id||('lb_'+Math.random().toString(36).slice(2,8)),
   title:String(x.title||'').trim(),
   category:['char','loc','item','lore'].includes(x.category)?x.category:'lore',
   keys:Array.isArray(x.keys)?x.keys.map(k=>String(k||'').trim()).filter(Boolean):[],
   content:String(x.content||'').trim(),
   secret:String(x.secret||'').trim(),
   knownBy:String(x.knownBy||'').trim(),
   always:!!x.always,
   locked:!!x.locked,
   priority:Math.max(1,Math.min(3,Number(x.priority)||2)),
   enabled:x.enabled!==false
  }));
 }
 function _cxSave(cid,arr){
  if(typeof opt==='undefined'||!cid)return;
  opt['lorebook_'+cid]=arr;
  if(typeof save==='function')save('opt',opt);
 }
 function _cxLoadArcs(cid){
  if(typeof opt==='undefined'||!cid)return [];
  const arr=opt['codexArcs_'+cid];
  return Array.isArray(arr)?arr.filter(x=>x&&typeof x==='object'&&x.title):[];
 }
 function _cxSaveArcs(cid,arr){
  if(typeof opt==='undefined'||!cid)return;
  opt['codexArcs_'+cid]=arr;
  if(typeof save==='function')save('opt',opt);
 }
 function _cxMatchEntries(entries,hayText){
  const hay=_cxNorm(hayText);
  const scored=[];
  for(const e of entries){
   if(e.enabled===false)continue;
   if(e.always){scored.push({e,score:100+(e.locked?20:0)+(Number(e.priority)||1)});continue;}
   let hit=0;
   const titleNorm=_cxNorm(e.title);
   if(titleNorm&&titleNorm.length>=3&&hay.includes(titleNorm))hit+=2;
   for(const k of (e.keys||[])){
    const nk=_cxNorm(k);
    if(nk&&nk.length>=2&&hay.includes(nk))hit++;
   }
   if(hit>0)scored.push({e,score:hit*10+(e.locked?15:0)+(Number(e.priority)||1)});
  }
  scored.sort((a,b)=>b.score-a.score);
  return scored;
 }
 function _cxParseJson(raw){
  const s=String(raw||'').replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
  try{return JSON.parse(s);}catch(e){}
  const i=s.indexOf('['),j=s.lastIndexOf(']');
  if(i>=0&&j>i){try{return JSON.parse(s.slice(i,j+1));}catch(e){}}
  const oi=s.indexOf('{'),oj=s.lastIndexOf('}');
  if(oi>=0&&oj>oi){try{const o=JSON.parse(s.slice(oi,oj+1));if(Array.isArray(o.entries))return o.entries;return o;}catch(e){}}
  return null;
 }

 // Upgraded Codex + Arc/Chap + Secret Knowledge Guard (keeps exact window.getLorebookReminder hook!)
 window.getLorebookReminder=function(cid,userText,recentHist){
  const entries=_cxLoad(cid);
  const arcs=_cxLoadArcs(cid);
  const blocks=[];

  const activeArc=arcs.find(a=>a.status==='active');
  if(activeArc){
   blocks.push('[ARC / CHAPTER HIỆN TẠI]: '+activeArc.title+(activeArc.chapter?' — '+activeArc.chapter:'')+(activeArc.goal?' | Mục tiêu: '+activeArc.goal:'')+(activeArc.summary?'\nTóm tắt: '+activeArc.summary:''));
  }

  if(entries.length){
   const tail=(Array.isArray(recentHist)?recentHist.slice(-4):[]).map(m=>String(m&&m.content||'').replace(/<[^>]+>/g,' ').slice(0,500)).join(' ');
   const matched=_cxMatchEntries(entries,String(userText||'')+' '+tail);
   if(matched.length){
    const lines=[];const secretLines=[];let chars=0;
    for(const {e} of matched.slice(0,8)){
     const tag=(e.locked?'🔒 ':'')+'['+(CAT_LABEL[e.category]||'Lore')+' · '+(e.title||'Mục')+']: ';
     const chunk='- '+tag+String(e.content||'').trim();
     if(chars+chunk.length>2400&&lines.length>=1)break;
     lines.push(chunk);chars+=chunk.length;
     if(e.secret){
      secretLines.push('- Bí mật về "'+e.title+'": '+e.secret+(e.knownBy?' (CHỈ NHỮNG NGƯỜI SAU ĐÃ BIẾT: '+e.knownBy+' — TUYỆT ĐỐI không để NPC khác tự biết.)':' (Chưa NPC nào xác nhận biết.)'));
     }
    }
    if(lines.length)blocks.push('[CODEX KÍCH HOẠT — TUÂN THỦ CHÍNH XÁC, KHÔNG BỊA MÂU THUẪN, MỤC 🔒 LÀ BẤT BIẾN]:\n'+lines.join('\n'));
    if(secretLines.length)blocks.push('[GIỚI HẠN BÍ MẬT & HIỂU BIẾT NPC]:\n'+secretLines.join('\n'));
   }
  }
  return blocks.join('\n\n');
 };

 // Dynamic pacing anti-repeat opener + distinct multi-NPC voice guard (preserved!)
 window.getPacingVoiceReminder=function(cid,recentHist){
  const tips=[];
  const arr=Array.isArray(recentHist)?recentHist:[];
  const lastAsst=arr.filter(m=>m&&m.role==='assistant').slice(-2).map(m=>{
   const clean=String(m.content||'').replace(/<scene>[\s\S]*?<\/scene>/gi,'').replace(/<status>[\s\S]*?<\/status>/gi,'').replace(/<choices>[\s\S]*?<\/choices>/gi,'').trim();
   const firstLine=clean.split('\n').map(x=>x.trim()).find(Boolean)||'';
   return firstLine.split(/\s+/).slice(0,6).join(' ');
  }).filter(Boolean);
  if(lastAsst.length){
   tips.push('NHỊP CẢNH: Tránh mở đầu lặp lại giống lượt trước ('+lastAsst.map(x=>'"'+x+'..."').join(', ')+'). Đổi cách mở cảnh (hành động, âm thanh, chi tiết không gian hoặc thoại trực tiếp) và đẩy diễn biến tiến lên tự nhiên.');
  }
  let presentCount=0;
  try{
   const sb=typeof opt!=='undefined'&&opt['statusBoard_'+cid];
   if(sb&&Array.isArray(sb.present))presentCount=sb.present.length;
   if(presentCount<2&&typeof cur!=='undefined'&&cur&&typeof parseCast==='function'){
    const cl=parseCast(cur.cast)||[];
    if(cl.length>=2)presentCount=cl.length;
   }
  }catch(e){}
  if(presentCount>=2){
   tips.push('PHÂN TÁCH GIỌNG ĐA NPC: Mỗi NPC phải có nhịp câu, xưng hô, phản ứng và mối quan tâm riêng đúng vai; không để các NPC nói cùng một giọng hay đồng loạt phụ họa.');
  }
  if(!tips.length)return '';
  return '[CHỈ ĐẠO NHỊP ĐIỆU & ĐA NHÂN VẬT]:\n- '+tips.join('\n- ');
 };

 function _cxEnsureOverlay(){
  let ov=document.getElementById('chocoCodexOverlay');
  if(ov)return ov;
  ov=document.createElement('div');ov.id='chocoCodexOverlay';ov.hidden=true;
  ov.innerHTML=`
   <div class="cx-hdr">
    <div class="cx-brand"><span>📘</span><span>Codex & Arc</span></div>
    <button type="button" class="cx-icon-btn" id="cxExportBtn" title="Xuất Codex JSON">⬇</button>
    <button type="button" class="cx-icon-btn" id="cxImportBtn" title="Nhập Codex JSON">⬆</button>
    <button type="button" class="cx-icon-btn" id="cxCloseBtn" title="Đóng">✕</button>
    <input type="file" id="cxFileIn" accept=".json,application/json" hidden>
   </div>
   <div class="cx-tabs" id="cxTabs"></div>
   <div class="cx-scroll"><div class="cx-inner" id="cxInner"></div></div>`;
  document.body.append(ov);
  return ov;
 }

 window.openCodex=function(initTab){
  if(typeof cur==='undefined'||!cur)return;
  const cid=cur.id;
  const ov=_cxEnsureOverlay();
  ov.hidden=false;
  const tabsEl=document.getElementById('cxTabs');
  const innerEl=document.getElementById('cxInner');
  const closeBtn=document.getElementById('cxCloseBtn');
  const expBtn=document.getElementById('cxExportBtn');
  const impBtn=document.getElementById('cxImportBtn');
  const fileIn=document.getElementById('cxFileIn');

  let activeTab=CATS.some(c=>c[0]===initTab)?initTab:'all';
  let searchQ='';
  let filterMode='all'; // all | hit | always | locked
  let editingId=null;
  let formOpen=false;
  let pendingSuggest=[];
  let statusMsg='',statusCls='';

  const setStatus=(msg,cls='')=>{statusMsg=msg;statusCls=cls;render();};

  expBtn.onclick=()=>{
   const payload={version:1,story:cur.name||'',entries:_cxLoad(cid),arcs:_cxLoadArcs(cid)};
   const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);
   a.download=addTimestampToFilename('Codex_'+(String(cur.name||'story').replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]+/g,'_').slice(0,30))+'.json');
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   setStatus('✅ Đã xuất file Codex JSON!','ok');
  };
  impBtn.onclick=()=>fileIn.click();
  fileIn.onchange=async()=>{
   const f=fileIn.files&&fileIn.files[0];fileIn.value='';if(!f)return;
   try{
    const obj=JSON.parse(await f.text());
    const entries=_cxLoad(cid);
    const arcs=_cxLoadArcs(cid);
    let eAdd=0,aAdd=0;
    if(Array.isArray(obj.entries)){
     for(const it of obj.entries){
      if(!it||!it.title)continue;
      const ex=entries.find(x=>_cxNorm(x.title)===_cxNorm(it.title));
      if(ex){if(!ex.locked)Object.assign(ex,it,{id:ex.id});}
      else{entries.push({...it,id:'lb_'+Date.now()+'_'+Math.random().toString(36).slice(2,6)});eAdd++;}
     }
    }
    if(Array.isArray(obj.arcs)){
     for(const a of obj.arcs){
      if(!a||!a.title)continue;
      if(!arcs.some(x=>_cxNorm(x.title)===_cxNorm(a.title))){arcs.push({...a,id:'arc_'+Date.now()+'_'+Math.random().toString(36).slice(2,6)});aAdd++;}
     }
    }
    _cxSave(cid,entries);_cxSaveArcs(cid,arcs);
    setStatus('✅ Đã nhập +'+eAdd+' mục Codex & +'+aAdd+' Arc/Chap (giữ nguyên các mục 🔒 đã khóa)!','ok');
   }catch(e){setStatus('⚠️ File JSON không hợp lệ: '+(e&&e.message||e),'err');}
  };
  closeBtn.onclick=()=>{ov.hidden=true;};

  function renderRichContent(text,entries){
   const div=el('div',{className:'cx-body'});
   const parts=String(text||'').split(/(@[\p{L}\p{N}_]+(?:\s+[\p{L}\p{N}_]+){0,2})/gu);
   for(const p of parts){
    if(p.startsWith('@')){
     const target=_cxNorm(p.slice(1));
     const hit=entries.find(e=>_cxNorm(e.title).includes(target)||target.includes(_cxNorm(e.title)));
     if(hit){
      const sp=el('span',{className:'cx-link-pill',textContent:p,title:'Mở mục: '+hit.title});
      sp.onclick=()=>{activeTab=hit.category||'all';searchQ=hit.title;render();};
      div.append(sp);continue;
     }
    }
    div.append(document.createTextNode(p));
   }
   return div;
  }

  async function runAiExtract(){
   if(typeof hasAI!=='function'||!hasAI()){setStatus('⚠️ Chưa cấu hình API Gemini trong Cài đặt.','err');return;}
   const src=[
    cur.name?'Tên truyện: '+cur.name:'',
    cur.brief?'Tài liệu nền:\n'+cur.brief:'',
    cur.context?'Bối cảnh:\n'+cur.context:'',
    cur.bio?'Mô tả:\n'+cur.bio:'',
    cur.cast?'Cast:\n'+cur.cast:'',
    opt['world_'+cid]?'Thiết lập thế giới:\n'+opt['world_'+cid]:''
   ].filter(Boolean).join('\n\n').slice(0,22000);
   if(src.length<80){setStatus('⚠️ Prompt truyện chưa đủ dài để tách Codex.','err');return;}
   setStatus('⏳ Đang đọc toàn bộ prompt để tách Nhân vật, Địa điểm, Vật phẩm & Luật thế giới…');
   const prompt='Hãy tách tài liệu nhập vai sau thành 8 đến 16 mục Codex đầy đủ, chính xác (không bịa thêm).\n'+
    'Phân loại category đúng 1 trong 4 giá trị: "char" (Nhân vật), "loc" (Địa điểm), "item" (Vật phẩm/Kỷ vật), "lore" (Luật thế giới/Tổ chức/Lớp học).\n'+
    'Chỉ trả về DUY NHẤT mảng JSON hợp lệ:\n'+
    '[{"title":"...","category":"char|loc|item|lore","keys":["từ khóa ngắn"],"content":"mô tả cô đọng chính xác","secret":"bí mật nếu có, else chuỗi rỗng","knownBy":"ai biết bí mật nếu có","always":false,"locked":false,"priority":2}]\n'+
    'Đặt always:true tối đa 2 luật cốt lõi. Đặt locked:true cho thiết lập tuổi/ngoại hình cố định.\n\nTÀI LIỆU:\n'+src;
   try{
    const raw=await chat([{role:'user',content:prompt}],3200);
    const parsed=_cxParseJson(raw);
    if(!Array.isArray(parsed)||!parsed.length)throw Error('Không đọc được mảng JSON.');
    const entries=_cxLoad(cid);let added=0,skipped=0;
    for(const it of parsed){
     if(!it||!it.title||!it.content)continue;
     const ex=entries.find(x=>_cxNorm(x.title)===_cxNorm(it.title));
     if(ex&&ex.locked){skipped++;continue;}
     const clean={
      id:(ex&&ex.id)||('lb_'+Date.now()+'_'+Math.random().toString(36).slice(2,6)),
      title:String(it.title).trim(),
      category:['char','loc','item','lore'].includes(it.category)?it.category:'lore',
      keys:Array.isArray(it.keys)?it.keys.map(k=>String(k||'').trim()).filter(Boolean).slice(0,8):[],
      content:String(it.content).trim().slice(0,600),
      secret:String(it.secret||'').trim(),
      knownBy:String(it.knownBy||'').trim(),
      always:!!it.always,locked:!!it.locked,
      priority:Math.max(1,Math.min(3,Number(it.priority)||2)),enabled:true
     };
     if(ex)Object.assign(ex,clean);else{entries.push(clean);added++;}
    }
    _cxSave(cid,entries);
    setStatus('✅ Đã tách Codex! Thêm '+added+' mục mới'+(skipped?' (giữ nguyên '+skipped+' mục 🔒 khóa)':'')+'.','ok');
   }catch(e){setStatus('⚠️ Lỗi tách Codex: '+(e&&e.message||e),'err');}
  }

  async function runAiScanRecent(){
   if(typeof hasAI!=='function'||!hasAI()){setStatus('⚠️ Chưa cấu hình API Gemini trong Cài đặt.','err');return;}
   const h=((typeof hist!=='undefined'&&hist[cid])||[]).filter(m=>m.role==='user'||m.role==='assistant').slice(-14);
   if(!h.length){setStatus('⚠️ Chưa có tin nhắn nào để quét.','err');return;}
   const txt=h.map(m=>(m.role==='user'?'Người chơi: ':'AI: ')+String(m.content||'').replace(/<choices>[\s\S]*?<\/choices>/gi,'').slice(0,700)).join('\n---\n');
   const known=_cxLoad(cid).map(x=>x.title).join(', ');
   setStatus('⏳ Đang quét 14 tin nhắn gần nhất để tìm NPC phụ, địa điểm, vật phẩm hoặc bí mật mới…');
   const prompt='Quét diễn biến truyện sau và đề xuất tối đa 5 mục Codex MỚI đáng lưu (NPC mới, địa điểm mới, vật phẩm mới, hoặc bí mật mới). KHÔNG lặp lại các mục đã có: '+known+'\n'+
    'Chỉ trả DUY NHẤT mảng JSON:\n[{"title":"...","category":"char|loc|item|lore","keys":["..."],"content":"...","secret":"","knownBy":""}]\n\nDIỄN BIẾN:\n'+txt;
   try{
    const raw=await chat([{role:'user',content:prompt}],1800);
    const parsed=_cxParseJson(raw);
    if(!Array.isArray(parsed)||!parsed.length){pendingSuggest=[];setStatus('Không phát hiện mục mới nổi bật nào trong các tin gần đây.','ok');return;}
    pendingSuggest=parsed.filter(x=>x&&x.title&&x.content).slice(0,6);
    setStatus('✨ Tìm thấy '+pendingSuggest.length+' đề xuất mới! Duyệt và bấm "➕ Lưu" ở bên dưới.','ok');
   }catch(e){setStatus('⚠️ Lỗi quét diễn biến: '+(e&&e.message||e),'err');}
  }

  async function runAiArcSummary(){
   if(typeof hasAI!=='function'||!hasAI()){setStatus('⚠️ Chưa cấu hình API Gemini trong Cài đặt.','err');return;}
   const h=((typeof hist!=='undefined'&&hist[cid])||[]).filter(m=>m.role==='user'||m.role==='assistant').slice(-20);
   if(!h.length){setStatus('⚠️ Chưa đủ lịch sử để tóm tắt Arc/Chap.','err');return;}
   const txt=h.map(m=>(m.role==='user'?'Người chơi: ':'AI: ')+String(m.content||'').replace(/<choices>[\s\S]*?<\/choices>/gi,'').slice(0,550)).join('\n');
   setStatus('⏳ Đang tổng hợp Arc / Chapter mới từ diễn biến gần nhất…');
   const prompt='Tóm tắt diễn biến gần nhất thành 1 thẻ Arc/Chapter gọn, rõ ràng. Chỉ trả DUY NHẤT JSON:\n{"title":"Arc 1: ...","chapter":"Chap X: ...","goal":"mục tiêu/xung đột hiện tại","summary":"tóm tắt 2-3 câu súc tích","status":"active"}\n\nDIỄN BIẾN:\n'+txt;
   try{
    const raw=await chat([{role:'user',content:prompt}],900);
    const obj=_cxParseJson(raw);
    if(!obj||!obj.title)throw Error('Không đọc được JSON Arc/Chap.');
    const arcs=_cxLoadArcs(cid);
    arcs.forEach(a=>{if(a.status==='active')a.status='done';});
    arcs.unshift({id:'arc_'+Date.now(),title:String(obj.title).trim(),chapter:String(obj.chapter||'').trim(),goal:String(obj.goal||'').trim(),summary:String(obj.summary||'').trim(),status:'active',ts:Date.now()});
    _cxSaveArcs(cid,arcs);
    setStatus('✅ Đã tạo Arc/Chap mới và đặt làm "Đang diễn ra"!','ok');
   }catch(e){setStatus('⚠️ Lỗi tạo Arc/Chap: '+(e&&e.message||e),'err');}
  }

  function renderTabs(){
   tabsEl.replaceChildren(...CATS.map(([id,lb])=>{
    const b=el('button',{type:'button',className:'cx-tab'+(activeTab===id?' active':''),textContent:lb});
    b.onclick=()=>{activeTab=id;formOpen=false;editingId=null;render();};
    return b;
   }));
  }

  function render(){
   renderTabs();
   innerEl.replaceChildren();

   if(statusMsg){
    innerEl.append(el('div',{className:'cx-status'+(statusCls?' '+statusCls:''),textContent:statusMsg}));
   }

   if(activeTab==='arc'){
    const arcs=_cxLoadArcs(cid);
    const tb=el('div',{className:'cx-toolbar'},
     el('button',{type:'button',className:'cx-btn primary',textContent:'✨ AI tóm tắt Arc/Chap mới',onclick:runAiArcSummary}),
     el('button',{type:'button',className:'cx-btn',textContent:formOpen?'✕ Đóng form':'＋ Thêm Arc/Chap',onclick:()=>{formOpen=!formOpen;editingId=null;render();}}));
    innerEl.append(tb);

    if(formOpen){
     const curArc=editingId?arcs.find(x=>x.id===editingId):null;
     const iT=el('input',{type:'text',placeholder:'Tên Arc (VD: Arc 1 · Nhập học Aurelie)',value:(curArc&&curArc.title)||''});
     const iC=el('input',{type:'text',placeholder:'Chapter hiện tại (VD: Chap 1.3 · Bài kiểm tra nghi thức)',value:(curArc&&curArc.chapter)||''});
     const iG=el('input',{type:'text',placeholder:'Mục tiêu / Nút thắt đang hướng tới',value:(curArc&&curArc.goal)||''});
     const iS=el('textarea',{rows:3,placeholder:'Tóm tắt diễn biến chính...'});iS.value=(curArc&&curArc.summary)||'';
     const iSt=el('select',{},
      el('option',{value:'active',textContent:'Đang diễn ra'}),
      el('option',{value:'planned',textContent:'Dự kiến'}),
      el('option',{value:'done',textContent:'Hoàn thành'}));
     iSt.value=(curArc&&curArc.status)||'active';
     const saveA=el('button',{type:'button',className:'cx-btn emerald',textContent:'💾 Lưu Arc/Chap',onclick:()=>{
      if(!iT.value.trim()){setStatus('⚠️ Hãy nhập tên Arc.','err');return;}
      const arr=_cxLoadArcs(cid);
      if(iSt.value==='active')arr.forEach(a=>{if(a.id!==editingId&&a.status==='active')a.status='done';});
      const rec={id:editingId||('arc_'+Date.now()),title:iT.value.trim(),chapter:iC.value.trim(),goal:iG.value.trim(),summary:iS.value.trim(),status:iSt.value,ts:Date.now()};
      const idx=arr.findIndex(x=>x.id===rec.id);if(idx>=0)arr[idx]=rec;else arr.unshift(rec);
      _cxSaveArcs(cid,arr);formOpen=false;editingId=null;setStatus('✅ Đã lưu Arc/Chap!','ok');
     }});
     innerEl.append(el('div',{className:'cx-form'},iT,iC,iG,iS,iSt,el('div',{className:'cx-acts'},saveA)));
    }

    if(!arcs.length){
     innerEl.append(el('div',{className:'cx-empty',textContent:'Chưa có Arc / Chapter nào.\nBấm "✨ AI tóm tắt Arc/Chap mới" hoặc tự thêm để AI luôn nắm đúng mạch truyện chính.'}));
     return;
    }
    arcs.forEach(a=>{
     innerEl.append(el('div',{className:'cx-card'+(a.status==='active'?' arc-active':'')},
      el('div',{className:'cx-top'},
       el('div',{className:'cx-title',textContent:a.title+(a.chapter?' — '+a.chapter:'')}),
       el('span',{className:'cx-badge '+(a.status==='active'?'hit':a.status==='done'?'done':''),textContent:ARC_STATUS[a.status]||a.status})),
      a.goal?el('div',{className:'cx-keys',textContent:'🎯 Mục tiêu: '+a.goal}):null,
      a.summary?el('div',{className:'cx-body',textContent:a.summary}):null,
      el('div',{className:'cx-acts'},
       a.status!=='active'?el('button',{type:'button',className:'cx-mini',textContent:'▶ Đặt đang chạy',onclick:()=>{
        const arr=_cxLoadArcs(cid);arr.forEach(x=>{x.status=(x.id===a.id?'active':(x.status==='active'?'done':x.status))});_cxSaveArcs(cid,arr);render();
       }}):null,
       el('button',{type:'button',className:'cx-mini',textContent:'✎ Sửa',onclick:()=>{editingId=a.id;formOpen=true;render();}}),
       el('button',{type:'button',className:'cx-mini',textContent:'✕ Xóa',onclick:()=>{_cxSaveArcs(cid,_cxLoadArcs(cid).filter(x=>x.id!==a.id));render();}}))));
    });
    return;
   }

   // Codex Entries Tabs
   const entries=_cxLoad(cid);
   const recentTxt=((typeof hist!=='undefined'&&hist[cid])||[]).slice(-4).map(m=>String(m&&m.content||'')).join(' ');
   const hitIds=new Set(_cxMatchEntries(entries,recentTxt).map(x=>x.e.id));

   const tb=el('div',{className:'cx-toolbar'},
    el('button',{type:'button',className:'cx-btn primary',textContent:'✨ Tách từ prompt',onclick:runAiExtract}),
    el('button',{type:'button',className:'cx-btn',textContent:'🔍 Quét tin mới',onclick:runAiScanRecent}),
    el('button',{type:'button',className:'cx-btn emerald',textContent:formOpen?'✕ Đóng form':'＋ Thêm mục',onclick:()=>{formOpen=!formOpen;editingId=null;render();}}));
   innerEl.append(tb);

   // Pending AI suggestions review cards
   if(pendingSuggest.length){
    const sbox=el('div',{className:'cx-suggest-box'},el('b',{style:'font-size:12px;color:#6ee7b7',textContent:'Đề xuất mới từ diễn biến gần nhất ('+pendingSuggest.length+')'}));
    pendingSuggest.forEach((sg,idx)=>{
     const addB=el('button',{type:'button',className:'cx-mini',textContent:'➕ Lưu vào Codex',onclick:()=>{
      const arr=_cxLoad(cid);
      arr.unshift({id:'lb_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),title:String(sg.title).trim(),category:['char','loc','item','lore'].includes(sg.category)?sg.category:'lore',keys:Array.isArray(sg.keys)?sg.keys:[],content:String(sg.content||'').trim(),secret:String(sg.secret||'').trim(),knownBy:String(sg.knownBy||'').trim(),always:false,locked:false,priority:2,enabled:true});
      _cxSave(cid,arr);pendingSuggest.splice(idx,1);setStatus('✅ Đã lưu "'+sg.title+'" vào Codex!','ok');
     }});
     const skipB=el('button',{type:'button',className:'cx-mini',textContent:'Bỏ qua',onclick:()=>{pendingSuggest.splice(idx,1);render();}});
     sbox.append(el('div',{className:'cx-card'},
      el('div',{className:'cx-top'},el('div',{className:'cx-title',textContent:sg.title}),el('span',{className:'cx-badge cat',textContent:CAT_LABEL[sg.category]||'Lore'})),
      el('div',{className:'cx-body',textContent:sg.content||''}),
      el('div',{className:'cx-acts'},addB,skipB)));
    });
    innerEl.append(sbox);
   }

   // Search + Filter
   const sIn=el('input',{type:'text',placeholder:'Tìm nhanh theo tên, từ khóa, nội dung…',value:searchQ});
   sIn.oninput=()=>{searchQ=sIn.value;renderListOnly();};
   innerEl.append(el('div',{className:'cx-search-row'},sIn));
   const fRow=el('div',{className:'cx-filters'});
   [['all','Tất cả'],['hit','Đang khớp'],['always','Luôn bật'],['locked','🔒 Đã khóa']].forEach(([fid,flb])=>{
    fRow.append(el('button',{type:'button',className:'cx-fchip'+(filterMode===fid?' active':''),textContent:flb,onclick:()=>{filterMode=fid;render();}}));
   });
   innerEl.append(fRow);

   // Add/Edit Form
   if(formOpen){
    const curE=editingId?entries.find(x=>x.id===editingId):null;
    const fTitle=el('input',{type:'text',placeholder:'Tên mục (VD: Cố Thanh Nghi, Phòng trà...)',value:(curE&&curE.title)||''});
    const fCat=el('select',{},
     el('option',{value:'char',textContent:'Nhân vật'}),
     el('option',{value:'loc',textContent:'Địa điểm'}),
     el('option',{value:'item',textContent:'Vật phẩm / Kỷ vật'}),
     el('option',{value:'lore',textContent:'Luật thế giới / Tổ chức'}));
    fCat.value=(curE&&curE.category)||(activeTab!=='all'?activeTab:'lore');
    const fKeys=el('input',{type:'text',placeholder:'Từ khóa kích hoạt, cách nhau dấu phẩy',value:curE?(curE.keys||[]).join(', '):''});
    const fContent=el('textarea',{rows:3,placeholder:'Nội dung chi tiết (hỗ trợ gắn liên kết @Tên mục khác)...'});fContent.value=(curE&&curE.content)||'';
    const fSecret=el('input',{type:'text',placeholder:'Bí mật ẩn (tùy chọn)',value:(curE&&curE.secret)||''});
    const fKnown=el('input',{type:'text',placeholder:'Ai đã biết bí mật này? (VD: Elena, Isabella)',value:(curE&&curE.knownBy)||''});
    const fAlways=el('input',{type:'checkbox'});fAlways.checked=!!(curE&&curE.always);
    const fLocked=el('input',{type:'checkbox'});fLocked.checked=!!(curE&&curE.locked);
    const saveE=el('button',{type:'button',className:'cx-btn emerald',textContent:'💾 Lưu mục Codex',onclick:()=>{
     if(!fTitle.value.trim()||!fContent.value.trim()){setStatus('⚠️ Vui lòng nhập cả tên và nội dung.','err');return;}
     const arr=_cxLoad(cid);
     const rec={
      id:editingId||('lb_'+Date.now()+'_'+Math.random().toString(36).slice(2,6)),
      title:fTitle.value.trim(),category:fCat.value,
      keys:fKeys.value.split(',').map(x=>x.trim()).filter(Boolean),
      content:fContent.value.trim(),secret:fSecret.value.trim(),knownBy:fKnown.value.trim(),
      always:fAlways.checked,locked:fLocked.checked,priority:2,enabled:true
     };
     const idx=arr.findIndex(x=>x.id===rec.id);if(idx>=0)arr[idx]=rec;else arr.unshift(rec);
     _cxSave(cid,arr);formOpen=false;editingId=null;setStatus('✅ Đã lưu "'+rec.title+'" vào Codex!','ok');
    }});
    innerEl.append(el('div',{className:'cx-form'},
     el('div',{className:'cx-grid2'},fTitle,fCat),
     fKeys,fContent,
     el('div',{className:'cx-grid2'},fSecret,fKnown),
     el('label',{className:'cx-toggle'},fAlways,'Luôn bật ở mọi lượt'),
     el('label',{className:'cx-toggle'},fLocked,'🔒 Khóa bất biến (AI không được ghi đè)'),
     el('div',{className:'cx-acts'},saveE,el('button',{type:'button',className:'cx-btn',textContent:'Hủy',onclick:()=>{formOpen=false;editingId=null;render();}}))));
   }

   const listHost=el('div',{style:'display:grid;gap:8px'});
   innerEl.append(listHost);
   function renderListOnly(){
    listHost.replaceChildren();
    const nq=_cxNorm(searchQ);
    const filtered=entries.filter(e=>{
     if(activeTab!=='all'&&e.category!==activeTab)return false;
     if(filterMode==='hit'&&!hitIds.has(e.id))return false;
     if(filterMode==='always'&&!e.always)return false;
     if(filterMode==='locked'&&!e.locked)return false;
     if(nq){
      const hay=_cxNorm([e.title,e.content,(e.keys||[]).join(' '),e.secret].join(' '));
      if(!hay.includes(nq))return false;
     }
     return true;
    });
    if(!filtered.length){
     listHost.append(el('div',{className:'cx-empty',textContent:entries.length?'Không có mục nào khớp bộ lọc/từ khóa.':'Chưa có mục Codex nào. Bấm "✨ Tách từ prompt" để AI tự xây bộ Codex đầy đủ từ tài liệu truyện!'}));
     return;
    }
    filtered.forEach(e=>{
     const isHit=hitIds.has(e.id);
     const badges=el('div',{className:'cx-badges'},el('span',{className:'cx-badge cat',textContent:CAT_LABEL[e.category]||'Lore'}));
     if(e.locked)badges.append(el('span',{className:'cx-badge lock',textContent:'🔒 Khóa'}));
     if(e.always)badges.append(el('span',{className:'cx-badge always',textContent:'Luôn bật'}));
     else if(isHit)badges.append(el('span',{className:'cx-badge hit',textContent:'Đang khớp'}));
     if(e.enabled===false)badges.append(el('span',{className:'cx-badge',textContent:'Đã tắt'}));
     listHost.append(el('div',{className:'cx-card'+(isHit?' matched':'')+(e.locked?' locked':'')},
      el('div',{className:'cx-top'},el('div',{className:'cx-title',textContent:e.title}),badges),
      (e.keys&&e.keys.length)?el('div',{className:'cx-keys',textContent:'Từ khóa: '+e.keys.join(', ')}):null,
      renderRichContent(e.content,entries),
      e.secret?el('div',{className:'cx-secret',textContent:'🤫 Bí mật: '+e.secret+(e.knownBy?' · Biết: '+e.knownBy:'')}):null,
      el('div',{className:'cx-acts'},
       el('button',{type:'button',className:'cx-mini',textContent:e.locked?'🔓 Mở khóa':'🔒 Khóa',onclick:()=>{const arr=_cxLoad(cid);const x=arr.find(z=>z.id===e.id);if(x){x.locked=!x.locked;_cxSave(cid,arr);render();}}}),
       el('button',{type:'button',className:'cx-mini',textContent:e.enabled===false?'Bật':'Tắt',onclick:()=>{const arr=_cxLoad(cid);const x=arr.find(z=>z.id===e.id);if(x){x.enabled=x.enabled===false;_cxSave(cid,arr);render();}}}),
       el('button',{type:'button',className:'cx-mini',textContent:'✎ Sửa',onclick:()=>{editingId=e.id;formOpen=true;render();}}),
       el('button',{type:'button',className:'cx-mini',textContent:'✕ Xóa',onclick:()=>{_cxSave(cid,_cxLoad(cid).filter(z=>z.id!==e.id));render();}}))));
    });
   }
   renderListOnly();
  }

  render();
 };
 window.openLorebook=()=>window.openCodex('all');
})();
