(()=>{
 function _sbKey(cid){return 'statusBoard_'+cid;}
 function _sbEmpty(){
  return {location:'',time:'',weather:'',outfit:'',condition:'',energy:100,mood:'',task:'',upcoming:'',items:[],present:[],autoInject:true,updatedAt:0};
 }
 function _sbLoad(cid){
  if(typeof opt==='undefined'||!cid)return _sbEmpty();
  const raw=opt[_sbKey(cid)];
  if(!raw||typeof raw!=='object')return _sbEmpty();
  return Object.assign(_sbEmpty(),raw,{
   energy:Math.max(0,Math.min(100,Number.isFinite(Number(raw.energy))?Number(raw.energy):100)),
   items:Array.isArray(raw.items)?raw.items.filter(x=>typeof x==='string'&&x.trim()):[],
   present:Array.isArray(raw.present)?raw.present.filter(x=>x&&typeof x.name==='string'&&x.name.trim()):[]
  });
 }
 function _sbSave(cid,data){
  if(typeof opt==='undefined'||!cid)return;
  data.updatedAt=Date.now();
  opt[_sbKey(cid)]=data;
  if(typeof save==='function')save('opt',opt);
 }
 function _sbSeedFromLatest(cid,sb){
  const list=(typeof hist!=='undefined'&&hist[cid])||[];
  for(let i=list.length-1;i>=0;i--){
   if(list[i].role!=='assistant')continue;
   const txt=String(list[i].content||'');
   const sm=txt.match(/<scene>([\s\S]*?)<\/scene>/i);
   if(sm){
    sm[1].split('\n').forEach(ln=>{
     const kv=ln.match(/^([^:]+):\s*(.+)$/);if(!kv)return;
     const k=kv[1].trim().toLowerCase(),v=kv[2].trim();
     if(!sb.location&&/địa điểm|nơi|vị trí|location/.test(k))sb.location=v;
     if(!sb.time&&/thời gian|giờ|buổi|time/.test(k))sb.time=v;
     if(!sb.weather&&/thời tiết|không khí|weather/.test(k))sb.weather=v;
     if(!sb.mood&&/tâm trạng|cảm xúc|mood/.test(k))sb.mood=v;
    });
   }
   const st=txt.match(/<status>([\s\S]*?)<\/status>/i);
   if(st){
    st[1].split('\n').forEach(ln=>{
     const kv=ln.match(/^([^:]+):\s*(.+)$/);if(!kv)return;
     const k=kv[1].trim().toLowerCase(),v=kv[2].trim();
     if(!sb.location&&/địa điểm|nơi|vị trí/.test(k))sb.location=v;
     if(!sb.time&&/thời gian|giờ|buổi/.test(k))sb.time=v;
     if(/hp|thể lực|năng lượng|sức/.test(k)){
      const nm=v.match(/(\d{1,3})/);if(nm)sb.energy=Math.max(0,Math.min(100,parseInt(nm[1],10)));
     }
    });
   }
   if(sb.location||sb.time||sb.weather)break;
  }
  return sb;
 }
 function _sbParseJson(raw){
  const s=String(raw||'').replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
  try{return JSON.parse(s);}catch(e){}
  const i=s.indexOf('{'),j=s.lastIndexOf('}');
  if(i>=0&&j>i){try{return JSON.parse(s.slice(i,j+1));}catch(e){}}
  return null;
 }
 function _sbHasData(sb){
  return !!(sb.location||sb.time||sb.weather||sb.outfit||sb.condition||sb.mood||sb.task||sb.upcoming||sb.items.length||sb.present.length);
 }
 function _sbAvatarEl(name){
  const av=el('div',{className:'sb-npc-av'});
  let src='';
  try{
   if(typeof findProfileImgByName==='function')src=findProfileImgByName(name)||'';
   if(!src&&typeof cur!=='undefined'&&cur&&typeof load==='function'){
    const map=(load('charProfiles',{})||{})[cur.id]||{};
    const nk=String(name||'').toLowerCase().replace(/\s+/g,' ').trim();
    for(const k of Object.keys(map)){
     const v=map[k];if(!v||!v.img)continue;
     const kn=String(v.name||k).toLowerCase().trim();
     if(kn===nk||kn.includes(nk)||nk.includes(kn)){src=v.img;break;}
    }
   }
  }catch(e){}
  if(src){
   const im=document.createElement('img');im.src=src;im.alt=name;av.append(im);
  }else{
   av.textContent=(String(name||'?').trim()[0]||'?').toUpperCase();
  }
  return av;
 }
 window.getStatusBoardReminder=function(cid){
  const sb=_sbLoad(cid);
  if(sb.autoInject===false||!_sbHasData(sb))return '';
  const lines=[];
  if(sb.location)lines.push('Địa điểm: '+sb.location);
  if(sb.time)lines.push('Thời gian: '+sb.time);
  if(sb.weather)lines.push('Thời tiết/Không khí: '+sb.weather);
  lines.push('Thể lực người chơi: '+sb.energy+'/100');
  if(sb.outfit)lines.push('Trang phục: '+sb.outfit);
  if(sb.condition)lines.push('Thể trạng: '+sb.condition);
  if(sb.mood)lines.push('Tâm trạng: '+sb.mood);
  if(sb.task)lines.push('Nhiệm vụ đang làm: '+sb.task);
  if(sb.upcoming)lines.push('Sắp tới: '+sb.upcoming);
  if(sb.items.length)lines.push('Vật phẩm mang theo: '+sb.items.join(', '));
  if(sb.present.length)lines.push('Nhân vật đang có mặt: '+sb.present.map(p=>p.name+(p.mood?' ['+p.mood+']':'')).join(', '));
  return '[TRẠNG THÁI HIỆN TẠI — GIỮ NHẤT QUÁN ĐỊA ĐIỂM, GIỜ GIẤC, TRANG PHỤC & VẬT PHẨM]\n'+lines.join('\n');
 };

 window.openStatusBoard=function(){
  if(typeof cur==='undefined'||!cur)return;
  const cid=cur.id;
  let sb=_sbLoad(cid);
  if(!_sbHasData(sb)){
   sb=_sbSeedFromLatest(cid,sb);
   if(_sbHasData(sb))_sbSave(cid,sb);
  }
  const wrap=el('div',{className:'sb-wrap'});
  const statusEl=el('div',{className:'sb-status',hidden:true});
  const setStatus=(msg,cls='')=>{
   statusEl.hidden=!msg;
   statusEl.className='sb-status'+(cls?' '+cls:'');
   statusEl.textContent=msg||'';
  };
  const bodyBox=el('div',{style:'display:grid;gap:9px'});
  const editWrap=el('div',{className:'sb-edit-form',hidden:true});
  let isEditing=false;

  const aiBtn=el('button',{type:'button',className:'sb-ai-btn',textContent:'✨ AI cập nhật trạng thái từ truyện'});
  aiBtn.onclick=async()=>{
   if(typeof hasAI!=='function'||!hasAI()){setStatus('⚠️ Chưa cấu hình API Gemini trong Cài đặt.','err');return;}
   const list=(typeof hist!=='undefined'&&hist[cid])||[];
   const recent=list.filter(m=>m.role==='user'||m.role==='assistant').slice(-12).map(m=>{
    const who=m.role==='user'?(typeof me!=='undefined'&&me&&me.name||'Người chơi'):'AI/Truyện';
    const c=String(m.content||'').replace(/<choices>[\s\S]*?<\/choices>/gi,'').replace(/\[\[IMG_[^\]]+\]\]/g,'').slice(0,900);
    return who+': '+c;
   }).join('\n---\n');
   if(!recent.trim()){setStatus('⚠️ Chưa có tin nhắn nào để phân tích.','err');return;}
   aiBtn.disabled=true;aiBtn.textContent='⏳ Đang phân tích trạng thái...';
   setStatus('Đang đọc diễn biến gần nhất để cập nhật vị trí, giờ, đồ đạc & nhân vật có mặt...');
   const pName=(typeof me!=='undefined'&&me&&me.name)||'người chơi';
   const prompt='Bạn là hệ thống theo dõi trạng thái (Status Tracker) cho truyện nhập vai.\n'+
    'Truyện: '+(cur.name||'')+'\n'+
    'Nhân vật người chơi: '+pName+'\n'+
    'Bối cảnh tóm tắt: '+String(cur.context||cur.intro||'').slice(0,800)+'\n\n'+
    'TRẠNG THÁI CŨ (giữ lại nếu diễn biến mới không đổi):\n'+JSON.stringify({
     location:sb.location,time:sb.time,weather:sb.weather,outfit:sb.outfit,
     condition:sb.condition,energy:sb.energy,mood:sb.mood,task:sb.task,
     upcoming:sb.upcoming,items:sb.items
    })+'\n\n'+
    'DIỄN BIẾN GẦN NHẤT:\n'+recent+'\n\n'+
    'Hãy trích xuất trạng thái HIỆN TẠI NGAY LÚC NÀY. Chỉ trả về DUY NHẤT JSON hợp lệ (không giải thích, không markdown):\n'+
    '{"location":"địa điểm cụ thể","time":"giờ/buổi","weather":"thời tiết hoặc không khí","outfit":"trang phục của '+pName+' (ngắn gọn)","condition":"thể trạng/tinh thần ngắn gọn","energy":85,"mood":"tâm trạng ngắn gọn","task":"việc/nhiệm vụ đang làm","upcoming":"sự kiện/tiết học sắp tới","items":["tối đa 6 vật phẩm đang mang"],"present":[{"name":"tên NPC đang có mặt trong cảnh","mood":"1-2 từ tâm trạng","note":"ghi chú ngắn dưới 10 từ"}]}';
   try{
    const raw=await chat([{role:'user',content:prompt}],1400);
    const parsed=_sbParseJson(raw);
    if(!parsed||typeof parsed!=='object')throw new Error('Không đọc được JSON trả về.');
    sb={
     ...sb,
     location:String(parsed.location??sb.location??'').trim(),
     time:String(parsed.time??sb.time??'').trim(),
     weather:String(parsed.weather??sb.weather??'').trim(),
     outfit:String(parsed.outfit??sb.outfit??'').trim(),
     condition:String(parsed.condition??sb.condition??'').trim(),
     energy:Math.max(0,Math.min(100,Number.isFinite(Number(parsed.energy))?Math.round(Number(parsed.energy)):sb.energy)),
     mood:String(parsed.mood??sb.mood??'').trim(),
     task:String(parsed.task??sb.task??'').trim(),
     upcoming:String(parsed.upcoming??sb.upcoming??'').trim(),
     items:Array.isArray(parsed.items)?parsed.items.map(x=>String(x||'').trim()).filter(Boolean).slice(0,8):sb.items,
     present:Array.isArray(parsed.present)?parsed.present.filter(p=>p&&p.name).map(p=>({
      name:String(p.name).trim(),
      mood:String(p.mood||'').trim(),
      note:String(p.note||'').trim()
     })).slice(0,8):sb.present
    };
    _sbSave(cid,sb);
    renderBoard();
    setStatus('✅ Đã cập nhật Status từ diễn biến mới nhất!','ok');
   }catch(e){
    setStatus('⚠️ Cập nhật lỗi: '+(e&&e.message||e),'err');
   }finally{
    aiBtn.disabled=false;aiBtn.textContent='✨ AI cập nhật trạng thái từ truyện';
   }
  };

  function buildEditForm(){
   editWrap.replaceChildren();
   const mkIn=(label,val,ta)=>{
    const inp=ta?el('textarea',{rows:2}):el('input',{type:'text'});
    inp.value=val||'';
    return [el('label',{},label,inp),inp];
   };
   const [lLoc,iLoc]=mkIn('Địa điểm',sb.location);
   const [lTime,iTime]=mkIn('Thời gian / Buổi',sb.time);
   const [lWea,iWea]=mkIn('Thời tiết / Không khí',sb.weather);
   const [lOut,iOut]=mkIn('Trang phục',sb.outfit);
   const [lCond,iCond]=mkIn('Thể trạng',sb.condition);
   const [lMood,iMood]=mkIn('Tâm trạng',sb.mood);
   const [lTask,iTask]=mkIn('Nhiệm vụ đang làm',sb.task,true);
   const [lUp,iUp]=mkIn('Sự kiện / Lịch sắp tới',sb.upcoming,true);
   const saveBtn=btn('💾 Lưu thay đổi',()=>{
    sb.location=iLoc.value.trim();sb.time=iTime.value.trim();sb.weather=iWea.value.trim();
    sb.outfit=iOut.value.trim();sb.condition=iCond.value.trim();sb.mood=iMood.value.trim();
    sb.task=iTask.value.trim();sb.upcoming=iUp.value.trim();
    _sbSave(cid,sb);isEditing=false;editWrap.hidden=true;renderBoard();
    setStatus('✅ Đã lưu chỉnh sửa thủ công.','ok');
   });
   saveBtn.style.cssText='background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:0';
   editWrap.append(lLoc,lTime,lWea,lOut,lCond,lMood,lTask,lUp,el('div',{className:'sb-actions'},saveBtn,btn('Hủy',()=>{isEditing=false;editWrap.hidden=true})));
  }

  function renderBoard(){
   bodyBox.replaceChildren();
   const hero=el('div',{className:'sb-hero'},
    el('span',{className:'sb-pill',textContent:'📍 '+(sb.location||'Chưa rõ địa điểm')}),
    el('span',{className:'sb-pill',textContent:'🕐 '+(sb.time||'Chưa rõ giờ')}),
    ...(sb.weather?[el('span',{className:'sb-pill',textContent:'☁ '+sb.weather})]:[])
   );
   const enFill=el('div',{className:'sb-bar-fill'});
   enFill.style.width=sb.energy+'%';
   if(sb.energy<30)enFill.style.background='linear-gradient(90deg,#ef4444,#f97316)';
   else if(sb.energy<60)enFill.style.background='linear-gradient(90deg,#f59e0b,#eab308)';
   const enCard=el('div',{className:'sb-card'},
    el('div',{style:'display:flex;justify-content:space-between;align-items:center'},
     el('span',{className:'sb-label',textContent:'Thể lực / Năng lượng'}),
     el('b',{style:'font-size:12.5px;color:#f8fafc',textContent:sb.energy+'%'})),
    el('div',{className:'sb-bar-row'},
     el('button',{type:'button',className:'sb-mini-btn',textContent:'−10',onclick:()=>{sb.energy=Math.max(0,sb.energy-10);_sbSave(cid,sb);renderBoard()}}),
     el('div',{className:'sb-bar'},enFill),
     el('button',{type:'button',className:'sb-mini-btn',textContent:'+10',onclick:()=>{sb.energy=Math.min(100,sb.energy+10);_sbSave(cid,sb);renderBoard()}})));

   const grid=el('div',{className:'sb-grid2'},
    el('div',{className:'sb-card'},el('span',{className:'sb-label',textContent:'Trang phục'}),el('div',{className:'sb-val',textContent:sb.outfit||'Chưa ghi nhận'})),
    el('div',{className:'sb-card'},el('span',{className:'sb-label',textContent:'Thể trạng / Tâm trạng'}),el('div',{className:'sb-val',textContent:[sb.condition,sb.mood].filter(Boolean).join(' • ')||'Bình thường'})));

   const taskCard=el('div',{className:'sb-card'},
    el('span',{className:'sb-label',textContent:'Nhiệm vụ & Lịch sắp tới'}),
    el('div',{className:'sb-val',textContent:sb.task||'Chưa có nhiệm vụ cụ thể.'}),
    ...(sb.upcoming?[el('div',{style:'font-size:12px;color:#93c5fd',textContent:'▸ Sắp tới: '+sb.upcoming})]:[]));

   const itemsBox=el('div',{className:'sb-items'});
   if(sb.items.length){
    sb.items.forEach((it,idx)=>{
     itemsBox.append(el('span',{className:'sb-item'},it,el('button',{type:'button',textContent:'×',title:'Xóa',onclick:()=>{sb.items.splice(idx,1);_sbSave(cid,sb);renderBoard()}})));
    });
   }else{
    itemsBox.append(el('span',{style:'font-size:12px;color:#64748b',textContent:'Chưa mang vật phẩm nào.'}));
   }
   const itemIn=el('input',{type:'text',placeholder:'Thêm vật phẩm (VD: sổ lịch trình)...'});
   const addItem=()=>{
    const v=itemIn.value.trim();if(!v)return;
    sb.items.push(v);itemIn.value='';_sbSave(cid,sb);renderBoard();
   };
   itemIn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addItem()}});
   const itemsCard=el('div',{className:'sb-card'},
    el('span',{className:'sb-label',textContent:'Vật phẩm đang mang'}),
    itemsBox,
    el('div',{className:'sb-add-row'},itemIn,el('button',{type:'button',className:'sb-mini-btn',textContent:'＋',onclick:addItem})));

   const npcList=el('div',{className:'sb-npc-list'});
   if(sb.present.length){
    sb.present.forEach(p=>{
     npcList.append(el('div',{className:'sb-npc'},
      _sbAvatarEl(p.name),
      el('div',{className:'sb-npc-body'},
       el('div',{className:'sb-npc-top'},
        el('span',{className:'sb-npc-name',textContent:p.name}),
        ...(p.mood?[el('span',{className:'sb-npc-mood',textContent:p.mood})]:[])),
       ...(p.note?[el('div',{className:'sb-npc-note',textContent:p.note})]:[]))));
    });
   }else{
    npcList.append(el('span',{style:'font-size:12px;color:#64748b',textContent:'Bấm "AI cập nhật trạng thái" để nhận diện nhân vật đang có mặt.'}));
   }
   const npcCard=el('div',{className:'sb-card'},
    el('span',{className:'sb-label',textContent:'Nhân vật có mặt trong cảnh ('+sb.present.length+')'}),
    npcList);

   const autoChk=el('input',{type:'checkbox'});
   autoChk.checked=sb.autoInject!==false;
   autoChk.onchange=()=>{sb.autoInject=autoChk.checked;_sbSave(cid,sb);};
   const toggleRow=el('label',{className:'sb-toggle'},autoChk,'Tự nhắc AI giữ đúng Status này mỗi lượt chat');

   const acts=el('div',{className:'sb-actions'},
    btn('✎ Sửa tay',()=>{isEditing=!isEditing;if(isEditing)buildEditForm();editWrap.hidden=!isEditing}),
    btn('↺ Đặt lại',()=>{sb=_sbEmpty();_sbSave(cid,sb);renderBoard();setStatus('Đã đặt lại bảng Status.','ok')}));

   bodyBox.append(hero,enCard,grid,taskCard,itemsCard,npcCard,toggleRow,acts);
  }

  renderBoard();
  wrap.append(aiBtn,statusEl,bodyBox,editWrap);
  const pName=(typeof me!=='undefined'&&me&&me.name)||'Người chơi';
  dialog('📊 Status — '+pName,wrap);
 };
})();
