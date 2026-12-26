/* ===== BƠM HỒ SƠ /hoso VÀO PROMPT & CẢNH BÁO DUNG LƯỢNG BỘ NHỚ ===== */
function profilesPromptBlock(cid){
 try{
  const ap=getProfilesMap()[cid]||{};
  const keys=Object.keys(ap);
  if(!keys.length)return '';
  const rw=(typeof rpWorld==='function')?rpWorld():{characters:[]};
  const lines=[];
  for(const k of keys.slice(0,25)){
   const p=ap[k];if(!p)continue;
   const parts=[];
   if(p.rel)parts.push('quan hệ: '+p.rel);
   if(p.affinity)parts.push('thiện cảm: '+p.affinity);
   if(p.bg)parts.push('gia thế: '+p.bg);
   if(p.note)parts.push('ghi chú: '+p.note);
   if(!parts.length)continue;
   const match=(rw.characters||[]).find(c=>normNpcName(c.name)===k);
   const display=(match&&match.name)||(normNpcName(cur.name||'')===k?cur.name:k);
   lines.push('- '+display+': '+parts.join('; '));
  }
  return lines.length?'\nHỒ SƠ QUAN HỆ & GIA THẾ (luôn giữ đúng):\n'+lines.join('\n')+'\n':'';
 }catch{return ''}
}
let _quotaWarned=false;
function getStorageUsageBytes(){
 try{
  let total=0;
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   const v=localStorage.getItem(k);
   total+=((k?k.length:0)+(v?v.length:0))*2;
  }
  return total;
 }catch{return 0}
}
function checkStorageQuota(){
 if(_quotaWarned)return;
 const bytes=getStorageUsageBytes();
 if(bytes>=4200000){
  _quotaWarned=true;
  toast('⚠ Bộ nhớ trình duyệt đã dùng ~'+(bytes/1048576).toFixed(1)+' MB! Hãy tải file .json sao lưu trên Chrome sớm để tránh đầy bộ nhớ.');
 }
}
/* ===== QUÉT & RÀ CHÍNH TẢ / KÝ TỰ LẠ ===== */
function hasWeirdScript(text){
 const clean=String(text||'').replace(/<image>[\s\S]*?<\/image>/gi,'').replace(/<[^>]+>/g,'');
 return /[\u4E00-\u9FFF\u3400-\u4DBF\u3040-\u30FF\uAC00-\uD7AF\u0E00-\u0E7F\u0400-\u04FF]/.test(clean);
}
async function proofreadMsg(i,btnEl){
 if(busy)return toast('Đợi lượt hiện tại xong đã.');
 const h=hist[cur.id];
 if(!h||!h[i]||h[i].role!=='assistant')return;
 if(!hasAI())return toast('Chưa nhập API key — mở Quản lý API để dán key Gemini.');
 const raw=String(h[i].content||'');
 const imgs=[];
 const stripped=raw.replace(/<image>[\s\S]*?<\/image>/gi,m=>{imgs.push(m);return '[[IMG_'+(imgs.length-1)+']]'});
 const ap=getProfilesMap()[cur.id]||{};
 const rw=rpWorld();
 const knownNames=[cur.name,me.name,...(rw.characters||[]).map(x=>x.name),...Object.keys(ap)].filter(Boolean).slice(0,25);
 const oldTxt=btnEl?btnEl.textContent:'';
 if(btnEl){btnEl.disabled=true;btnEl.textContent='Đang rà…'}
 busy=true;
 try{
  const prompt='Hãy rà soát chính tả tiếng Việt cho đoạn văn nhập vai dưới đây:\n'
   +'1. Xóa hoặc sửa toàn bộ ký tự lạ chữ Hán/Trung Quốc, Nhật Bản, Hàn Quốc, Thái Lan (ví dụ "kiểm屏" -> "kiểm điểm").\n'
   +'2. Sửa các từ vỡ token / lặp vần / sai dấu / chữ hoa-thường lẫn lộn (ví dụ "tròngng" -> "tròng", "ĐạiNaOMe" -> "đại não").\n'
   +'3. Giữ ĐÚNG chính tả tên các nhân vật: '+knownNames.join(', ')+'.\n'
   +'4. Giữ NGUYÊN ý nghĩa, giọng văn, định dạng xuống dòng và các thẻ <scene>, <status>, <choices>, [[IMG_...]]. KHÔNG thêm bình luận, chỉ trả về đúng văn bản đã sửa.\n\n'
   +'VĂN BẢN:\n'+stripped;
  let fixed=await chat([{role:'user',content:prompt}],4000);
  fixed=String(fixed||'').trim();
  if(!fixed)throw Error('Không nhận được kết quả.');
  imgs.forEach((im,idx)=>{fixed=fixed.replace('[[IMG_'+idx+']]',im)});
  h[i].content=fixed;
  keep('hist',hist);
  show();
  toast('✅ Đã rà soát và sửa chính tả!');
 }catch(e){
  toast('Chưa rà được chính tả: '+e.message);
 }finally{
  busy=false;
  if(btnEl){btnEl.disabled=false;btnEl.textContent=oldTxt}
 }
}
/* ===== SAVE SLOTS (CHECKPOINTS & BRANCHES) ===== */
function getSaveSlotsMap(){const m=load('saveSlots',{});return (m&&typeof m==='object'&&!Array.isArray(m))?m:{}}
function openSaveSlots(){
 if(!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
 const cid=cur.id;
 const nameIn=field('Tên mốc lưu mới (tùy chọn)','','text','Ví dụ: Trước lúc tỏ tình / Nhánh 2');
 const listBox=el('div',{style:'display:grid;gap:8px;max-height:300px;overflow:auto;margin:10px 0'});
 const statusP=el('p',{className:'cc-hint',textContent:'Mốc lưu giữ lại toàn bộ lịch sử chat, tóm tắt ký ức, trạng thái thế giới và công tắc hiện tại để bạn rẽ nhánh thử mà không mất dữ liệu.'});
 const paint=()=>{
  const all=getSaveSlotsMap();
  const slots=Array.isArray(all[cid])?all[cid]:[];
  listBox.replaceChildren();
  if(!slots.length){
   listBox.append(el('p',{className:'cc-hint',textContent:'Chưa có mốc lưu nào cho '+cur.name+'. Bấm "＋ Lưu mốc hiện tại" để tạo checkpoint đầu tiên.'}));
   return;
  }
  slots.forEach((sl,idx)=>{
   const card=el('div',{style:'padding:10px 12px;border-radius:12px;border:1px solid #ffffff24;background:rgba(255,255,255,.04);display:grid;gap:6px'});
   const head=el('div',{style:'display:flex;justify-content:space-between;align-items:center;gap:8px'});
   head.append(el('b',{textContent:sl.name||('Mốc #'+(idx+1)),style:'font-size:14px'}));
   head.append(el('small',{style:'opacity:.65',textContent:(sl.msgCount||0)+' tin · '+(sl.time||'')}));
   card.append(head);
   if(sl.preview)card.append(el('div',{style:'font-size:12px;opacity:.78;line-height:1.35',textContent:sl.preview}));
   const bar=el('div',{style:'display:flex;gap:8px;flex-wrap:wrap;margin-top:2px'});
   bar.append(btn('↺ Nạp mốc này',async()=>{
    if(!await confirmBox('Nạp lại mốc "'+(sl.name||'Mốc #'+(idx+1))+'"? Lịch sử hiện tại sẽ được thay bằng mốc này (mẹo: lưu mốc hiện tại trước nếu muốn giữ lại).'))return;
    try{
     hist[cid]=JSON.parse(JSON.stringify(sl.hist||[]));
     keep('hist',hist);
     if(sl.optSnap&&typeof sl.optSnap==='object'){
      ['auto_','long_','sum_','mem_','address_','pron_','rule_','rpworld_','noSpeak_','noSpeakName_'].forEach(k=>{
       if(Object.prototype.hasOwnProperty.call(sl.optSnap,k)){
        if(sl.optSnap[k]===null||sl.optSnap[k]===undefined)delete opt[k+cid];
        else opt[k+cid]=JSON.parse(JSON.stringify(sl.optSnap[k]));
       }
      });
      save('opt',opt);
     }
     $('dlg').close();show();
     toast('Đã nạp mốc: '+(sl.name||'Mốc #'+(idx+1)));
    }catch(e){toast('Không nạp được mốc: '+e.message)}
   }));
   bar.append(btn('✎ Đổi tên',()=>{
    const rnIn=el('input',{type:'text',value:sl.name||'',style:'width:100%'});
    dialog('Đổi tên mốc lưu',rnIn,btn('Lưu tên',()=>{
     const a=getSaveSlotsMap();
     if(a[cid]&&a[cid][idx]){a[cid][idx].name=rnIn.value.trim()||('Mốc #'+(idx+1));save('saveSlots',a);}
     openSaveSlots();
    }),btn('Hủy',()=>openSaveSlots()));
   }));
   bar.append(btn('🗑 Xóa',async()=>{
    if(!await confirmBox('Xóa mốc "'+(sl.name||'Mốc #'+(idx+1))+'"?'))return;
    const a=getSaveSlotsMap();
    if(Array.isArray(a[cid])){a[cid].splice(idx,1);save('saveSlots',a);}
    paint();toast('Đã xóa mốc lưu.');
   }));
   card.append(bar);
   listBox.append(card);
  });
 };
 const saveNow=btn('＋ Lưu mốc hiện tại',()=>{
  const h=hist[cid]||[];
  if(!h.length)return toast('Chưa có lịch sử chat để lưu.');
  const all=getSaveSlotsMap();
  if(!Array.isArray(all[cid]))all[cid]=[];
  if(all[cid].length>=12)return toast('Tối đa 12 mốc lưu mỗi nhân vật. Hãy xóa bớt mốc cũ trước.');
  const lastMsg=h[h.length-1];
  const prevText=String((lastMsg&&lastMsg.content)||'').replace(/<(image|status|choices|scene|video)>[\s\S]*?<\/\1>/gi,'').replace(/\s+/g,' ').trim().slice(0,110);
  const optSnap={};
  ['auto_','long_','sum_','mem_','address_','pron_','rule_','rpworld_','noSpeak_','noSpeakName_'].forEach(k=>{
   optSnap[k]=opt[k+cid]!==undefined?JSON.parse(JSON.stringify(opt[k+cid])):null;
  });
  const nowStr=new Date().toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'});
  const strippedHist=JSON.parse(JSON.stringify(h)).map(m=>{
   if(typeof m.content==='string'&&m.content.includes('data:image/'))return {...m,content:m.content.replace(/<image>data:image\/[^<]+<\/image>/gi,'')};
   return m;
  });
  all[cid].unshift({
   id:'sl_'+Date.now(),
   name:nameIn[1].value.trim()||('Mốc '+(all[cid].length+1)+' ('+nowStr+')'),
   time:nowStr,
   msgCount:h.length,
   preview:prevText,
   hist:strippedHist,
   optSnap
  });
  try{
   save('saveSlots',all);
   nameIn[1].value='';
   paint();
   statusP.textContent='✅ Đã lưu mốc mới! (Lưu ý: ảnh AI trong mốc được bỏ qua để tiết kiệm bộ nhớ trình duyệt).';
  }catch(e){
   all[cid].shift();
   statusP.textContent='Không lưu được (bộ nhớ trình duyệt có thể đầy). Hãy xóa bớt mốc cũ.';
  }
 });
 paint();
 dialog('Save Slots — '+cur.name,statusP,nameIn[0],saveNow,listBox);
}

/* ===== HỒ SƠ THÔNG TIN NHÂN VẬT & NPC ===== */
function getProfilesMap(){const m=load('charProfiles',{});return (m&&typeof m==='object'&&!Array.isArray(m))?m:{}}
function openProfiles(){
 if(!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
 const cid=cur.id;
 const allP=getProfilesMap();
 const pMap=(allP[cid]&&typeof allP[cid]==='object')?allP[cid]:{};
 const w=rpWorld();
 const castList=(typeof cur.cast==='string'?cur.cast.split('\n'):Array.isArray(cur.cast)?cur.cast:[])
  .map(line=>typeof line==='string'?line.split('|').map(x=>x.trim()):[line.name||'',line.look||'',line.bio||'',line.speech||'',line.bg||''])
  .filter(a=>a[0])
  .map(a=>({name:a[0],look:a[1]||'',bio:a[2]||'',speech:a[3]||'',bg:a[4]||'',status:'active',source:'Nhân vật chính/nhóm'}));
 const merged=[];
 const addOrMerge=item=>{
  const key=normNpcName(item.name);
  const ex=merged.find(x=>normNpcName(x.name)===key);
  if(ex){
   if(!ex.look&&item.look)ex.look=item.look;
   if(!ex.bio&&item.bio)ex.bio=item.bio;
   if(!ex.bg&&item.bg)ex.bg=item.bg;
   if(!ex.speech&&item.speech)ex.speech=item.speech;
   if(item.status&&item.status!=='active')ex.status=item.status;
  }else merged.push({...item});
 };
 if(cur.name)addOrMerge({name:cur.name,look:'',bio:cur.bio||cur.intro||'',bg:'',speech:cur.speech||'',status:'active',source:'Nhân vật chính',img:cur.img||''});
 castList.forEach(addOrMerge);
 (w.characters||[]).forEach(c=>addOrMerge({name:c.name,look:c.look||'',bio:c.bio||'',bg:c.bg||'',speech:c.speech||'',img:c.img||'',status:c.status||'active',source:'NPC thế giới'}));

 const statusP=el('p',{className:'cc-hint',textContent:'Tổng hợp nhân vật chính và toàn bộ NPC. Bấm "✨ Tự tách từ mô tả/chat" để AI tự liệt kê đầy đủ ngoại hình, tính cách và gia thế.'});
 const wrap=el('div',{style:'display:grid;gap:10px;max-height:54vh;overflow:auto;margin:8px 0'});
 const statusBadge=st=>{
  if(st==='dead')return {txt:'Đã mất',bg:'rgba(255,95,95,.22)',fg:'#ffb3b3'};
  if(st==='away')return {txt:'Tạm rời cảnh',bg:'rgba(255,196,95,.2)',fg:'#ffe0a3'};
  return {txt:'Đang tham gia',bg:'rgba(98,214,160,.2)',fg:'#b8f5d6'};
 };
 const openEditProfile=(ch,isNew=false)=>{
  const oldName=String(ch.name||'').trim();
  const oldKey=normNpcName(oldName)||oldName.toLowerCase();
  const isMainBot=!isNew&&oldKey===normNpcName(cur.name||'');
  const extra=isNew?{}:(pMap[oldKey]||{});
  const nmIn=field('Tên nhân vật',oldName,'text','Ví dụ: Lâm Nhạc Hân');
  const lookIn=field('Ngoại hình',extra.look||ch.look||'','area','Mái tóc, đôi mắt, dáng người, phong cách ăn mặc...');
  const bioIn=field('Tính cách / vai trò',extra.bio||ch.bio||'','area','Tính cách nổi bật, vai trò trong truyện...');
  const bgIn=field('Gia thế / xuất thân',extra.bg||ch.bg||'','area','Gia đình, địa vị, bối cảnh xuất thân...');
  const spIn=field('Cách nói',extra.speech||ch.speech||'','text','Giọng điệu, kiểu xưng hô...');
  const relIn=field('Trạng thái quan hệ với bạn',extra.rel||'','text','Ví dụ: Đã mở lòng / Bạn thân / Đối thủ');
  const affIn=field('Mức độ thiện cảm (tùy chọn)',extra.affinity||'','text','Ví dụ: 85/100');
  const noteIn=field('Ghi chú riêng',extra.note||'','area','Bí mật, lời hứa, ấn tượng hiện tại...');
  let nImg=extra.img||ch.img||'';
  let extraImgs=Array.isArray(extra.imgs)?extra.imgs.filter(Boolean).slice():[];
  const badgeRoleIn=field('Vai trò trên thẻ ảnh (tùy chọn)',extra.badgeRole||'','text','Ví dụ: Hiệu trưởng / Tiểu thư / Đội trưởng');
  const badgeTraitsIn=field('Đặc điểm trên thẻ ảnh (tùy chọn)',extra.badgeTraits||'','text','Ví dụ: Điềm đạm, Tinh tế, Sắc sảo');
  const galleryWrap=el('div',{style:'display:flex;flex-wrap:wrap;gap:8px;margin:4px 0'});
  const paintGallery=()=>{
   galleryWrap.replaceChildren();
   if(!extraImgs.length){
    galleryWrap.append(el('span',{style:'font-size:11.5px;color:#9ca3af',textContent:'Chưa có ảnh bổ sung nào. Bạn có thể chọn nhiều ảnh cùng lúc để hiện ngẫu nhiên giữa chat.'}));
    return;
   }
   extraImgs.forEach((ref,gIdx)=>{
    const item=el('div',{style:'position:relative;width:116px;height:66px;border-radius:9px;overflow:hidden;border:1px solid rgba(255,255,255,.24);background:#12141c;cursor:zoom-in;flex:0 0 auto'});
    const im=el('img',{style:'width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block;cursor:zoom-in'});
    if(typeof ref==='string'&&ref.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
     const pk=typeof window.chocoIdbPeek==='function'?window.chocoIdbPeek(ref):'';
     if(pk)im.src=pk;
     window.chocoIdbGet(ref).then(d=>{if(d)im.src=d;});
    }else{im.src=ref;}
    im.onclick=async(e)=>{
     e.preventDefault();e.stopPropagation();
     const full=(typeof ref==='string'&&ref.startsWith('idb://')&&typeof window.chocoIdbGet==='function')?(await window.chocoIdbGet(ref))||im.src:im.src;
     if(typeof window.openCharLightbox==='function')window.openCharLightbox(full,(nmIn[1].value||oldName||'Ảnh nhân vật')+' · #'+(gIdx+1));
    };
    const delB=el('button',{type:'button',textContent:'×',title:'Xóa ảnh này',style:'position:absolute!important;top:2px!important;right:2px!important;width:18px!important;height:18px!important;min-width:18px!important;min-height:18px!important;max-width:18px!important;max-height:18px!important;border-radius:50%!important;padding:0!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;font-size:11px!important;background:rgba(0,0,0,.78)!important;color:#fff!important;border:1px solid rgba(255,255,255,.4)!important;z-index:3!important'});
    delB.onclick=(e)=>{e.preventDefault();e.stopPropagation();extraImgs.splice(gIdx,1);paintGallery();};
    item.append(im,delB);
    galleryWrap.append(item);
   });
  };
  paintGallery();
  const multiFile=el('input',{type:'file',accept:'image/*',multiple:true});
  multiFile.onchange=async()=>{
   const files=Array.from(multiFile.files||[]);
   if(!files.length)return;
   let added=0;
   for(const f of files){
    try{
     const data=await shrink(f);
     const ref=(typeof window.chocoIdbPut==='function')?await window.chocoIdbPut(data):data;
     extraImgs.push(ref);added++;
    }catch(e){}
   }
   multiFile.value='';
   paintGallery();
   if(added)toast('Đã thêm '+added+' ảnh bổ sung! Nhớ bấm Lưu hồ sơ.');
  };
  const exprStatus=el('p',{className:'cc-hint',style:'margin:2px 0 0',textContent:'Chọn biểu cảm/tư thế để AI giữ nguyên mặt, tóc, trang phục từ ảnh gốc và vẽ ảnh NGANG 16:9 đưa thẳng vào bộ sưu tập.'});
  const exprList=[
   {lbl:'😊 Cười nhẹ',en:'gentle warm smile, softened eyes, pleasant relaxed expression'},
   {lbl:'😳 Đỏ mặt',en:'cute embarrassed blush across cheeks, shy slightly averted eyes'},
   {lbl:'😠 Tức giận',en:'annoyed angry frown, furrowed brows, sharp glaring eyes'},
   {lbl:'😢 Buồn rưng rưng',en:'sad melancholic expression, glistening teary eyes, slightly trembling lips'},
   {lbl:'😏 Tự tin',en:'confident playful smirk, raised eyebrow, poised charming gaze'},
   {lbl:'😲 Ngạc nhiên',en:'surprised wide eyes, slightly parted mouth, startled expression'},
   {lbl:'🧊 Lạnh lùng',en:'cold aloof stoic expression, piercing calm eyes, neutral lips'},
   {lbl:'🥰 Dịu dàng',en:'affectionate tender gaze, soft loving smile, gentle warm aura'}
  ];
  const poseList=[
   {lbl:'☕ Ngồi uống trà',en:'gracefully seated at a table holding a teacup, relaxed elegant posture, horizontal cinematic framing'},
   {lbl:'🚶 Bước đi',en:'walking gracefully forward turning slightly toward viewer, flowing hair, dynamic natural mid-step pose'},
   {lbl:'📖 Cầm sách',en:'holding an open book softly reading or looking up thoughtfully, warm ambient lighting'},
   {lbl:'🪟 Tựa cửa sổ',en:'leaning lightly beside a window gazing softly with backlighting, serene cinematic atmosphere'},
   {lbl:'✋ Vẫy tay chào',en:'raising one hand in a friendly welcoming wave, approachable lively pose'},
   {lbl:'🤔 Chống cằm',en:'resting chin thoughtfully on one hand looking slightly sideways, intrigued contemplative pose'},
   {lbl:'🌸 Quay đầu nhìn',en:'looking back over the shoulder toward the viewer, hair drifting gently in the breeze'},
   {lbl:'⚔️ Hành động',en:'alert dynamic action-ready stance matching the character world and outfit, dramatic cinematic angle'}
  ];
  const exprWrap=el('div',{style:'display:flex;flex-wrap:wrap;gap:5px;margin:4px 0'});
  const poseWrap=el('div',{style:'display:flex;flex-wrap:wrap;gap:5px;margin:4px 0'});
  const allGenBtns=[];
  const runRefGen=async(labelTxt,instructTxt,isPose)=>{
   if(!nImg){exprStatus.textContent='Hãy tải hoặc vẽ ảnh đại diện chính trước rồi mới tạo ảnh mới.';return;}
   const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.img||0])||{};
   if(!api.key){exprStatus.textContent='Chưa có API key Gemini trong Cài đặt.';return;}
   allGenBtns.forEach(x=>x.disabled=true);
   exprStatus.textContent=(isPose?'🧍 Đang vẽ tư thế "':'🎭 Đang vẽ biểu cảm "')+labelTxt+'" (ngang 16:9)…';
   try{
    let baseData=nImg;
    if(typeof baseData==='string'&&baseData.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
     baseData=(await window.chocoIdbGet(baseData))||'';
    }
    const dm=String(baseData||'').match(/^data:([^;]+);base64,(.+)$/);
    if(!dm)throw Error('Không đọc được dữ liệu ảnh gốc (hãy tải ảnh từ máy).');
    const imgModel=(api.imgModel||'gemini-3.1-flash-image-preview').trim();
    const ep='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(imgModel)+':generateContent';
    const pr=isPose==='outpaint'
     ? 'Seamlessly expand and outpaint this vertical reference image into a wide horizontal 16:9 cinematic illustration. Keep the exact same character, face, expression, pose, outfit, hairstyle, and art style untouched in the center-left/center, and naturally extend the matching background scenery on both the left and right sides so it fills the entire 16:9 frame smoothly. Strictly NO black bars, NO blurred sidebars, NO text, NO watermark, NO UI frame.'
     : (isPose==='custom'
        ? 'Keep the exact same character identity, face shape, hairstyle, hair color, eye color, and art style from the reference image. Compose a wide horizontal 16:9 cinematic anime light-novel scene following ALL requested changes (expression, pose, background/setting, lighting, or outfit if mentioned): '+instructTxt+'. Keep full head and face completely visible with comfortable headroom. Strictly NO text, NO letters, NO watermark, NO UI frame.'
        : (isPose
           ? 'Keep the exact same character identity, face shape, hairstyle, hair color, eye color, outfit, accessories, and art style from the reference image. Compose a wide horizontal 16:9 cinematic anime light-novel scene showing this character in a NEW pose: '+instructTxt+'. Keep full head and face completely visible with comfortable headroom. Strictly NO text, NO letters, NO watermark, NO UI frame.'
           : 'Keep the exact same character identity, face shape, hairstyle, hair color, eye color, outfit, accessories, background style, and art style from the reference image. Compose a wide horizontal 16:9 framing with full head and face clearly visible (do NOT crop eyes or forehead). Change ONLY the facial expression to: '+instructTxt+'. Strictly NO text, NO letters, NO watermark, NO UI frame.'));
    const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':api.key},body:JSON.stringify({contents:[{parts:[{inlineData:{mimeType:dm[1],data:dm[2]}},{text:pr}]}],generationConfig:{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:'16:9'}}})});
    if(!r.ok)throw Error('HTTP '+r.status+': '+(await r.text()).slice(0,120));
    const j=await r.json();
    const part=(j.candidates?.[0]?.content?.parts||[]).find(x=>x.inlineData&&x.inlineData.data);
    if(!part)throw Error('Model không trả về ảnh.');
    const raw='data:'+(part.inlineData.mimeType||'image/png')+';base64,'+part.inlineData.data;
    const ref=(typeof window.chocoIdbPut==='function')?await window.chocoIdbPut(raw):raw;
    extraImgs.push(ref);
    paintGallery();
    exprStatus.textContent='✅ Đã thêm ảnh ngang 16:9 "'+labelTxt+'"! Nhớ bấm Lưu hồ sơ.';
   }catch(e){
    exprStatus.textContent='⚠️ Lỗi tạo ảnh: '+(e&&e.message||e);
   }finally{
    allGenBtns.forEach(x=>x.disabled=false);
   }
  };
  exprList.forEach(ex=>{
   const eb=el('button',{type:'button',textContent:ex.lbl,style:'font-size:11px!important;padding:4px 8px!important;border-radius:999px!important;border:1px solid rgba(167,139,250,.35)!important;background:rgba(139,92,246,.14)!important;color:#ede9fe!important;cursor:pointer'});
   eb.onclick=()=>runRefGen(ex.lbl,ex.en,false);
   allGenBtns.push(eb);exprWrap.append(eb);
  });
  poseList.forEach(ps=>{
   const pb=el('button',{type:'button',textContent:ps.lbl,style:'font-size:11px!important;padding:4px 8px!important;border-radius:999px!important;border:1px solid rgba(56,189,248,.35)!important;background:rgba(14,165,233,.14)!important;color:#e0f2fe!important;cursor:pointer'});
   pb.onclick=()=>runRefGen(ps.lbl,ps.en,true);
   allGenBtns.push(pb);poseWrap.append(pb);
  });
  const bgList=[
   {lbl:'📚 Thư viện',en:'warm sunlit grand academy library filled with tall wooden bookshelves, dust motes in light'},
   {lbl:'☕ Quán cà phê',en:'cozy modern cafe interior by a glass window, soft daylight, warm wooden table and coffee cup'},
   {lbl:'🌧 Trời mưa',en:'rainy evening street with soft reflections, raindrops and cool blue atmospheric lighting'},
   {lbl:'🌅 Hoàng hôn',en:'golden hour sunset terrace overlooking the city/courtyard, warm dramatic rim lighting'},
   {lbl:'🌙 Ban đêm',en:'peaceful night balcony or rooftop under starry sky and soft glowing city lights'},
   {lbl:'🌸 Sân vườn',en:'blooming cherry blossom garden courtyard with soft petals drifting in the breeze'},
   {lbl:'🏰 Đại sảnh',en:'ornate grand hall with chandeliers, marble columns and majestic cinematic lighting'},
   {lbl:'🏖 Bãi biển',en:'bright breezy seaside shore with sparkling ocean waves and soft clouds'}
  ];
  const bgWrap=el('div',{style:'display:flex;flex-wrap:wrap;gap:5px;margin:4px 0'});
  bgList.forEach(bg=>{
   const bb=el('button',{type:'button',textContent:bg.lbl,style:'font-size:11px!important;padding:4px 8px!important;border-radius:999px!important;border:1px solid rgba(52,211,153,.35)!important;background:rgba(16,185,129,.14)!important;color:#d1fae5!important;cursor:pointer'});
   bb.onclick=()=>runRefGen(bg.lbl,bg.en,'custom');
   allGenBtns.push(bb);bgWrap.append(bb);
  });
  const outpaintBtn=el('button',{type:'button',textContent:'↔ Mở rộng ảnh gốc sang ngang 16:9',style:'width:100%;font-size:12px!important;padding:7px 10px!important;border-radius:10px!important;border:1px solid rgba(251,191,36,.4)!important;background:rgba(245,158,11,.15)!important;color:#fef3c7!important;cursor:pointer;margin:4px 0'});
  outpaintBtn.onclick=()=>runRefGen('Mở rộng 16:9','','outpaint');
  allGenBtns.push(outpaintBtn);
  const customPoseIn=el('textarea',{rows:3,placeholder:'Nhập thoải mái (không giới hạn số từ): biểu cảm + tư thế + bối cảnh + trang phục + ánh sáng…\nVí dụ: cười dịu dàng, ngồi bên cửa sổ thư viện hoàng hôn, tay cầm tách trà nóng, ánh sáng vàng ấm chiếu qua rèm…',style:'width:100%;box-sizing:border-box;font-size:12.5px;line-height:1.45;padding:8px 10px;border-radius:10px;resize:vertical;min-height:68px'});
  const customPoseBtn=el('button',{type:'button',textContent:'✨ Tạo ảnh ngang 16:9 theo mô tả',style:'width:100%;font-size:12px!important;padding:8px 12px!important;border-radius:10px!important;background:#7c3aed!important;color:#fff!important;border:0!important;cursor:pointer'});
  customPoseBtn.onclick=()=>{const v=customPoseIn.value.trim();if(!v){exprStatus.textContent='Nhập mô tả biểu cảm / tư thế / bối cảnh trước đã.';return;}runRefGen(v.length>24?v.slice(0,24)+'…':v,v,'custom');};
  allGenBtns.push(customPoseBtn);
  const customPoseRow=el('div',{style:'display:grid;gap:6px;margin:4px 0'},outpaintBtn,customPoseIn,customPoseBtn);
  const initPos=(extra.imgPos&&typeof extra.imgPos==='object')?extra.imgPos:{x:50,y:15,z:1};
  let nPos={x:Number.isFinite(+initPos.x)?+initPos.x:50,y:Number.isFinite(+initPos.y)?+initPos.y:15,z:Number.isFinite(+initPos.z)?+initPos.z:1};
  const nPrev=el('div',{style:'display:flex;align-items:center;gap:10px;margin:4px 0;flex-wrap:wrap'});
  const cropBox=el('div',{style:'display:grid;gap:5px;margin:4px 0 8px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12)'});
  const applyCropStyle=(im)=>{
   if(!im)return;
   im.style.objectPosition=`${nPos.x}% ${nPos.y}%`;
   im.style.transformOrigin=`${nPos.x}% ${nPos.y}%`;
   im.style.transform=`scale(${nPos.z})`;
  };
  let circImg=null;
  const mkSlider=(lbl,min,max,step,val,unit,onInp)=>{
   const vEl=el('span',{style:'font-size:11px;opacity:.82;min-width:40px;text-align:right',textContent:(step<1?Number(val).toFixed(2):Math.round(val))+unit});
   const rng=el('input',{type:'range',min:String(min),max:String(max),step:String(step),value:String(val),style:'flex:1;accent-color:var(--accent,#60a5fa)'});
   rng.oninput=()=>{const v=parseFloat(rng.value);vEl.textContent=(step<1?v.toFixed(2):Math.round(v))+unit;onInp(v);applyCropStyle(circImg);};
   return {row:el('div',{style:'display:flex;align-items:center;gap:8px;font-size:12px'},el('span',{style:'min-width:62px',textContent:lbl}),rng,vEl),rng,vEl};
  };
  const sX=mkSlider('Ngang (X)',0,100,1,nPos.x,'%',v=>{nPos.x=v});
  const sY=mkSlider('Dọc (Y)',0,100,1,nPos.y,'%',v=>{nPos.y=v});
  const sZ=mkSlider('Phóng to',1,2.5,0.05,nPos.z,'×',v=>{nPos.z=v});
  const resetCrop=btn('↺ Đặt lại',()=>{
   nPos={x:50,y:15,z:1};
   sX.rng.value='50';sX.vEl.textContent='50%';
   sY.rng.value='15';sY.vEl.textContent='15%';
   sZ.rng.value='1';sZ.vEl.textContent='1.00×';
   applyCropStyle(circImg);
  });
  resetCrop.style.cssText='font-size:11px;padding:3px 9px;justify-self:end';
  cropBox.append(
   el('div',{style:'display:flex;align-items:center;justify-content:space-between;font-size:11.5px;opacity:.85'},
    el('span',{textContent:'🎯 Căn chỉnh khung mặt avatar (Điện thoại)'}),
    resetCrop),
   sX.row,sY.row,sZ.row
  );
  const paintNImg=()=>{
   nPrev.replaceChildren();
   circImg=null;
   if(nImg){
    const _mp=el('img',{src:nImg,style:'width:54px;height:72px;object-fit:cover;border-radius:10px;border:1px solid #ffffff30;cursor:zoom-in',title:'Chạm để phóng to'});_mp.onclick=()=>{if(typeof window.openCharLightbox==='function')window.openCharLightbox(nImg,(nmIn[1].value||oldName||'Ảnh đại diện'));};nPrev.append(_mp);
    const cWrap=el('span',{style:'width:54px;height:54px;border-radius:50%;overflow:hidden;border:2px solid var(--accent,#60a5fa);display:inline-flex;flex:none;background:#0f172a',title:'Xem trước avatar tròn'});
    circImg=el('img',{src:nImg,style:'width:100%;height:100%;object-fit:cover;display:block'});
    applyCropStyle(circImg);
    cWrap.append(circImg);
    nPrev.append(cWrap);
    nPrev.append(btn('Xóa ảnh',()=>{nImg='';paintNImg()}));
    cropBox.hidden=false;
   }else{
    nPrev.append(el('div',{style:'width:68px;height:90px;border-radius:12px;border:1px dashed #ffffff35;display:grid;place-items:center;font-size:10px;color:#9a9aa3;text-align:center',textContent:'Chưa có ảnh'}));
    cropBox.hidden=true;
   }
  };
  paintNImg();
  const nFile=el('input',{type:'file',accept:'image/*'});
  nFile.onchange=async()=>{const f=nFile.files&&nFile.files[0];if(!f)return;try{nImg=await shrink(f);paintNImg()}catch{toast('Không đọc được ảnh này.')}};
  const nStyle=el('select',{});
  IMG_STYLES.forEach(st=>nStyle.add(new Option(st.label,st.id,false,st.id===(opt.imgStyle||'porcelain'))));
  const nGenSt=el('p',{className:'cc-hint',textContent:'Ảnh chân dung NPC sẽ tự đính kèm khi bạn bấm 🎨 Tạo ảnh cảnh.'});
  const nGenBtn=btn('✨ Vẽ chân dung NPC',async()=>{
   const dtxt=[nmIn[1].value.trim(),lookIn[1].value.trim(),bioIn[1].value.trim()].filter(Boolean).join('. ');
   if(!lookIn[1].value.trim()){nGenSt.textContent='Hãy nhập mô tả vào ô "Ngoại hình" trước.';return}
   nGenBtn.disabled=true;nGenBtn.textContent='Đang vẽ…';nGenSt.textContent='Đang tạo chân dung NPC bằng Gemini…';
   try{
    const stObj=IMG_STYLES.find(x=>x.id===nStyle.value)||IMG_STYLES[0];
    nImg=await generatePersonaPortrait(dtxt,stObj);
    paintNImg();nGenSt.textContent='✅ Đã vẽ xong! Bấm Lưu hồ sơ để giữ ảnh.';
   }catch(e){nGenSt.textContent='Không tạo được ảnh: '+e.message}
   finally{nGenBtn.disabled=false;nGenBtn.textContent='✨ Vẽ chân dung NPC'}
  });
  const formScroll=el('div',{style:'display:grid;gap:8px;max-height:54vh;overflow:auto;padding-right:4px;margin-bottom:8px'},
   el('label',{},'Chân dung nhân vật / NPC',nPrev),
   cropBox,
   el('label',{},'Tải ảnh đại diện chính từ máy',nFile),
   el('label',{},'Bộ ảnh bổ sung (chọn nhiều ảnh để hiện ngẫu nhiên giữa chat)',multiFile),
   galleryWrap,
   el('label',{},'🎭 Tạo biểu cảm khác từ ảnh gốc (ngang 16:9)',exprWrap),
   el('label',{},'🧍 Tạo tư thế khác từ ảnh gốc (ngang 16:9)',poseWrap),
   el('label',{},'🌆 Đổi bối cảnh khác từ ảnh gốc (ngang 16:9)',bgWrap),
   el('label',{},'✍️ Tự mô tả biểu cảm, tư thế & bối cảnh (không giới hạn từ)',customPoseRow,exprStatus),
   badgeRoleIn[0],badgeTraitsIn[0],
   el('label',{},'Phong cách vẽ AI',nStyle),
   nGenBtn,nGenSt,
   nmIn[0],lookIn[0],bioIn[0],bgIn[0],spIn[0],relIn[0],affIn[0],noteIn[0]);
  const saveB=btn('Lưu hồ sơ',()=>{
   const finalName=nmIn[1].value.trim();
   if(!finalName)return toast('Hãy nhập tên nhân vật.');
   const fk=normNpcName(finalName)||finalName.toLowerCase();
   const ap=getProfilesMap();
   if(!ap[cid])ap[cid]={};
   const rec={
    look:lookIn[1].value.trim(),
    bio:bioIn[1].value.trim(),
    bg:bgIn[1].value.trim(),
    speech:spIn[1].value.trim(),
    rel:relIn[1].value.trim(),
    affinity:affIn[1].value.trim(),
    note:noteIn[1].value.trim(),
    img:nImg,
    imgs:extraImgs,
    badgeRole:badgeRoleIn[1].value.trim(),
    badgeTraits:badgeTraitsIn[1].value.trim(),
    imgPos:{x:Math.round(nPos.x),y:Math.round(nPos.y),z:Number(nPos.z.toFixed(2))}
   };
   if(!isNew&&oldKey&&oldKey!==fk)delete ap[cid][oldKey];
   ap[cid][fk]=rec;
   save('charProfiles',ap);
   if(!isMainBot){
    const rw=rpWorld();
    let idx=(!isNew&&oldName)?rpFindCharacter(rw,oldName):-1;
    if(idx<0)idx=rpFindCharacter(rw,finalName);
    if(idx>=0){
     rw.characters[idx].name=finalName;
     rw.characters[idx].look=rec.look;
     rw.characters[idx].bio=rec.bio;
     rw.characters[idx].bg=rec.bg;
     rw.characters[idx].speech=rec.speech;
     rw.characters[idx].img=rec.img||'';
    }else{
     rw.characters.push({name:finalName,look:rec.look,bio:rec.bio,bg:rec.bg,speech:rec.speech,img:rec.img||'',status:ch.status||'active'});
    }
    saveRpWorld(rw);
   }
   toast('Đã lưu hồ sơ: '+finalName);
   openProfiles();
  });
  const acts=[saveB];
  if(!isNew&&!isMainBot){
   acts.push(btn('🗑 Xóa',async()=>{
    if(!await confirmBox('Xóa hồ sơ "'+(oldName||'nhân vật này')+'"?'))return;
    const ap=getProfilesMap();
    if(ap[cid])delete ap[cid][oldKey];
    save('charProfiles',ap);
    const rw=rpWorld();
    const idx=rpFindCharacter(rw,oldName);
    if(idx>=0){rw.characters.splice(idx,1);saveRpWorld(rw)}
    toast('Đã xóa hồ sơ '+oldName);
    openProfiles();
   }));
  }
  acts.push(btn('Quay lại',()=>openProfiles()));
  dialog(isNew?'Thêm nhân vật / NPC':'Hồ sơ: '+oldName,
   formScroll,
   el('div',{style:'display:flex;gap:8px;flex-wrap:wrap'},...acts));
 };

 const scanBtn=btn('✨ Tự tách từ mô tả/chat',async()=>{
  if(!hasAI()){statusP.textContent='Chưa nhập API key — mở Quản lý API để dán key Gemini.';return}
  scanBtn.disabled=true;scanBtn.textContent='Đang quét…';
  statusP.textContent='Đang nhờ AI trích xuất danh sách nhân vật (ngoại hình, tính cách, gia thế)…';
  try{
   const srcChat=(hist[cid]||[]).slice(-20).filter(m=>m&&m.role!=='ui').map(m=>(m.role==='user'?'Người chơi: ':'AI: ')+String(m.content||'').replace(/<image>[\s\S]*?<\/image>/gi,'').slice(0,800)).join('\n');
   const srcDoc=['Tên bot: '+(cur.name||''),'Bối cảnh: '+(cur.context||''),'Mô tả chính: '+(cur.bio||''),'Tài liệu đầy đủ: '+String(cur.brief||'').slice(0,9000),'Hội thoại gần nhất:\n'+srcChat].filter(Boolean).join('\n\n');
   const prompt='Hãy đọc thông tin nhập vai sau và liệt kê TẤT CẢ nhân vật chính/phụ/nữ chính/NPC được nhắc đến (KHÔNG gộp nhiều người vào 1 mục, KHÔNG liệt kê người chơi/hệ thống vô danh nếu không phải nhân vật). Với mỗi người, trích xuất chính xác hoặc suy luận hợp lý gọn nhẹ từ bối cảnh (ghi rõ "Chưa rõ" nếu tài liệu không nhắc):\n- name: tên nhân vật\n- look: ngoại hình\n- bio: tính cách và vai trò\n- bg: gia thế / xuất thân\n- speech: cách nói\n- rel: quan hệ hiện tại với người chơi\n\nChỉ trả về JSON hợp lệ theo dạng: {"characters":[{"name":"","look":"","bio":"","bg":"","speech":"","rel":""}]}\n\nTÀI LIỆU:\n'+srcDoc;
   const t=await chat([{role:'user',content:prompt}],4000);
   const j=parseJsonObj(t);
   const list=Array.isArray(j.characters)?j.characters:(Array.isArray(j)?j:[]);
   if(!list.length)throw Error('Không tìm thấy nhân vật nào để tách.');
   const rw=rpWorld();
   const ap=getProfilesMap();if(!ap[cid])ap[cid]={};
   let added=0;
   for(const raw of list){
    const name=String(raw.name||'').trim();if(!name)continue;
    const fk=normNpcName(name)||name.toLowerCase();
    const prev=ap[cid][fk]||{};
    ap[cid][fk]={
     look:String(raw.look||prev.look||'').trim(),
     bio:String(raw.bio||prev.bio||'').trim(),
     bg:String(raw.bg||prev.bg||'').trim(),
     speech:String(raw.speech||prev.speech||'').trim(),
     rel:String(raw.rel||prev.rel||'').trim(),
     affinity:prev.affinity||'',
     note:prev.note||''
    };
    const idx=rpFindCharacter(rw,name);
    if(idx<0){
     rw.characters.push({name,look:ap[cid][fk].look,bio:ap[cid][fk].bio,bg:ap[cid][fk].bg,speech:ap[cid][fk].speech,status:'active'});
     added++;
    }else{
     if(!rw.characters[idx].look&&ap[cid][fk].look)rw.characters[idx].look=ap[cid][fk].look;
     if(!rw.characters[idx].bio&&ap[cid][fk].bio)rw.characters[idx].bio=ap[cid][fk].bio;
     if(!rw.characters[idx].bg&&ap[cid][fk].bg)rw.characters[idx].bg=ap[cid][fk].bg;
     if(!rw.characters[idx].speech&&ap[cid][fk].speech)rw.characters[idx].speech=ap[cid][fk].speech;
    }
   }
   save('charProfiles',ap);
   saveRpWorld(rw);
   toast('Đã tách và cập nhật '+list.length+' hồ sơ nhân vật (+'+added+' NPC mới)!');
   openProfiles();
  }catch(e){
   statusP.textContent='Chưa tách được: '+e.message;
  }finally{
   scanBtn.disabled=false;scanBtn.textContent='✨ Tự tách từ mô tả/chat';
  }
 });

 const addBtn=btn('＋ Thêm nhân vật',()=>openEditProfile({name:'',look:'',bio:'',bg:'',speech:'',status:'active'},true));

 merged.forEach(ch=>{
  const key=normNpcName(ch.name)||ch.name.toLowerCase();
  const extra=pMap[key]||{};
  const look=extra.look||ch.look||'';
  const bio=extra.bio||ch.bio||'';
  const bg=extra.bg||ch.bg||'';
  const speech=extra.speech||ch.speech||'';
  const b=statusBadge(ch.status);
  const card=el('div',{style:'padding:12px;border-radius:14px;border:1px solid #ffffff22;background:rgba(255,255,255,.04);display:grid;gap:6px'});
  const top=el('div',{style:'display:flex;align-items:center;gap:10px'});
  const _cImg=extra.img||ch.img||'';top.append(_cImg?el('img',{src:_cImg,style:'width:46px;height:46px;object-fit:cover;border-radius:12px;flex-shrink:0'}):el('div',{style:'width:46px;height:46px;border-radius:12px;background:#3a2f52;display:grid;place-items:center;font-size:18px;flex-shrink:0',textContent:'◉'}));
  const titleCol=el('div',{style:'flex:1;min-width:0'});
  titleCol.append(el('div',{style:'font-weight:700;font-size:15px',textContent:ch.name}));
  const tagRow=el('div',{style:'display:flex;gap:6px;flex-wrap:wrap;margin-top:2px'});
  tagRow.append(el('span',{textContent:b.txt,style:'font-size:11px;padding:2px 8px;border-radius:99px;background:'+b.bg+';color:'+b.fg}));
  if(ch.source)tagRow.append(el('span',{textContent:ch.source,style:'font-size:11px;padding:2px 8px;border-radius:99px;background:#ffffff14;color:#d6d0e6'}));
  if(extra.rel)tagRow.append(el('span',{textContent:extra.rel,style:'font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(201,165,255,.22);color:#e6d6ff'}));
  titleCol.append(tagRow);
  top.append(titleCol);
  card.append(top);
  if(look)card.append(el('div',{style:'font-size:12.5px;line-height:1.45',textContent:'Ngoại hình: '+look}));
  if(bio)card.append(el('div',{style:'font-size:12.5px;line-height:1.45;opacity:.92',textContent:'Tính cách / vai trò: '+bio}));
  if(bg)card.append(el('div',{style:'font-size:12.5px;line-height:1.45;color:#f0dcb0',textContent:'Gia thế: '+bg}));
  if(speech)card.append(el('div',{style:'font-size:12.5px;line-height:1.45;opacity:.85',textContent:'Cách nói: '+speech}));
  if(extra.affinity||extra.note){
   const box=el('div',{style:'padding:7px 9px;border-radius:10px;background:rgba(185,154,244,.12);font-size:12px;line-height:1.4'});
   box.textContent=[extra.affinity?'Thiện cảm: '+extra.affinity:'',extra.note?'Ghi chú: '+extra.note:''].filter(Boolean).join(' · ');
   card.append(box);
  }
  const edBtn=btn('✎ Sửa hồ sơ & quan hệ',()=>openEditProfile(ch,false));
  edBtn.style.cssText='justify-self:start;padding:6px 10px;font-size:12px';
  card.append(edBtn);
  wrap.append(card);
 });
 if(!merged.length)wrap.append(el('p',{className:'cc-hint',textContent:'Chưa có hồ sơ nhân vật hay NPC nào.'}));

 dialog('Hồ sơ Nhân vật & NPC ('+merged.length+')',
  statusP,
  el('div',{style:'display:flex;gap:8px;flex-wrap:wrap;margin:6px 0'},scanBtn,addBtn,btn('✦ Quản lý NPC',openWorldManager)),
  wrap);
}

/* ===== ALBUM ẢNH KỶ NIỆM ===== */
function openAlbum(){
 if(!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
 const cid=cur.id;
 const items=[];
 if(cur.img)items.push({src:cur.img,label:'Ảnh bìa · '+cur.name,kind:'cover'});
 if(me&&me.img)items.push({src:me.img,label:'Persona · '+(me.name||'Bạn'),kind:'persona'});
 const h=hist[cid]||[];
 h.forEach((m,mi)=>{
  if(!m||typeof m.content!=='string')return;
  const re=/<image>((?:data:image\/(?:png|jpeg|webp);base64,|idb:\/\/m_)[^<]+)<\/image>/gi;
  let match;
  while((match=re.exec(m.content))!==null){
   items.push({src:match[1],label:'Tin #'+(mi+1)+' · Ảnh trong truyện',kind:'chat',msgIdx:mi});
  }
 });
 const grid=el('div',{style:'display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:10px;max-height:58vh;overflow:auto;margin:8px 0'});
 if(!items.length){
  grid.append(el('p',{className:'cc-hint',style:'grid-column:1/-1',textContent:'Chưa có ảnh nào trong album. Hãy bấm nút "🎨 Tạo ảnh" trong cuộc trò chuyện để lưu kỷ niệm nhé.'}));
 }else{
  items.forEach(it=>{
   const card=el('div',{style:'border-radius:12px;overflow:hidden;border:1px solid #ffffff22;background:#1b1526;cursor:pointer;display:flex;flex-direction:column'});
   const isIdbRef=it.src.startsWith('idb://');
   const initSrc=isIdbRef?(typeof window.chocoIdbPeek==='function'?window.chocoIdbPeek(it.src):''):it.src;
   const im=el('img',{src:initSrc||'',style:'width:100%;aspect-ratio:3/4;object-fit:cover;display:block;background:rgba(255,255,255,.06)'});
   if(isIdbRef&&!initSrc&&typeof window.chocoIdbGet==='function'){window.chocoIdbGet(it.src).then(d=>{if(d)im.src=d})}
   const cap=el('div',{style:'padding:5px 7px;font-size:11px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis',textContent:it.label});
   card.append(im,cap);
   card.onclick=async()=>{
    const fullSrc=isIdbRef&&typeof window.chocoIdbGet==='function'?(await window.chocoIdbGet(it.src))||'':it.src;
    const big=el('img',{src:fullSrc,style:'width:100%;max-height:62vh;object-fit:contain;border-radius:12px;background:#110d1a'});
    const acts=[btn('Đặt làm ảnh bìa',()=>{
     if(!fullSrc)return toast('Không tải được dữ liệu ảnh.');
     cur.img=fullSrc;
     const list=load('chars',[]);
     const idx=list.findIndex(x=>x.id===cur.id);
     if(idx>=0){list[idx].img=fullSrc;save('chars',list);}
     toast('Đã đặt ảnh này làm ảnh bìa cho '+cur.name+'!');
     openAlbum();
    })];
    if(it.kind==='chat'){
     acts.push(btn('🗑 Xóa khỏi chat',async()=>{
      if(!await confirmBox('Xóa ảnh minh họa này khỏi tin nhắn #'+(it.msgIdx+1)+'?'))return;
      const hm=hist[cid][it.msgIdx];
      if(hm&&typeof hm.content==='string'){
       hm.content=hm.content.replace('<image>'+it.src+'</image>','').trim();
       if(isIdbRef&&typeof window.chocoIdbDelete==='function')window.chocoIdbDelete(it.src);
       keep('hist',hist);show();
      }
      openAlbum();
     }));
    }
    acts.push(btn('Quay lại Album',()=>openAlbum()));
    dialog(it.label,big,el('div',{style:'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px'},...acts));
   };
   grid.append(card);
  });
 }
 dialog('Album ảnh — '+cur.name+' ('+items.length+')',
  el('p',{className:'cc-hint',textContent:'Gom toàn bộ ảnh AI đã vẽ trong cuộc trò chuyện, ảnh bìa và chân dung Persona. Chạm vào ảnh để phóng to hoặc đặt làm ảnh bìa.'}),
  grid);
}
