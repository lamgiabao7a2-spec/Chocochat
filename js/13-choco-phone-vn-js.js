(function(){
 async function phoneAi(prompt,maxTok){
  const msgs=[{role:'user',content:prompt}];
  try{
   if(typeof chat==='function'){
    const r=await chat(msgs,maxTok||360);
    if(r&&String(r).trim())return String(r).trim();
   }
  }catch(e){}
  if(typeof auxChat==='function'){
   const r=await auxChat('chat',msgs,maxTok||360);
   if(r&&String(r).trim())return String(r).trim();
  }
  throw new Error('Không nhận được phản hồi từ Gemini (hãy kiểm tra API key trong ⚙ API).');
 }
 function latestSceneTime(){
  if(typeof hist==='undefined'||!cur)return '08:30';
  const arr=hist[cur.id]||[];
  for(let i=arr.length-1;i>=0;i--){
   if(arr[i].role!=='assistant')continue;
   const m=String(arr[i].content||'').match(/Thời gian\s*:\s*([^\n<]+)/i);
   if(m){
    const t=m[1].trim();
    const hm=t.match(/(\d{1,2}:\d{2})/);
    return hm?hm[1]:t.slice(0,18);
   }
  }
  return '08:30';
 }
 function recentStoryCtx(limit=12){
  const arr=(hist[cur.id]||[]).slice(-limit);
  return arr.map(m=>(m.role==='user'?(typeof me!=='undefined'&&me&&me.name?me.name:'Người chơi')+': ':'Truyện: ')+String(m.content||'').replace(/<image>[\s\S]*?<\/image>/gi,'').replace(/\([^)]*Minh họa cảnh hiện tại\)/gi,'').trim().slice(0,480)).join('\n');
 }
 function worldMemoryCtx(){
  const parts=[];
  if(cur&&cur.bio)parts.push('Bối cảnh truyện: '+String(cur.bio).slice(0,700));
  if(typeof memoryPrompt==='function'){
   const mp=String(memoryPrompt(cur.id)||'').trim();
   if(mp)parts.push(mp.slice(0,1100));
  }
  const addr=opt['address_'+cur.id]||'';
  if(addr)parts.push('Quy tắc xưng hô: '+addr);
  return parts.join('\n');
 }
 function getHiddenSet(){
  return new Set(Array.isArray(opt['phoneHidden_'+cur.id])?opt['phoneHidden_'+cur.id]:[]);
 }
 function getPhoneContacts(includeHidden){
  const hidden=getHiddenSet();
  const map=new Map();
  const skip=/^(thời gian|thời tiết|địa điểm|bầu không khí|nhân vật có mặt|trang phục|âm thanh|tâm trạng|khoảng cách|ánh sáng|mục tiêu|hành động|hệ thống|thiện cảm|ghi chú|dẫn truyện|người chơi|tôi|bạn|nhắc nhở|lưu ý|tóm tắt|chương|mạng xã hội|tin nhắn|nhiệm vụ|vật phẩm|hp|tiền|năng lượng|bối cảnh|luật)/i;
  const add=(name,info,isManual)=>{
   const n=String(name||'').replace(/^[•\-*\s]+|\s*[:：].*$/g,'').trim();
   if(!n||n.length<2||n.length>30||skip.test(n)||/\d{2}:\d{2}/.test(n))return;
   if(!includeHidden&&hidden.has(n))return;
   if(map.has(n)){
    const curC=map.get(n);
    if(info){
     ['img','bio','bg','look','speech','rel','affinity','note'].forEach(k=>{if(info[k]&&!curC[k])curC[k]=info[k]});
    }
    if(isManual)curC.manual=true;
    return;
   }
   map.set(n,{
    name:n,
    img:(info&&info.img)||'',
    bio:(info&&info.bio)||'',
    bg:(info&&info.bg)||'',
    look:(info&&info.look)||'',
    speech:(info&&info.speech)||'',
    rel:(info&&info.rel)||'',
    affinity:(info&&info.affinity)||'',
    note:(info&&info.note)||'',
    manual:!!isManual
   });
  };
  const normKey=(s)=>typeof normNpcName==='function'?normNpcName(s):String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
  const cpAll=(typeof getProfilesMap==='function'?getProfilesMap():(typeof load==='function'?load('charProfiles',{}):{}))||{};
  const cp=(cur&&cur.id&&cpAll[cur.id]&&typeof cpAll[cur.id]==='object')?cpAll[cur.id]:{};
  if(typeof parseCast==='function')parseCast(cur.cast).forEach(x=>add(x.name,{bio:x.note||''},false));
  if(typeof rpWorld==='function'){
   const rw=rpWorld();
   if(rw&&Array.isArray(rw.characters))rw.characters.forEach(x=>add(x.name,{bio:x.note||x.role||''},false));
  }
  const manual=Array.isArray(opt['phoneExtra_'+cur.id])?opt['phoneExtra_'+cur.id]:[];
  manual.forEach(x=>typeof x==='string'?add(x,{},true):add(x.name,{bio:x.bio||''},true));
  const h=hist[cur.id]||[];
  const pName=String((typeof me!=='undefined'&&me&&me.name)||'').toLowerCase();
  h.slice(-60).forEach(m=>{
   if(!m||m.role!=='assistant'||typeof m.content!=='string')return;
   const clean=m.content.replace(/<scene>[\s\S]*?<\/scene>/gi,'').replace(/<status>[\s\S]*?<\/status>/gi,'');
   const re=/(?:^|\n)\s*\*{0,2}([\p{L}][\p{L}\s]{1,26})\*{0,2}\s*[:：]\s*["“]/gu;
   let mt;
   while((mt=re.exec(clean))!==null){
    const nm=mt[1].trim();
    if(pName&&nm.toLowerCase()===pName)continue;
    add(nm,{},false);
   }
   const re2=/(?:^|\n)\s*[-•*]\s*([\p{L}][\p{L}\s]{1,26})\s*[:：]\s*[+-]\d+/gu;
   while((mt=re2.exec(clean))!==null){
    const nm=mt[1].trim();
    if(pName&&nm.toLowerCase()===pName)continue;
    add(nm,{},false);
   }
  });
  if(!map.size&&!hidden.has(cur.name))add(cur.name,{img:cur.img||'',bio:cur.bio||''},false);
  // Sync avatar & profile fields from charProfiles (keyed by normNpcName)
  for(const c of map.values()){
   const nk=normKey(c.name);
   let p=cp[nk];
   if(!p){
    for(const [k,v] of Object.entries(cp)){
     const kn=normKey(k);
     if(v&&kn&&(kn===nk||kn.includes(nk)||nk.includes(kn))){p=v;break;}
    }
   }
   if(p){
    const pImg=p.img||p.avatar||p.portrait||'';
    if(pImg&&!c.img)c.img=pImg;
    if(p.imgPos&&typeof p.imgPos==='object')c.imgPos=p.imgPos;
    ['bio','bg','look','speech','rel','affinity','note'].forEach(k=>{if(p[k]&&!c[k])c[k]=p[k]});
   }
   if(!c.img&&cur&&cur.img&&normKey(cur.name)===nk)c.img=cur.img;
  }
  return [...map.values()];
 }
 function describeContactFull(c){
  const bits=[`Tên: ${c.name}`];
  if(c.bio)bits.push(`Tính cách/Vai trò: ${c.bio}`);
  if(c.bg)bits.push(`Gia thế: ${c.bg}`);
  if(c.speech)bits.push(`Cách nói: ${c.speech}`);
  if(c.rel)bits.push(`Quan hệ hiện tại với người chơi: ${c.rel}`);
  if(c.affinity!==''&&c.affinity!==undefined)bits.push(`Điểm thiện cảm: ${c.affinity}`);
  if(c.note)bits.push(`Ghi chú thêm: ${c.note}`);
  return bits.join(' | ');
 }
 function findProfileImgByName(name){
  const raw=String(name||'').trim();
  if(!raw)return '';
  const target=raw.toLowerCase();
  const norm=(s)=>typeof normNpcName==='function'?normNpcName(s):String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
  const tNorm=norm(raw);
  const cpAll=(typeof getProfilesMap==='function'?getProfilesMap():(typeof load==='function'?load('charProfiles',{}):{}))||{};
  const cp=(cur&&cur.id&&cpAll[cur.id]&&typeof cpAll[cur.id]==='object')?cpAll[cur.id]:{};
  const getImg=(p)=>(p&&(p.img||p.avatar||p.portrait))||'';
  if(cp[tNorm]&&getImg(cp[tNorm]))return getImg(cp[tNorm]);
  for(const [k,p] of Object.entries(cp)){
   const im=getImg(p);if(!im)continue;
   if(k.trim().toLowerCase()===target||norm(k)===tNorm)return im;
  }
  for(const [k,p] of Object.entries(cp)){
   const im=getImg(p);if(!im)continue;
   const kn=norm(k);
   if(kn&&tNorm&&(kn.includes(tNorm)||tNorm.includes(kn)))return im;
  }
  if(typeof rpWorld==='function'){
   const rw=rpWorld();
   if(rw&&Array.isArray(rw.characters)){
    const hit=rw.characters.find(x=>x&&getImg(x)&&(norm(x.name)===tNorm||norm(x.name).includes(tNorm)||tNorm.includes(norm(x.name))));
    if(hit)return getImg(hit);
   }
  }
  if(cur&&cur.name&&(cur.name.trim().toLowerCase()===target||norm(cur.name)===tNorm)&&cur.img)return cur.img;
  return '';
 }
 function findProfilePosByName(name){
  const raw=String(name||'').trim();
  if(!raw)return null;
  const norm=(s)=>typeof normNpcName==='function'?normNpcName(s):String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
  const tNorm=norm(raw);
  const cpAll=(typeof getProfilesMap==='function'?getProfilesMap():(typeof load==='function'?load('charProfiles',{}):{}))||{};
  const cp=(cur&&cur.id&&cpAll[cur.id]&&typeof cpAll[cur.id]==='object')?cpAll[cur.id]:{};
  if(cp[tNorm]&&cp[tNorm].imgPos)return cp[tNorm].imgPos;
  for(const [k,p] of Object.entries(cp)){
   if(p&&p.imgPos){
    const kn=norm(k);
    if(kn&&(kn===tNorm||kn.includes(tNorm)||tNorm.includes(kn)))return p.imgPos;
   }
  }
  return null;
 }
 function makeAvatar(c,size){
  const srcImg=(c&&c.img)||findProfileImgByName(c&&c.name);
  const px=size||40;
  const sz=`width:${px}px;height:${px}px;font-size:${Math.round(px*0.42)}px;`;
  if(srcImg){
   const pos=(c&&c.imgPos)||findProfilePosByName(c&&c.name)||{x:50,y:15,z:1};
   const x=Number.isFinite(+pos.x)?+pos.x:50;
   const y=Number.isFinite(+pos.y)?+pos.y:15;
   const z=Number.isFinite(+pos.z)?+pos.z:1;
   const wrap=document.createElement('span');
   wrap.className='ph-av';
   wrap.style.cssText=sz+'overflow:hidden;padding:0;display:inline-flex;align-items:center;justify-content:center;flex:none;';
   const im=document.createElement('img');
   im.src=srcImg;
   im.alt=(c&&c.name)||'';
   im.style.cssText=`width:100%;height:100%;object-fit:cover;object-position:${x}% ${y}%;transform-origin:${x}% ${y}%;transform:scale(${z});display:block;border-radius:0;`;
   wrap.append(im);
   return wrap;
  }
  const d=document.createElement('div');d.className='ph-av';d.style.cssText=sz;
  d.textContent=String((c&&c.name)||'?').trim().charAt(0).toUpperCase();
  return d;
 }
 function parseJsonArr(raw){
  try{
   const s=String(raw||'').replace(/```json|```/gi,'').trim();
   const m=s.match(/\[[\s\S]*\]/);
   if(m)return JSON.parse(m[0]);
   return JSON.parse(s);
  }catch{return null}
 }

 window.getPhoneContextForStory=function(cid){
  const lines=[];
  const dms=opt['phoneDms_'+cid]||{};
  Object.entries(dms).forEach(([npc,th])=>{
   if(!Array.isArray(th)||!th.length)return;
   const recent=th.slice(-4).map(m=>(m.from==='me'?'Người chơi':npc)+': '+m.text).join(' | ');
   lines.push('Chat riêng với '+npc+': '+recent);
  });
  const grps=opt['phoneGroups_'+cid]||[];
  grps.forEach(g=>{
   if(!g||!Array.isArray(g.msgs)||!g.msgs.length)return;
   const recent=g.msgs.slice(-4).map(m=>(m.from==='me'?'Người chơi':m.sender)+': '+m.text).join(' | ');
   lines.push('Nhóm "'+g.name+'": '+recent);
  });
  if(!lines.length)return '';
  return 'TIN NHẮN ĐIỆN THOẠI GẦN ĐÂY (nhân vật PHẢI nhớ đúng nội dung này khi quay lại mạch truyện chính):\n'+lines.slice(0,5).join('\n');
 };

 window.openPhone=function(startTab='dm'){
  if(!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
  const dlg=document.getElementById('dlg');if(!dlg)return;
  const cid=cur.id;
  if(!opt['phoneDms_'+cid])opt['phoneDms_'+cid]={};
  if(!Array.isArray(opt['phoneGroups_'+cid]))opt['phoneGroups_'+cid]=[];
  if(!Array.isArray(opt['phoneFeed_'+cid]))opt['phoneFeed_'+cid]=[];
  if(!Array.isArray(opt['phoneNoti_'+cid]))opt['phoneNoti_'+cid]=[];
  if(!Array.isArray(opt['phoneExtra_'+cid]))opt['phoneExtra_'+cid]=[];
  if(!Array.isArray(opt['phoneHidden_'+cid]))opt['phoneHidden_'+cid]=[];
  const dms=opt['phoneDms_'+cid];
  const groups=opt['phoneGroups_'+cid];
  const feed=opt['phoneFeed_'+cid];
  const notis=opt['phoneNoti_'+cid];
  let tab=startTab||'dm';

  const shell=el('div',{className:'ph-shell'});
  const status=el('div',{className:'ph-status'},
   el('span',{textContent:latestSceneTime()}),
   el('span',{textContent:'5G · 92% 🔋'})
  );
  const head=el('div',{className:'ph-head'});
  const body=el('div',{className:'ph-body'});
  const inbar=el('div',{className:'ph-inbar'});inbar.hidden=true;
  const tabs=el('div',{className:'ph-tabs'});

  function ensureDefaultGroup(){
   if(groups.length)return;
   const cs=getPhoneContacts();
   if(cs.length>=2){
    groups.push({id:'g_main',name:'Nhóm chung ('+cs.length+' người)',members:cs.map(x=>x.name),msgs:[]});
    save('opt',opt);
   }
  }
  ensureDefaultGroup();

  async function askNpcDm(contact,userMsg){
   const thread=dms[contact.name]||(dms[contact.name]=[]);
   const pName=(typeof me!=='undefined'&&me&&me.name)?me.name:'Người chơi';
   const histTxt=thread.slice(-12).map(m=>(m.from==='me'?pName+': ':contact.name+': ')+m.text).join('\n');
   const sysRule=`BẠN PHẢI giữ đúng 100% tính cách, giọng điệu, xưng hô và thiện cảm hiện tại của ${contact.name} — KHÔNG tự bịa tính cách khác, KHÔNG nói thay ${pName}, KHÔNG mâu thuẫn với mạch truyện chính.\n`+
    `HỒ SƠ NHÂN VẬT: ${describeContactFull(contact)}\n`+
    `${worldMemoryCtx()}\n`+
    `DIỄN BIẾN TRUYỆN CHÍNH GẦN NHẤT:\n${recentStoryCtx(10)}`;
   const prompt=userMsg
    ?`${sysRule}\n\nLỊCH SỬ TIN NHẮN ĐIỆN THOẠI VỚI ${pName}:\n${histTxt}\n\n${pName} vừa nhắn: "${userMsg}"\nTrả lời 1-2 câu nhắn tin tiếng Việt ngắn, tự nhiên đúng tính cách ${contact.name} (không dùng <scene>, không ghi tên ở đầu dòng).`
    :`${sysRule}\n\nHãy viết 1 tin nhắn ngắn tự nhiên mà ${contact.name} chủ động nhắn cho ${pName}, bám sát đúng sự kiện vừa diễn ra trong truyện.`;
   const raw=await phoneAi(prompt,280);
   return String(raw||'').replace(/<[^>]+>/g,'').replace(new RegExp('^\\s*'+contact.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*[:：]\\s*','i'),'').trim();
  }

  async function askGroupChat(grp,userMsg){
   const contacts=getPhoneContacts(true);
   const pName=(typeof me!=='undefined'&&me&&me.name)?me.name:'Người chơi';
   const memInfo=grp.members.map(n=>{
    const c=contacts.find(x=>x.name===n)||{name:n};
    return '- '+describeContactFull(c);
   }).join('\n');
   const histTxt=grp.msgs.slice(-12).map(m=>(m.from==='me'?pName:m.sender)+': '+m.text).join('\n');
   const prompt=`Mô phỏng nhóm chat "${grp.name}" bám sát 100% tính cách, cách xưng hô và mối quan hệ trong truyện chính. KHÔNG mâu thuẫn cốt truyện, KHÔNG viết lời ${pName}.\n`+
    `THÀNH VIÊN:\n${memInfo}\n\n${worldMemoryCtx()}\n\nDIỄN BIẾN TRUYỆN CHÍNH GẦN NHẤT:\n${recentStoryCtx(10)}\n\nLỊCH SỬ NHÓM:\n${histTxt}\n\n`+
    (userMsg?`${pName} vừa nhắn: "${userMsg}"\nViết 2-3 tin nhắn phản hồi ngắn từ các thành viên đúng tính cách, có thể tung hứng nhẹ với nhau.`:`Các thành viên tự nhắn 2-3 tin bàn tán phản ứng đúng với diễn biến mới nhất.`)+
    `\n\nCHỈ trả về mảng JSON (không markdown):\n[{"sender":"tên đúng trong danh sách thành viên","text":"tin nhắn ngắn tự nhiên"}]`;
   const raw=await phoneAi(prompt,560);
   const arr=parseJsonArr(raw);
   if(Array.isArray(arr)&&arr.length)return arr.filter(x=>x&&x.text).slice(0,4);
   const fallback=String(raw||'').trim();
   return fallback?[{sender:grp.members[0]||'Thành viên',text:fallback}]:[];
  }

  function sendLinkToMain(label,summary){
   opt['oneTurn_'+cid]='[Liên kết điện thoại — '+label+'] Nội dung vừa nhắn tin: '+summary+'. Hãy cho nhân vật nhớ và phản ứng tự nhiên đúng tính cách trong mạch truyện chính.';
   save('opt',opt);
   if(typeof window.syncReqBadge==='function')window.syncReqBadge();
   toast('Đã đẩy nội dung tin nhắn sang lượt truyện kế tiếp!');
   dlg.close();
  }

  function openAddContact(){
   inbar.hidden=true;
   head.replaceChildren(btn('‹',renderDmList),el('b',{textContent:'Thêm nhân vật'}),btn('Đóng',()=>dlg.close()));
   const nIn=el('input',{placeholder:'Tên nhân vật (vd: Lâm Nhạc Hân)'});
   const bIn=el('textarea',{rows:3,placeholder:'Tính cách / vai trò / cách xưng hô ngắn gọn (giúp AI nhắn đúng giọng)'});
   const sv=btn('＋ Lưu vào danh bạ',()=>{
    const nm=nIn.value.trim();if(!nm)return toast('Hãy nhập tên nhân vật.');
    opt['phoneHidden_'+cid]=(opt['phoneHidden_'+cid]||[]).filter(x=>x!==nm);
    opt['phoneExtra_'+cid]=(opt['phoneExtra_'+cid]||[]).filter(x=>(typeof x==='string'?x:x.name)!==nm);
    opt['phoneExtra_'+cid].push({name:nm,bio:bIn.value.trim()});
    save('opt',opt);
    toast('Đã thêm '+nm+' vào danh bạ!');
    renderDmList();
   },'send');
   body.replaceChildren(nIn,bIn,sv);
  }

  function renderDmList(){
   inbar.hidden=true;
   head.replaceChildren(
    el('b',{style:'font-size:14px',textContent:'💬 Danh bạ'}),
    el('div',{style:'display:flex;gap:4px'},
     btn('＋ NV',openAddContact),
     btn('＋ Nhóm',openCreateGroup),
     btn('✕',()=>dlg.close())
    )
   );
   body.replaceChildren();
   if(groups.length){
    body.append(el('div',{style:'font-size:11px;font-weight:700;color:#7dd3fc;margin:2px 4px;letter-spacing:.3px'},'CHAT NHÓM'));
    groups.forEach((g,gi)=>{
     const last=g.msgs&&g.msgs.length?(g.msgs[g.msgs.length-1].from==='me'?'Bạn: ':g.msgs[g.msgs.length-1].sender+': ')+g.msgs[g.msgs.length-1].text:'Nhóm '+g.members.length+' người · chạm để mở';
     const rmG=btn('✕',e=>{
      e.stopPropagation();
      groups.splice(gi,1);save('opt',opt);renderDmList();
     });
     rmG.style.cssText='padding:4px 8px;font-size:12px;opacity:.75;background:transparent;border:0;color:#fca5a5';
     const card=el('div',{className:'ph-contact',style:'border-color:rgba(56,189,248,.3);background:rgba(56,189,248,.08)'},
      el('div',{className:'ph-av',style:'background:linear-gradient(135deg,#0ea5e9,#8b5cf6)'},'👥'),
      el('div',{style:'flex:1;min-width:0'},
       el('div',{style:'font-weight:600;font-size:14px;color:#fff'},g.name),
       el('div',{style:'font-size:12px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'},last)
      ),
      rmG
     );
     card.onclick=()=>renderGroupThread(g);
     body.append(card);
    });
   }
   body.append(el('div',{style:'font-size:11px;font-weight:700;color:#94a3b8;margin:6px 4px 2px;letter-spacing:.3px'},'TRÒ CHUYỆN RIÊNG'));
   getPhoneContacts().forEach(c=>{
    const th=dms[c.name]||[];
    const last=th.length?th[th.length-1].text:'Chạm để nhắn riêng với '+c.name;
    const hideBtn=btn('✕',e=>{
     e.stopPropagation();
     if(!opt['phoneHidden_'+cid].includes(c.name))opt['phoneHidden_'+cid].push(c.name);
     opt['phoneExtra_'+cid]=(opt['phoneExtra_'+cid]||[]).filter(x=>(typeof x==='string'?x:x.name)!==c.name);
     save('opt',opt);
     toast('Đã ẩn '+c.name+' khỏi danh bạ.');
     renderDmList();
    });
    hideBtn.title='Xóa/ẩn khỏi danh bạ';
    hideBtn.style.cssText='padding:4px 8px;font-size:12px;opacity:.7;background:transparent;border:0;color:#fca5a5';
    const card=el('div',{className:'ph-contact'},
     makeAvatar(c),
     el('div',{style:'flex:1;min-width:0'},
      el('div',{style:'font-weight:600;font-size:14px;color:#fff'},c.name),
      el('div',{style:'font-size:12px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'},last)
     ),
     hideBtn
    );
    card.onclick=()=>renderDmThread(c);
    body.append(card);
   });
   const hiddenCount=(opt['phoneHidden_'+cid]||[]).length;
   if(hiddenCount>0){
    const rst=btn('↺ Khôi phục '+hiddenCount+' nhân vật đã ẩn',()=>{
     opt['phoneHidden_'+cid]=[];save('opt',opt);renderDmList();
    });
    rst.style.cssText='margin-top:6px;font-size:11.5px;opacity:.8';
    body.append(rst);
   }
  }

  function openCreateGroup(){
   inbar.hidden=true;
   head.replaceChildren(btn('‹',renderDmList),el('b',{textContent:'Tạo nhóm mới'}),btn('✕',()=>dlg.close()));
   const nameIn=el('input',{placeholder:'Tên nhóm (vd: Lớp 11-A, Hội học sinh...)',style:'margin-bottom:8px'});
   const chks=[];
   const box=el('div',{style:'display:flex;flex-direction:column;gap:6px;margin:6px 0 12px'});
   getPhoneContacts().forEach(c=>{
    const ck=document.createElement('input');ck.type='checkbox';ck.checked=true;ck.style.width='auto';
    chks.push([c.name,ck]);
    box.append(el('label',{style:'display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.06);cursor:pointer'},ck,el('span',{textContent:c.name})));
   });
   const mk=btn('Tạo nhóm',()=>{
    const members=chks.filter(([,ck])=>ck.checked).map(([n])=>n);
    if(members.length<2)return toast('Chọn ít nhất 2 nhân vật nhé!');
    const g={id:'g_'+Date.now().toString(36),name:nameIn.value.trim()||'Nhóm ('+members.length+' người)',members,msgs:[]};
    groups.unshift(g);save('opt',opt);renderGroupThread(g);
   },'send');
   body.replaceChildren(nameIn,el('div',{style:'font-size:12px;color:#94a3b8'},'Chọn thành viên:'),box,mk);
  }

  function renderGroupThread(g){
   head.replaceChildren(
    btn('‹',renderDmList),
    el('b',{style:'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px',textContent:'👥 '+g.name}),
    btn('✨ Tự nhắn',async()=>{
     if(!hasAI())return toast('Chưa cấu hình API Gemini.');
     const ld=el('div',{className:'ph-msg npc',textContent:'Đang soạn tin...'});
     body.append(ld);body.scrollTop=1e9;
     try{
      const reps=await askGroupChat(g,'');
      ld.remove();
      reps.forEach(r=>g.msgs.push({from:'npc',sender:r.sender,text:r.text,time:latestSceneTime()}));
      save('opt',opt);renderGroupThread(g);
     }catch(e){ld.textContent='Lỗi: '+(e.message||e)}
    }),
    btn('📌',()=>{
     const sum=g.msgs.slice(-4).map(m=>(m.from==='me'?'Người chơi':m.sender)+': '+m.text).join(' | ');
     if(!sum)return toast('Nhóm chưa có tin nhắn nào.');
     sendLinkToMain(g.name,sum);
    }),
    btn('🗑',()=>{g.msgs=[];save('opt',opt);renderGroupThread(g)})
   );
   body.replaceChildren();
   body.append(el('div',{style:'font-size:11px;color:#94a3b8;text-align:center;margin-bottom:4px'},'Thành viên: '+g.members.join(', ')+' · 📌 đẩy vào truyện chính'));
   if(!g.msgs.length){
    body.append(el('p',{className:'rq-hint',style:'text-align:center;margin:18px 0',textContent:'Gửi tin vào nhóm để các nhân vật phản ứng đúng tính cách & liên kết trực tiếp với mạch truyện!'}));
   }else{
    g.msgs.forEach(m=>{
     if(m.from==='me'){
      body.append(el('div',{className:'ph-msg me'},m.text));
     }else{
      const row=el('div',{style:'display:flex;align-items:flex-end;gap:6px;max-width:88%'});
      row.append(makeAvatar({name:m.sender},26));
      const wrap=el('div',{style:'display:flex;flex-direction:column;align-items:flex-start;min-width:0'});
      wrap.append(el('div',{style:'font-size:10.5px;color:#7dd3fc;margin:0 0 2px 6px;font-weight:600'},m.sender));
      wrap.append(el('div',{className:'ph-msg npc',style:'max-width:100%'},m.text));
      row.append(wrap);
      body.append(row);
     }
    });
   }
   body.scrollTop=1e9;
   inbar.hidden=false;
   const inp=el('input',{placeholder:'Nhắn vào nhóm '+g.name+'...'});
   const sendGrp=async()=>{
    const t=inp.value.trim();if(!t)return;
    inp.value='';
    g.msgs.push({from:'me',sender:'Bạn',text:t,time:latestSceneTime()});
    save('opt',opt);renderGroupThread(g);
    if(!hasAI())return toast('Chưa cấu hình API Gemini.');
    const ld=el('div',{className:'ph-msg npc',textContent:'Đang trả lời...'});
    body.append(ld);body.scrollTop=1e9;
    try{
     const reps=await askGroupChat(g,t);
     ld.remove();
     reps.forEach(r=>g.msgs.push({from:'npc',sender:r.sender,text:r.text,time:latestSceneTime()}));
     save('opt',opt);renderGroupThread(g);
    }catch(e){ld.textContent='Lỗi: '+(e.message||e)}
   };
   inp.onkeydown=e=>{if(e.key==='Enter')sendGrp()};
   inbar.replaceChildren(inp,btn('Gửi',sendGrp,'send'));
  }

  function renderDmThread(c){
   const thread=dms[c.name]||(dms[c.name]=[]);
   head.replaceChildren(
    btn('‹',renderDmList),
    el('b',{style:'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px',textContent:c.name}),
    btn('✨ Nhắn',async()=>{
     if(!hasAI())return toast('Chưa cấu hình API Gemini.');
     const ld=el('div',{className:'ph-msg npc',textContent:'Đang soạn tin...'});
     body.append(ld);body.scrollTop=1e9;
     try{
      const rep=await askNpcDm(c,'');
      ld.remove();
      if(rep){thread.push({from:'npc',text:rep,time:latestSceneTime()});save('opt',opt);renderDmThread(c)}
     }catch(e){ld.textContent='Lỗi: '+(e.message||e)}
    }),
    btn('📌',()=>{
     const sum=thread.slice(-4).map(m=>(m.from==='me'?'Người chơi':c.name)+': '+m.text).join(' | ');
     if(!sum)return toast('Chưa có tin nhắn nào.');
     sendLinkToMain(c.name,sum);
    }),
    btn('🗑',()=>{dms[c.name]=[];save('opt',opt);renderDmThread(c)})
   );
   body.replaceChildren();
   if(!thread.length){
    body.append(el('p',{className:'rq-hint',style:'text-align:center;margin:20px 0',textContent:'Nhắn riêng với '+c.name+' — tự giữ đúng tính cách & liên kết mạch truyện chính (bấm 📌 để nhấn mạnh vào lượt sau).'}));
   }else{
    thread.forEach(m=>{
     if(m.from==='me'){body.append(el('div',{className:'ph-msg me'},m.text));}
     else{
      const row=el('div',{style:'display:flex;align-items:flex-end;gap:6px;max-width:88%'});
      row.append(makeAvatar(c,26));
      row.append(el('div',{className:'ph-msg npc',style:'max-width:100%'},m.text));
      body.append(row);
     }
    });
   }
   body.scrollTop=1e9;
   inbar.hidden=false;
   const inp=el('input',{placeholder:'Nhắn riêng cho '+c.name+'...'});
   const sendDm=async()=>{
    const t=inp.value.trim();if(!t)return;
    inp.value='';
    thread.push({from:'me',text:t,time:latestSceneTime()});
    save('opt',opt);renderDmThread(c);
    if(!hasAI())return toast('Chưa cấu hình API Gemini.');
    const ld=el('div',{className:'ph-msg npc',textContent:'Đang nhập...'});
    body.append(ld);body.scrollTop=1e9;
    try{
     const rep=await askNpcDm(c,t);
     ld.remove();
     if(rep){thread.push({from:'npc',text:rep,time:latestSceneTime()});save('opt',opt);renderDmThread(c)}
    }catch(e){ld.textContent='Lỗi: '+(e.message||e)}
   };
   inp.onkeydown=e=>{if(e.key==='Enter')sendDm()};
   inbar.replaceChildren(inp,btn('Gửi',sendDm,'send'));
  }

  function renderFeed(){
   inbar.hidden=true;
   head.replaceChildren(
    el('b',{textContent:'🌐 Mạng xã hội'}),
    btn('✨ Bài mới',async()=>{
     if(!hasAI())return toast('Chưa cấu hình API Gemini.');
     const b=head.querySelectorAll('button')[0];if(b)b.textContent='...';
     try{
      const names=getPhoneContacts().map(x=>x.name).join(', ');
      const prompt=`Tạo 2 bài đăng mạng xã hội giả lập đúng tính cách & bối cảnh truyện.\nNhân vật: ${names}\n${worldMemoryCtx()}\nDiễn biến:\n${recentStoryCtx(8)}\nChỉ trả về mảng JSON:\n[{"author":"tên","handle":"@id","time":"vừa xong","text":"nội dung","likes":18,"comments":[{"author":"tên","text":"bình luận"}]}]`;
      const raw=await phoneAi(prompt,720);
      const arr=parseJsonArr(raw);
      if(Array.isArray(arr)&&arr.length){
       arr.forEach(p=>feed.unshift({author:p.author||'Ẩn danh',handle:p.handle||'@user',time:p.time||latestSceneTime(),text:p.text||'',likes:Number(p.likes)||12,liked:false,comments:Array.isArray(p.comments)?p.comments:[]}));
       if(feed.length>20)feed.length=20;
       save('opt',opt);renderFeed();
      }else toast('Không tạo được bài đăng, thử lại nhé.');
     }catch(e){toast('Lỗi MXH: '+(e.message||e))}
     finally{if(b)b.textContent='✨ Bài mới'}
    }),
    btn('✕',()=>dlg.close())
   );
   body.replaceChildren();
   if(!feed.length){
    body.append(el('p',{className:'rq-hint',style:'text-align:center;margin:22px 0',textContent:'Chưa có bài đăng nào. Bấm "✨ Bài mới" để xem phản ứng trên MXH!'}));
    return;
   }
   feed.forEach((p,pi)=>{
    const post=el('div',{className:'ph-post'},
     el('div',{className:'ph-post-h'},
      makeAvatar({name:p.author},32),
      el('div',{},
       el('div',{style:'font-weight:600;font-size:13px;color:#fff'},p.author),
       el('div',{className:'ph-post-meta'},(p.handle||'')+' · '+(p.time||''))
      )
     ),
     el('div',{className:'ph-post-body'},p.text)
    );
    const acts=el('div',{className:'ph-post-act'});
    acts.append(btn((p.liked?'❤️ ':'🤍 ')+((p.likes||0)+(p.liked?1:0)),()=>{p.liked=!p.liked;save('opt',opt);renderFeed()}));
    acts.append(btn('🗑',()=>{feed.splice(pi,1);save('opt',opt);renderFeed()}));
    post.append(acts);
    if(Array.isArray(p.comments)&&p.comments.length){
     p.comments.forEach(cm=>post.append(el('div',{className:'ph-cmt'},el('b',{style:'color:#bae6fd'},cm.author+': '),cm.text)));
    }
    body.append(post);
   });
  }

  function renderNoti(){
   inbar.hidden=true;
   head.replaceChildren(
    el('b',{textContent:'🔔 Thông báo'}),
    btn('✨ Tin mới',async()=>{
     if(!hasAI())return toast('Chưa cấu hình API Gemini.');
     const b=head.querySelectorAll('button')[0];if(b)b.textContent='...';
     try{
      const prompt=`Tạo 3 thông báo điện thoại / tin đồn ngắn gọn đúng bối cảnh truyện.\n${worldMemoryCtx()}\nDiễn biến:\n${recentStoryCtx(8)}\nChỉ trả về mảng JSON:\n[{"title":"tiêu đề ngắn","body":"1 câu"}]`;
      const raw=await phoneAi(prompt,450);
      const arr=parseJsonArr(raw);
      if(Array.isArray(arr)&&arr.length){
       arr.forEach(n=>notis.unshift({title:n.title||'Thông báo',body:n.body||'',time:latestSceneTime()}));
       if(notis.length>18)notis.length=18;
       save('opt',opt);renderNoti();
      }
     }catch(e){toast('Lỗi: '+(e.message||e))}
     finally{if(b)b.textContent='✨ Tin mới'}
    }),
    btn('✕',()=>dlg.close())
   );
   body.replaceChildren();
   if(!notis.length){
    body.append(el('p',{className:'rq-hint',style:'text-align:center;margin:22px 0',textContent:'Chưa có thông báo mới. Bấm "✨ Tin mới" để cập nhật tin đồn & thông báo.'}));
    return;
   }
   notis.forEach(n=>{
    body.append(el('div',{className:'ph-noti'},
     el('div',{style:'flex:1'},
      el('div',{style:'font-weight:600;font-size:13px;color:#e0f2fe'},n.title+' · '+(n.time||'')),
      el('div',{style:'font-size:13px;color:#cbd5e1;margin-top:2px'},n.body)
     )
    ));
   });
  }

  function renderTabs(){
   tabs.replaceChildren(
    ...[['dm','💬','Tin nhắn'],['feed','🌐','Bảng tin'],['noti','🔔','Thông báo']].map(([id,ic,lb])=>{
     const b=el('button',{className:tab===id?'on':''},el('span',{textContent:ic}),el('span',{textContent:lb}));
     b.onclick=()=>{tab=id;renderTabs();if(tab==='dm')renderDmList();else if(tab==='feed')renderFeed();else renderNoti()};
     return b;
    })
   );
  }

  shell.append(status,head,body,inbar,tabs);
  renderTabs();
  if(tab==='feed')renderFeed();else if(tab==='noti')renderNoti();else renderDmList();
  dlg.replaceChildren(shell);
  if(!dlg.open)dlg.showModal();
 };

  /* ===== VISUAL NOVEL MODE ===== */
 let vnBeats=[],vnIdx=0,vnTimer=null,vnFullText='',vnTyping=false,vnBgMode='scene';
 const wirePhoneBtn=()=>{
  const b=document.getElementById('phoneQuickBtn');
  if(b&&!b.dataset.wired){b.dataset.wired='1';b.onclick=()=>window.openPhone('dm')}
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wirePhoneBtn);
 else wirePhoneBtn();
 setTimeout(wirePhoneBtn,220);
})();
