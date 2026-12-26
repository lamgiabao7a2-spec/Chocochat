const RESERVED_CMDS=['help','status','nho','luat','thegioi','thegioi-setup','world','boicanh','diadiem','thoigian','sukien','nhanvat','tiep','reset','html','xungho','mxh'];
const BUILTIN_CMDS=[['help','danh sách lệnh'],['status','trạng thái hiện tại'],['nho','ký ức của nhân vật'],['yeucau','cửa sổ yêu cầu hệ thống & tùy chỉnh <scene>'],['luat','đặt luật riêng cho nhân vật'],['tiep','viết tiếp'],['reset','xóa lịch sử chat'],['nhanvat','quản lý nhân vật'],['xưng hô','đổi cách xưng hô'],['boicanh','đổi bối cảnh'],['mxh','tin nhắn và bảng tin']];
function findCustomCmd(raw){
 const m=String(raw).match(/^\/(\S+)\s*([\s\S]*)$/);if(!m)return null;
 const name=m[1].toLowerCase();
 const c=load('cmds',[]).find(x=>x&&String(x.name).toLowerCase()===name);
 return c?{c,arg:m[2].trim()}:null;
}
function runCustomCmd({c,arg}){
 const tpl=String(c.template||'');
 const text=(tpl.includes('{input}')?tpl.split('{input}').join(arg):(arg?tpl+'\n'+arg:tpl)).trim();
 if(!text)return note('Lệnh /'+esc(c.name)+' chưa có nội dung.');
 if(c.mode==='note'){opt['rule_'+cur.id]=text;save('opt',opt);return note('Đã đặt luật riêng từ lệnh /'+esc(c.name)+'.')}
 return send(text);
}
function stripChatImgsInHist(histArr){
 if(!Array.isArray(histArr))return histArr;
 return histArr.map(m=>{
  if(!m||typeof m.content!=='string')return m;
  return {...m,content:m.content.replace(/<image>data:image\/[\s\S]*?<\/image>/gi,'<image>(ảnh minh họa đã lược để mã nhẹ)</image>')};
 });
}
function getBackupJson(keepCovers,keepChatImgs){
 const keys=['rules','css','hist','opt','cfg','persona','personas','activePersonaId','saveSlots','charProfiles','chars','likes','draft','hiddenDefaults','homeBg','cmds','chatBgs','marks'];
 const data={app:'ChocoChat',version:4,createdAt:new Date().toISOString(),data:{}};
 keys.forEach(k=>{try{if(window._chocoKvCache&&Object.prototype.hasOwnProperty.call(window._chocoKvCache,k)){data.data[k]=window._chocoKvCache[k];return}const v=localStorage.getItem(k);if(v!==null)data.data[k]=JSON.parse(v)}catch{}});
 if(!keepCovers){
  if(Array.isArray(data.data.chars))data.data.chars=data.data.chars.map(c=>({...c,img:''}));
  if(data.data.persona)data.data.persona={...data.data.persona,img:''};
  delete data.data.homeBg;
  delete data.data.chatBgs;
 }
 if(!keepChatImgs&&data.data.hist&&typeof data.data.hist==='object'){
  const nh={};
  for(const id of Object.keys(data.data.hist))nh[id]=stripChatImgsInHist(data.data.hist[id]);
  data.data.hist=nh;
 }
 return JSON.stringify(data);
}
function copyFromTextarea(ta){
 try{
  ta.removeAttribute('readonly');
  ta.focus();
  ta.select();
  ta.setSelectionRange(0,ta.value.length);
  const ok=document.execCommand('copy');
  if(ok)return Promise.resolve(true);
 }catch{}
 if(navigator.clipboard&&navigator.clipboard.writeText){
  return navigator.clipboard.writeText(ta.value).then(()=>true).catch(()=>false);
 }
 return Promise.resolve(false);
}
function doBackup(){
 const keepCoverChk=el('input',{type:'checkbox',checked:true});
 const keepChatChk=el('input',{type:'checkbox',checked:false});
 const keepProfilesMediaChk=el('input',{type:'checkbox',checked:true});
 const compressMediaChk=el('input',{type:'checkbox',checked:false});
 const compressVaultImg=dataUrl=>new Promise(res=>{
  if(typeof dataUrl!=='string'||!dataUrl.startsWith('data:image/'))return res(dataUrl);
  const im=new Image();
  im.onload=()=>{
   try{
    const maxS=1280;
    let w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
    if(w>maxS||h>maxS){const k=maxS/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k);}
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const cx=cv.getContext('2d');cx.fillStyle='#111';cx.fillRect(0,0,w,h);cx.drawImage(im,0,0,w,h);
    const out=cv.toDataURL('image/jpeg',0.82);
    res(out.length<dataUrl.length?out:dataUrl);
   }catch(_){res(dataUrl);}
  };
  im.onerror=()=>res(dataUrl);
  im.src=dataUrl;
 });
 const ta=el('textarea',{rows:7,style:'width:100%;font:11px ui-monospace,monospace;word-break:break-all'});
 const st=el('p',{className:'cc-hint'});
 let json='';
 const rebuild=()=>{
  json=getBackupJson(keepCoverChk.checked,keepChatChk.checked);
  ta.value=json;
  const kb=Math.round(json.length/1024);
  st.textContent='Kích thước mã: ~'+kb+' KB'+(kb>450?' (hơi lớn cho bộ nhớ tạm điện thoại — nên tắt bớt ảnh minh họa trong chat hoặc dùng nút Tải file JSON)':'')+'.';
 };
 keepCoverChk.onchange=rebuild;
 keepChatChk.onchange=rebuild;
 rebuild();
 const copyBtn=btn('📋 Sao chép mã sao lưu',async()=>{
  const ok=await copyFromTextarea(ta);
  st.textContent=ok?'✅ Đã sao chép mã chữ! (Lưu ý: mã sao chép KHÔNG kèm ảnh Hồ sơ NV — muốn giữ đủ ảnh hãy bấm ⬇ Tải file JSON).':'Không tự copy được — mình đã bôi đen sẵn, bạn bấm "Sao chép" trên menu điện thoại nhé.';
 });
 const selBtn=btn('⬚ Chọn tất cả',()=>{ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length)});
 const dlBtn=btn('⬇ Tải file JSON (Chrome)',async()=>{
  let exportStr=json;
  try{
   const obj=JSON.parse(json);
   if(keepProfilesMediaChk.checked&&typeof window.chocoIdbExportAll==='function'){
    st.textContent='⏳ Đang đóng gói toàn bộ ảnh trong Hồ sơ NV/NPC vào file JSON…';
    const refs=[];
    const collectRefs=x=>{
     if(!x)return;
     if(typeof x==='string'&&x.startsWith('idb://'))refs.push(x);
     else if(Array.isArray(x))x.forEach(collectRefs);
     else if(typeof x==='object')Object.values(x).forEach(collectRefs);
    };
    if(obj.data){
     ['charProfiles','chars','saveSlots','persona','personas'].forEach(k=>{if(obj.data[k])collectRefs(obj.data[k]);});
     if(keepChatChk.checked&&obj.data.hist)collectRefs(obj.data.hist);
    }
    let mv=refs.length?await window.chocoIdbExportAll(refs):await window.chocoIdbExportAll();
    if(refs.length&&(!mv||Object.keys(mv).length===0)){
     mv=await window.chocoIdbExportAll();
    }
    const keys=Object.keys(mv||{});
    let compressedTag='';
    if(compressMediaChk.checked&&keys.length>0){
     st.textContent='⏳ Đang nén nhẹ '+keys.length+' ảnh…';
     let beforeBytes=0,afterBytes=0;
     for(const k of keys){
      const orig=mv[k];beforeBytes+=orig?orig.length:0;
      const sm=await compressVaultImg(orig);
      mv[k]=sm;afterBytes+=sm?sm.length:0;
     }
     const pct=beforeBytes>0?Math.round((1-afterBytes/beforeBytes)*100):0;
     compressedTag=pct>0?' (đã nén nhẹ -'+pct+'%)':' (đã tối ưu)';
    }
    if(keys.length>0)obj.mediaVault=mv;
    exportStr=JSON.stringify(obj);
    const mb=(exportStr.length/1024/1024).toFixed(2);
    st.textContent='✅ Đã đóng gói kèm '+keys.length+' ảnh từ kho Hồ sơ NV (~'+mb+' MB)'+compressedTag+(refs.length&&keys.length<refs.length?' — lưu ý: '+(refs.length-keys.length)+' ảnh cũ không còn trong bộ nhớ máy':'')+'.';
    if(downloadJson('chocochat-backup.json',exportStr))toast('Đã tải file sao lưu ('+keys.length+' ảnh Hồ sơ NV, ~'+mb+' MB).');
    else toast('Không thể tải file.');
    return;
   }
  }catch(e){
   st.textContent='⚠ Lỗi đóng gói ảnh: '+(e&&e.message?e.message:e);
   toast('Lỗi đóng gói ảnh Hồ sơ NV — thử bật nén nhẹ ảnh rồi tải lại.');
   return;
  }
  if(downloadJson('chocochat-backup.json',exportStr))toast('Đã gửi yêu cầu tải file sao lưu.');
  else toast('Không thể tải file.');
 });
 dialog('Sao lưu dữ liệu',
  el('label',{style:'display:flex;align-items:center;margin:8px 0'},keepCoverChk,'Giữ ảnh bìa, avatar & nền (nhẹ)'),
  el('label',{style:'display:flex;align-items:center;margin:8px 0'},keepProfilesMediaChk,'🖼 Kèm ảnh bổ sung & ảnh AI trong Hồ sơ NV (nên bật)'),
  el('label',{style:'display:flex;align-items:center;margin:8px 0'},compressMediaChk,'🗜 Nén nhẹ ảnh khi tải JSON (khuyên dùng trên Android cho file gọn hơn)'),
  el('label',{style:'display:flex;align-items:center;margin:8px 0'},keepChatChk,'Kèm ảnh minh họa trong chat (có thể nặng)'),
  st,copyBtn,selBtn,dlBtn,ta);
}
function openCustomCmds(){
 let list=load('cmds',[]),editing=null;
 const hint=el('p',{className:'cc-hint',textContent:'Gõ /tên nội dung trong khung chat. Trong nội dung lệnh, {input} là phần chữ bạn gõ sau tên lệnh. "Gửi" tạo tin nhắn của bạn; "Luật" đặt làm luật riêng cho nhân vật.'});
 const listBox=el('div',{});
 const nameIn=el('input',{className:'cc-in',placeholder:'Tên lệnh, ví dụ: kể',maxLength:20});
 const descIn=el('input',{className:'cc-in',placeholder:'Mô tả ngắn, ví dụ: viết tiếp theo góc nhìn phụ'});
 const modeSel=el('select',{});modeSel.append(new Option('Gửi như tin nhắn của tôi','send'),new Option('Đặt làm luật riêng','note'));
 const tplIn=el('textarea',{rows:4,placeholder:'Nội dung, ví dụ: *Tôi mỉm cười và nói: {input}*'});
 const err=el('p',{className:'cc-err'});
 function renderList(){
  listBox.replaceChildren(...list.map(c=>{
   const row=el('div',{className:'cc-row'});
   const t=el('div',{className:'cc-row-t',textContent:'/'+c.name+(c.mode==='note'?'  · luật':'  · gửi')});
   const d=el('div',{className:'cc-row-d',textContent:c.desc||''});
   const acts=el('div',{className:'cc-acts'});
   acts.append(btn('Sửa',()=>{editing=c.name;nameIn.value=c.name;descIn.value=c.desc||'';modeSel.value=c.mode||'send';tplIn.value=c.template||'';err.textContent=''}),
    btn('Xóa',async()=>{if(!await confirmBox('Xóa lệnh /'+c.name+'?'))return;list=list.filter(x=>x.name!==c.name);save('cmds',list);renderList()}));
   row.append(t,d,acts);return row;
  }));
  if(!list.length)listBox.append(el('p',{className:'cc-hint',textContent:'Chưa có lệnh tự tạo nào.'}));
 }
 const saveBtn=btn('Lưu lệnh',()=>{
  const name=nameIn.value.trim().replace(/^\//,'').toLowerCase();
  const tpl=tplIn.value.trim();
  if(!/^[\p{L}\p{N}_-]{1,20}$/u.test(name)){err.textContent='Tên chỉ gồm chữ, số, _ hoặc -, tối đa 20 ký tự, không có khoảng trắng.';return}
  if(RESERVED_CMDS.includes(name)){err.textContent='Tên này đã là lệnh có sẵn. Chọn tên khác.';return}
  if(!tpl){err.textContent='Nhập nội dung cho lệnh.';return}
  if(list.some(x=>x.name===name&&x.name!==editing)){err.textContent='Đã có lệnh tên này.';return}
  list=list.filter(x=>x.name!==editing&&x.name!==name);
  list.push({name,desc:descIn.value.trim(),mode:modeSel.value,template:tpl});
  save('cmds',list);
  editing=null;nameIn.value='';descIn.value='';tplIn.value='';
  err.textContent='Đã lưu /'+name;renderList();
 });
 renderList();
 dialog('Lệnh tự tạo',hint,listBox,nameIn,descIn,modeSel,tplIn,saveBtn,err);
}
window.menu=function(){
 const c=cur;
 const tile=(icon,label,fn)=>{const b=el('button',{className:'mg-tile'});const i=el('span',{className:'mg-ico',textContent:icon});const t=el('span',{textContent:label});b.append(i,t);b.onclick=()=>{$('dlg').close();fn()};return b};
 const sec=(title,...tiles)=>{const s=el('div',{className:'mg-sec'});const g=el('div',{className:'mg-grid'});g.append(...tiles);s.append(el('div',{className:'mg-h',textContent:title}),g);return s};
 const about=el('p',{className:'cc-hint',textContent:'Hôm nay: '+usageToday().n+' lượt chat, trung bình ~'+Math.round(usageToday().chars/Math.max(1,usageToday().n))+' ký tự mỗi lượt. Dữ liệu lưu trên trình duyệt và đồng bộ khi có thể.'});
 dialog('Tùy chọn',
  sec('Nhân vật',
   ...(c&&c.mine?[tile('✎','Sửa nhân vật',()=>{$('app').hidden=true;$('home').hidden=false;editChar(c)})]:[]),
   tile('♙','Persona',openPersona),
   tile('☰','Cài đặt truyện',openStory),
   tile('✦','Thế giới',openWorldManager),
   tile('▣','Hồ sơ NV/NPC',openProfiles),
   tile('▤','Album ảnh',openAlbum),
   tile('"','Xưng hô',openAddress),
   tile('▧','Nền cuộc chat',openChatBg)),
  sec('Trò chuyện',
   tile('↻','Viết lại',redo),
   tile('▷','Viết tiếp',()=>handleCmd('/tiep')),
   tile('⌕','Tìm & đánh dấu',openChatSearch),
   tile('⚑','Save Slots',openSaveSlots),
   tile('⟲','Chơi lại',async()=>{if(busy)return;if(!await confirmBox('Xóa lịch sử chat với '+cur.name+' để chơi lại?'))return;delete hist[cur.id];delete opt['auto_'+cur.id];delete opt['sum_'+cur.id];save('opt',opt);keep('hist',hist);show()})),
  sec('Lệnh & giao diện',
   tile('/','Lệnh tự tạo',openCustomCmds),
   tile('?','Danh sách lệnh',()=>handleCmd('/help')),
   tile('◎','Styles & Regex',openStudio),
   tile('▤','Thẻ cảnh: '+(opt.sceneOff?'đang tắt':'đang bật'),()=>{opt.sceneOff=!opt.sceneOff;save('opt',opt);show()}),
   tile('✦','Hiệu ứng: '+(typeof window.getFxLabel==='function'?window.getFxLabel():'Tự động'),()=>{if(typeof window.cycleFxMode==='function')window.cycleFxMode()}),
   tile('🎬','Yêu cầu & Scene',()=>{if(typeof window.openRequests==='function')window.openRequests()}),
   tile('📱','Điện thoại (MXH)',()=>{if(typeof window.openPhone==='function')window.openPhone('dm')}),
   tile('💾','Bộ nhớ ảnh',()=>{if(typeof window.openStorageManager==='function')window.openStorageManager()}),
   tile('⇤','Chừa nút X: '+(opt.avoidX?'BẬT':'TẮT'),()=>{opt.avoidX=!opt.avoidX;save('opt',opt);document.documentElement.classList.toggle('avoid-x',!!opt.avoidX)})),
  sec('Kết nối',
   tile('⚙','API',()=>openApi())),
  sec('Dữ liệu',
   tile('⇧','Sao lưu',doBackup),
   tile('⇩','Khôi phục',()=>window.openRestore&&window.openRestore()),
   tile('⇪','Xuất nhân vật',doCharExport),
   tile('⇩','Nhập nhân vật',openCharImport)),
  about);
};
(()=>{
 const inp=document.getElementById('in'),box=document.getElementById('sugg');
 inp.addEventListener('input',()=>{
  const v=inp.value;
  const hide=()=>{if(box.dataset.cmd){box.hidden=true;box.dataset.cmd=''}};
  if(!v.startsWith('/')||/\s/.test(v.slice(1))){hide();return}
  const q=v.slice(1).toLowerCase();
  const all=[...BUILTIN_CMDS,...load('cmds',[]).map(c=>[c.name,c.desc||'lệnh tự tạo'])];
  const items=all.filter(([n])=>n.toLowerCase().startsWith(q)).slice(0,8);
  if(!items.length){hide();return}
  box.replaceChildren(...items.map(([n,d])=>{const b=document.createElement('button');b.className='sugg-item';b.textContent='/'+n+'  ·  '+d;b.onclick=()=>{inp.value='/'+n+' ';hide();inp.focus()};return b}));
  box.dataset.cmd='1';box.hidden=false;
 });
})();
