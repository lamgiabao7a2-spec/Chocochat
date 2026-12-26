function todayKey_(){return new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'})}
function usageToday(){try{const u=JSON.parse(localStorage.getItem('usage')||'null');if(u&&u.day===todayKey_())return u}catch{}return{day:todayKey_(),n:0,chars:0}}
function bumpUsage(t){const u=usageToday();u.n++;u.chars+=String(t||'').length;try{localStorage.setItem('usage',JSON.stringify(u))}catch{}}
function applyChatBg(){
 const b=load('chatBgs',{})[cur.id];
 if(b)$('app').style.setProperty('--img','url("'+String(b).replace(/"/g,'%22')+'")');
}
function openChatBg(){
 const saved=load('chatBgs',{})[cur.id]||'';
 const url=el('input',{className:'cc-in',type:'url',placeholder:'Dán link ảnh (https://…)'});
 url.value=String(saved).startsWith('https://')?saved:'';
 const file=el('input',{type:'file',accept:'image/*'});
 const st=el('p',{className:'cc-hint',textContent:saved?'Nhân vật này đang có nền riêng.':'Nền này chỉ áp dụng cho cuộc chat với '+cur.name+'.'});
 const setBg=v=>{const b=load('chatBgs',{});if(v)b[cur.id]=v;else delete b[cur.id];save('chatBgs',b);show()};
 file.onchange=()=>{
  const f=file.files&&file.files[0];if(!f)return;
  const img=new Image(),u=URL.createObjectURL(f);
  img.onload=()=>{
   const r=Math.min(1,960/Math.max(img.width,img.height));
   const c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);
   URL.revokeObjectURL(u);
   const data=c.toDataURL('image/jpeg',.78);
   if(data.length>200000){st.textContent='Ảnh vẫn quá lớn, hãy chọn ảnh nhỏ hơn.';return}
   setBg(data);st.textContent='Đã đặt nền từ ảnh.';
  };
  img.onerror=()=>{URL.revokeObjectURL(u);st.textContent='Không đọc được file ảnh này.'};
  img.src=u;
 };
 dialog('Nền cuộc chat',st,url,file,
  btn('Dùng link này',()=>{const v=url.value.trim();if(v&&!/^https:\/\//.test(v)){st.textContent='Link phải bắt đầu bằng https://';return}setBg(v);$('dlg').close()}),
  btn('Xóa nền riêng',()=>{setBg('');$('dlg').close()}));
}
function openChatSearch(){
 const hist=(load('hist',{})[cur.id])||[];
 const marks=(load('marks',{})[cur.id])||[];
 const q=el('input',{className:'cc-in',placeholder:'Nhập từ khóa để tìm…'});
 const out=el('div',{});
 const paint=()=>{
  const s=q.value.trim().toLowerCase();out.replaceChildren();
  if(!s){
   out.append(el('p',{className:'cc-hint',textContent:marks.length?'Tin nhắn đã đánh dấu ★:':'Chưa có tin nhắn nào được đánh dấu. Bấm ☆ ở góc tin nhắn để đánh dấu.'}));
   marks.forEach(mk=>out.append(el('div',{className:'cc-row'},el('div',{className:'cc-row-d',textContent:mk.t}))));
   return;
  }
  const hits=hist.map((m,i)=>({m,i})).filter(x=>String(x.m.content||'').toLowerCase().includes(s)).slice(0,40);
  if(!hits.length){out.append(el('p',{className:'cc-hint',textContent:'Không tìm thấy.'}));return}
  hits.forEach(({m,i})=>out.append(el('div',{className:'cc-row'},
   el('div',{className:'cc-row-t',textContent:(m.role==='user'?'Bạn':cur.name)+' · lượt '+(i+1)}),
   el('div',{className:'cc-row-d',textContent:String(m.content).slice(0,160)}))));
 };
 q.oninput=paint;paint();
 dialog('Tìm trong chat',q,out);
}
const CC_CHUNK_SIZE=35000;
function splitIntoChunks(str,size=CC_CHUNK_SIZE){
 const parts=[];
 for(let i=0;i<str.length;i+=size)parts.push(str.slice(i,i+size));
 const n=parts.length;
 return parts.map((body,idx)=>`[[CC:${idx+1}/${n}]]${body}[[/CC]]`);
}
function tinyThumbDataUrl(src,maxSide=320,q=0.72){
 return new Promise(ok=>{
  if(!src||typeof src!=='string'||!src.startsWith('data:image/'))return ok(src||'');
  const im=new Image();
  im.onload=()=>{
   const k=Math.min(1,maxSide/Math.max(im.width,im.height));
   const c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(im.width*k));
   c.height=Math.max(1,Math.round(im.height*k));
   c.getContext('2d').drawImage(im,0,0,c.width,c.height);
   try{ok(c.toDataURL('image/jpeg',q))}catch{ok(src)}
  };
  im.onerror=()=>ok(src);
  im.src=src;
 });
}
function buildChunkUi(box,st,getJson,labelPrefix){
 box.replaceChildren();
 const full=getJson()||'';
 const kb=Math.round(full.length/1024);
 if(full.length<=CC_CHUNK_SIZE){
  box.append(el('p',{className:'cc-hint',textContent:labelPrefix+' · ~'+kb+' KB (nhẹ, dán 1 lần được ngay).'}));
  return;
 }
 const chunks=splitIntoChunks(full,CC_CHUNK_SIZE);
 box.append(el('p',{className:'cc-hint',style:'color:#f5d58c',textContent:'⚠ Mã dài (~'+kb+' KB), dễ bị bàn phím Android chặn dán 1 lần. Đã tự chia thành '+chunks.length+' phần nhỏ (~34 KB/phần): bấm copy & dán lần lượt từng phần vào ô Nhập.'}));
 const grid=el('div',{style:'display:flex;gap:8px;flex-wrap:wrap;margin:6px 0'});
 const hiddenTa=el('textarea',{style:'position:fixed;left:-9999px;top:0;opacity:0'});
 document.body.append(hiddenTa);
 chunks.forEach((ck,idx)=>{
  const b=btn('📋 Copy phần '+(idx+1)+'/'+chunks.length,async()=>{
   hiddenTa.value=ck;
   const ok=await copyFromTextarea(hiddenTa);
   if(ok){b.textContent='✅ Đã copy '+(idx+1)+'/'+chunks.length;st.textContent='Đã copy phần '+(idx+1)+'/'+chunks.length+'. Hãy dán vào ô Nhập ở thẻ mới rồi quay lại copy phần tiếp theo.'}
   else{st.textContent='Không tự copy được phần '+(idx+1)+'/'+chunks.length+'. Hãy bấm Chọn tất cả hoặc Tải file JSON.'}
  });
  b.style.cssText='padding:7px 11px;font-size:12.5px';
  grid.append(b);
 });
 box.append(grid);
}
function applyImportedCharacter(parsed){
 const id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 const c={...parsed.char,id,mine:true};
 const list=load('chars',[]);list.push(c);save('chars',list);
 if(typeof CHARS!=='undefined'&&Array.isArray(CHARS))CHARS.push(c);
 const h=load('hist',{});h[id]=Array.isArray(parsed.hist)?parsed.hist:[];save('hist',h);
 hist[id]=h[id];
 if(parsed.optMem&&typeof parsed.optMem==='object'){
  const om=parsed.optMem;
  if(om.mem)opt['mem_'+id]=om.mem;
  if(om.auto)opt['auto_'+id]=om.auto;
  if(om.long)opt['long_'+id]=om.long;
  if(om.sum)opt['sum_'+id]=om.sum;
  if(om.address)opt['address_'+id]=om.address;
  if(om.pron)opt['pron_'+id]=om.pron;
  if(om.rule)opt['rule_'+id]=om.rule;
  if(om.rpworld)opt['rpworld_'+id]=om.rpworld;
  if(om.noSpeak!==undefined)opt['noSpeak_'+id]=om.noSpeak;
  if(om.noSpeakName)opt['noSpeakName_'+id]=om.noSpeakName;
  if(om.sceneCfg)opt['sceneCfg_'+id]=om.sceneCfg;
  if(om.dirList)opt['dirList_'+id]=om.dirList;
  save('opt',opt);
 }
 if(parsed.chatBg){const b=load('chatBgs',{});b[id]=parsed.chatBg;save('chatBgs',b)}
 if(Array.isArray(parsed.marks)&&parsed.marks.length){const m=load('marks',{});m[id]=parsed.marks;save('marks',m)}
 if(parsed.profiles&&typeof parsed.profiles==='object'){
  const ap=load('charProfiles',{});ap[id]=parsed.profiles;save('charProfiles',ap);
 }
 if(Array.isArray(parsed.saveSlots)&&parsed.saveSlots.length){
  const ss=load('saveSlots',{});ss[id]=parsed.saveSlots;save('saveSlots',ss);
 }
 return c;
}
function doCharExport(targetChar){
 const list=CHARS.filter(x=>x&&x.id&&x.id!=='__none__');
 if(!list.length)return toast('Chưa có nhân vật nào để xuất.');
 let selChar=(targetChar&&list.find(x=>x.id===targetChar.id))||(cur&&list.find(x=>x.id===cur.id))||list[0];
 const charSel=el('select',{style:'width:100%;margin:4px 0 8px'});
 list.forEach(x=>charSel.add(new Option(x.name+(x.mine?'':' (mặc định)'),x.id,false,x.id===selChar.id)));
 const keepCoverChk=el('input',{type:'checkbox',checked:true});
 const keepChatChk=el('input',{type:'checkbox',checked:false});
 const ta=el('textarea',{rows:5,style:'width:100%;font:11px ui-monospace,monospace;word-break:break-all'});
 const chunkBox=el('div',{});
 const st=el('p',{className:'cc-hint'});
 let json='',safe='nhanvat',ver=0;
 const rebuild=async()=>{
  const myV=++ver;
  const c=list.find(x=>x.id===charSel.value)||list[0];
  selChar=c;
  safe=String(c.name||'nhanvat').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'nhanvat';
  let outImg='';
  if(keepCoverChk.checked&&c.img)outImg=await tinyThumbDataUrl(c.img,320,0.72);
  if(myV!==ver)return;
  const rawChar=keepCoverChk.checked?{...c,img:outImg}:{...c,img:''};
  const rawHist=(load('hist',{})[c.id])||[];
  const outHist=keepChatChk.checked?rawHist:stripChatImgsInHist(rawHist);
  const ap=load('charProfiles',{});
  const ss=load('saveSlots',{});
  const rawBundle={
   app:'ChocoChat',type:'character',version:3,createdAt:new Date().toISOString(),
   char:rawChar,
   hist:outHist,
   optMem:{
    mem:opt['mem_'+c.id]||'',
    auto:opt['auto_'+c.id]||'',
    long:opt['long_'+c.id]||null,
    sum:opt['sum_'+c.id]||0,
    address:opt['address_'+c.id]||'',
    pron:opt['pron_'+c.id]||'',
    rule:opt['rule_'+c.id]||'',
    rpworld:opt['rpworld_'+c.id]||null,
    noSpeak:(opt['noSpeak_'+c.id]!==false),
    noSpeakName:opt['noSpeakName_'+c.id]||'',
    sceneCfg:opt['sceneCfg_'+c.id]||null,
    dirList:opt['dirList_'+c.id]||null
   },
   chatBg:keepCoverChk.checked?await tinyThumbDataUrl(((load('chatBgs',{})[c.id])||''),360,0.68):null,
   marks:(load('marks',{})[c.id])||[],
   profiles:ap[c.id]||null,
   saveSlots:Array.isArray(ss[c.id])?ss[c.id]:[]
  };
  if(myV!==ver)return;
  json=JSON.stringify(rawBundle);
  ta.value=json;
  buildChunkUi(chunkBox,st,()=>json,'Nhân vật "'+c.name+'"');
 };
 charSel.onchange=rebuild;
 keepCoverChk.onchange=rebuild;
 keepChatChk.onchange=rebuild;
 rebuild();
 const copyBtn=btn('📋 Sao chép toàn bộ (1 cục)',async()=>{
  const ok=await copyFromTextarea(ta);
  st.textContent=ok?'✅ Đã sao chép toàn bộ "'+selChar.name+'"! Nếu dán không ra trên điện thoại, hãy dùng các nút Copy từng phần ở trên.':'Không tự copy được — mình đã bôi đen sẵn, bạn bấm "Sao chép" trên menu điện thoại nhé.';
 });
 const selBtn=btn('⬚ Chọn tất cả',()=>{ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length)});
 const dlBtn=btn('⬇ Tải file JSON (Chrome)',()=>{
  if(downloadJson('nhanvat-'+safe+'.json',json))toast('Đã gửi yêu cầu tải file nhân vật.');
  else toast('Không thể xuất nhân vật.');
 });
 dialog('Xuất nhân vật (JSON)',
  el('label',{},'Chọn nhân vật muốn xuất',charSel),
  el('label',{style:'display:flex;align-items:center;margin:8px 0'},keepCoverChk,'Giữ ảnh bìa & nền (tự nén nhẹ)'),
  el('label',{style:'display:flex;align-items:center;margin:8px 0'},keepChatChk,'Kèm ảnh minh họa trong chat (có thể nặng)'),
  chunkBox,st,copyBtn,selBtn,dlBtn,ta);
}
function openCharImport(){
 const st=el('p',{className:'cc-hint',textContent:'Hỗ trợ dán 1 lần, dán TỪNG PHẦN [[CC:1/N]], HOẶC chọn file .json (tự nhận diện cả mã 1 nhân vật lẫn bản sao lưu toàn bộ).'});
 const chunkInfo=el('p',{className:'cc-hint',style:'color:#b8f5d6'});
 const pasteTa=el('textarea',{rows:5,placeholder:'Dán mã JSON hoặc từng phần [[CC:1/N]]...[[/CC]] vào đây...',style:'width:100%;font:11px ui-monospace,monospace'});
 const file=el('input',{type:'file',accept:'.json,application/json'});
 let parsed=null,chunkTotal=0,chunkMap={};
 const tryParseFull=raw=>{
  parsed=null;
  try{
   const j=JSON.parse(String(raw||'').trim());
   if(j.app==='ChocoChat'&&j.type==='character'&&j.char&&j.char.name){
    parsed=j;
    st.textContent='✅ Hợp lệ (nhân vật): "'+j.char.name+'" ('+(Array.isArray(j.hist)?j.hist.length:0)+' tin nhắn). Bấm Nhập ngay.';
    return true;
   }
   if(j.app==='ChocoChat'&&j.data&&typeof j.data==='object'){
    parsed=j;
    const nc=Array.isArray(j.data.chars)?j.data.chars.length:0,nh=j.data.hist?Object.keys(j.data.hist).length:0;
    st.textContent='✅ Hợp lệ (bản sao lưu toàn bộ): '+nc+' nhân vật, '+nh+' cuộc chat. Bấm Nhập ngay để khôi phục.';
    return true;
   }
   throw Error('Không phải mã JSON ChocoChat hợp lệ.');
  }catch(e){
   st.textContent='Chưa đọc được dữ liệu: '+e.message;
   return false;
  }
 };
 const consumeInput=raw=>{
  const txt=String(raw||'').trim();
  if(!txt)return;
  const re=/\[\[CC:(\d+)\/(\d+)\]\]([\s\S]*?)\[\[\/CC\]\]/g;
  let m,found=false;
  while((m=re.exec(txt))!==null){
   found=true;
   const i=+m[1],n=+m[2];
   if(chunkTotal&&chunkTotal!==n){chunkMap={};chunkTotal=n}
   else if(!chunkTotal)chunkTotal=n;
   chunkMap[i]=m[3];
  }
  if(found){
   const gotCount=Object.keys(chunkMap).length;
   const missing=[];
   for(let i=1;i<=chunkTotal;i++)if(!chunkMap[i])missing.push(i);
   if(missing.length){
    chunkInfo.textContent='Đã nhận '+gotCount+'/'+chunkTotal+' phần. Hãy dán tiếp phần: '+missing.join(', ')+' (ô đã tự làm trống để dán nhanh).';
    pasteTa.value='';
   }else{
    let joined='';
    for(let i=1;i<=chunkTotal;i++)joined+=chunkMap[i];
    chunkInfo.textContent='🎉 Đã ghép đủ '+chunkTotal+'/'+chunkTotal+' phần!';
    tryParseFull(joined);
   }
   return;
  }
  if(txt.startsWith('{'))tryParseFull(txt);
 };
 file.onchange=async()=>{const f=file.files&&file.files[0];if(!f)return;consumeInput(await f.text())};
 pasteTa.oninput=()=>{consumeInput(pasteTa.value)};
 const clearChunkBtn=btn('↺ Xóa bộ nhớ ghép',()=>{chunkTotal=0;chunkMap={};parsed=null;chunkInfo.textContent='';pasteTa.value='';st.textContent='Đã làm mới. Sẵn sàng dán lại từ đầu.'});
 dialog('Nhập / Khôi phục nhân vật',st,chunkInfo,pasteTa,file,
  el('div',{style:'display:flex;gap:8px;flex-wrap:wrap'},
   btn('Nhập ngay',async()=>{
    if(!parsed&&pasteTa.value.trim())consumeInput(pasteTa.value);
    if(!parsed){st.textContent='Hãy dán đủ mã JSON (hoặc đủ các phần) trước.';return}
    if(parsed.mediaVault&&typeof window.chocoIdbImportAll==='function'){
     st.textContent='⏳ Đang khôi phục ảnh Hồ sơ NV/NPC vào bộ nhớ máy…';
     await window.chocoIdbImportAll(parsed.mediaVault);
    }
    if(parsed.type==='character'){
     const c=applyImportedCharacter(parsed);
     $('dlg').close();
     if(typeof home==='function')home();
     toast('✅ Đã nhập thành công "'+c.name+'"!');
    }else if(parsed.data){
     const keys=['rules','css','hist','opt','cfg','persona','personas','activePersonaId','saveSlots','charProfiles','chars','likes','draft','hiddenDefaults','homeBg','cmds','chatBgs','marks'];
     try{
      Object.entries(parsed.data).forEach(([k,v])=>{if(keys.includes(k)){if(typeof window.chocoDataIdbSet==='function'&&typeof window.chocoDataIdbIsBig==='function'&&window.chocoDataIdbIsBig(k)){window.chocoDataIdbSet(k,v,true)}else{localStorage.setItem(k,JSON.stringify(v))}}});
      localStorage.setItem('dbPreferLocal','1');
      const nImg=parsed.mediaVault?Object.keys(parsed.mediaVault).length:0;
      if(!nImg&&parsed.data&&parsed.data.charProfiles&&JSON.stringify(parsed.data.charProfiles).includes('idb://')){
       toast('⚠ File sao lưu này thiếu dữ liệu ảnh gốc (mediaVault). Hãy xuất lại bằng nút ⬇ Tải file JSON (Chrome).');
      }
      toast('Đã khôi phục bản sao lưu'+(nImg?' (kèm '+nImg+' ảnh)':'')+'! Đang tải lại…');
      setTimeout(()=>location.reload(),700);
     }catch{st.textContent='Không ghi được dữ liệu, bộ nhớ trình duyệt có thể đầy.'}
    }
   }),
   clearChunkBtn));
}
(()=>{
 const oc=chat;chat=async function(...a){const t=await oc.apply(this,a);bumpUsage(t);return t};
 const ocs=chatStream;chatStream=async function(...a){const t=await ocs.apply(this,a);bumpUsage(t);return t};
 const os=show;show=function(){const r=os.apply(this,arguments);applyChatBg();return r};
 const ob=bubble;
 bubble=function(m,i){
  const d=ob.call(this,m,i);
  if(i!==undefined&&m&&m.content&&m.role!=='ui'){
   const key=String(m.content).slice(0,120);
   const marked=()=>(load('marks',{})[cur.id]||[]).some(x=>x.t===key);
   const star=document.createElement('button');
   star.type='button';star.className='mark-btn';star.textContent=marked()?'★':'☆';
   star.setAttribute('aria-label','Đánh dấu tin nhắn');
   star.onclick=e=>{
    e.stopPropagation();
    const all=load('marks',{});const before=all[cur.id]||[];
    const arr=before.filter(x=>x.t!==key);
    if(arr.length===before.length)arr.push({t:key});
    all[cur.id]=arr;save('marks',all);
    star.textContent=marked()?'★':'☆';
  };
   d.append(star);
  }
  return d;
 };
})();
