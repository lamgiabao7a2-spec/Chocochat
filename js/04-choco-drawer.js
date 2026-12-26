(()=>{
 const $=id=>document.getElementById(id);
 const bg=document.createElement('div');bg.id='drawerBg';
 const dr=document.createElement('aside');dr.id='drawer';
 const close=()=>{dr.classList.remove('open');bg.classList.remove('open')};
 const openDr=()=>{renderRecent();dr.classList.add('open');bg.classList.add('open')};
 const item=(label,fn,cls)=>{const b=document.createElement('button');b.className='dr-item'+(cls?' '+cls:'');b.textContent=label;b.onclick=()=>{close();fn()};return b};
 const openChar=c=>{cur=c;$('home').hidden=true;$('app').hidden=false;show()};
 const rdL=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 function applyHomeBg(){
  const src=rdL('homeBg','');
  let st=document.getElementById('homeBgStyle');
  if(!st){st=document.createElement('style');st.id='homeBgStyle';st.textContent='#homeBgLayer{position:fixed;inset:0;z-index:0;pointer-events:none;background:center/cover no-repeat;opacity:.45;display:none}body:has(#home:not([hidden])) #homeBgLayer.on{display:block}#home{position:relative;z-index:1}';document.head.append(st)}
  let layer=document.getElementById('homeBgLayer');
  if(!layer){layer=document.createElement('div');layer.id='homeBgLayer';document.body.prepend(layer)}
  layer.style.backgroundImage=src?'url("'+String(src).replace(/"/g,'%22')+'")':'none';
  layer.classList.toggle('on',!!src);
 }
 function openRestore(){
  let parsed=null,armed=false;
  const st=document.createElement('p');st.textContent='Chọn file .json HOẶC dán trực tiếp mã sao lưu vào ô bên dưới để khôi phục (dùng tốt trong Gemini Canvas).';
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';
  const pasteTa=document.createElement('textarea');pasteTa.rows=6;pasteTa.placeholder='Dán mã JSON sao lưu vào đây...';pasteTa.style.cssText='width:100%;font:11px ui-monospace,monospace';
  const checkRaw=raw=>{
   armed=false;parsed=null;
   try{
    const j=JSON.parse(String(raw||'').trim());
    if(j.app!=='ChocoChat'||!j.data||typeof j.data!=='object')throw Error('Không phải bản sao lưu ChocoChat hợp lệ.');
    parsed=j;
    const nc=Array.isArray(j.data.chars)?j.data.chars.length:0,nh=j.data.hist?Object.keys(j.data.hist).length:0;
    st.textContent='Dữ liệu hợp lệ: '+nc+' nhân vật, '+nh+' cuộc trò chuyện. Bấm Khôi phục, rồi bấm lần nữa để xác nhận.';
   }catch(e){st.textContent='Không đọc được dữ liệu: '+e.message}
  };
  file.onchange=async()=>{const f=file.files&&file.files[0];if(!f)return;checkRaw(await f.text())};
  pasteTa.oninput=()=>{if(pasteTa.value.trim().startsWith('{'))checkRaw(pasteTa.value)};
  dialog('Khôi phục dữ liệu',st,pasteTa,file,btn('Khôi phục',()=>{
   if(!parsed&&pasteTa.value.trim())checkRaw(pasteTa.value);
   if(!parsed){st.textContent='Hãy dán mã sao lưu hoặc chọn file JSON trước.';return}
   if(!armed){armed=true;st.textContent='Bấm Khôi phục lần nữa để thay dữ liệu hiện tại.';return}
   const keys=['rules','css','hist','opt','cfg','persona','personas','activePersonaId','saveSlots','charProfiles','chars','likes','draft','hiddenDefaults','homeBg','cmds','chatBgs','marks'];
   (async()=>{
    try{
     let nImg=0;
     if(parsed.mediaVault&&typeof window.chocoIdbImportAll==='function'){
      st.textContent='⏳ Đang khôi phục ảnh vào bộ nhớ IndexedDB…';
      nImg=await window.chocoIdbImportAll(parsed.mediaVault);
     }
     Object.entries(parsed.data).forEach(([k,v])=>{if(keys.includes(k)){if(typeof window.chocoDataIdbSet==='function'&&typeof window.chocoDataIdbIsBig==='function'&&window.chocoDataIdbIsBig(k)){window.chocoDataIdbSet(k,v,true)}else{localStorage.setItem(k,JSON.stringify(v))}}});
     localStorage.setItem('dbPreferLocal','1');
     if(!nImg&&parsed.data&&parsed.data.charProfiles&&JSON.stringify(parsed.data.charProfiles).includes('idb://')){
      toast('⚠ File sao lưu này thiếu dữ liệu ảnh gốc (mediaVault). Hãy xuất lại bằng nút ⬇ Tải file JSON.');
     }else{
      toast('Đã khôi phục dữ liệu'+(nImg?' (kèm '+nImg+' ảnh IndexedDB)':'')+'! Đang tải lại…');
     }
    }catch(e){
     st.textContent='Không ghi được dữ liệu: '+(e&&e.message?e.message:'bộ nhớ trình duyệt có thể đầy.');
     return;
    }
    setTimeout(()=>location.reload(),350);
   })();
  }));
 }
 window.openRestore=openRestore;
 function openHomeBg(){
  const cur=rdL('homeBg','');
  const url=document.createElement('input');url.type='url';url.placeholder='Dán link ảnh (https://…)';url.value=String(cur).startsWith('https://')?cur:'';
  url.style.cssText='width:100%;box-sizing:border-box;padding:10px;border-radius:12px;background:#0b0c12;color:#fff;border:1px solid #ffffff24';
  const file=document.createElement('input');file.type='file';file.accept='image/*';
  const st=document.createElement('p');st.textContent=cur?'Đang dùng nền hiện tại. Nền chỉ hiện ở trang chủ.':'Chưa có nền. Nền chỉ hiện ở trang chủ.';
  const saveBg=v=>{localStorage.setItem('homeBg',JSON.stringify(v));applyHomeBg()};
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
    try{saveBg(data);st.textContent='Đã đặt nền từ ảnh.'}catch{st.textContent='Không lưu được ảnh này.'}
   };
   img.onerror=()=>{URL.revokeObjectURL(u);st.textContent='Không đọc được file ảnh này.'};
   img.src=u;
  };
  dialog('Nền trang chủ',st,url,file,
   btn('Dùng link này',()=>{const v=url.value.trim();if(v&&!/^https:\/\//.test(v)){st.textContent='Link phải bắt đầu bằng https://';return}saveBg(v);$('dlg').close()}),
   btn('Xóa nền',()=>{localStorage.removeItem('homeBg');applyHomeBg();$('dlg').close()}));
 }
 const logo=document.createElement('div');logo.className='dr-logo';logo.innerHTML='Choco<span>Chat</span>';
 const recentWrap=document.createElement('div');
 function renderRecent(){
  recentWrap.replaceChildren();
  const h=document.createElement('div');h.className='dr-h';h.textContent='Cuộc trò chuyện gần đây';recentWrap.append(h);
  const list=CHARS.filter(c=>(hist[c.id]||[]).some(m=>m.role==='user')).slice(0,8);
  if(!list.length){const p=document.createElement('div');p.className='dr-h';p.textContent='Chưa có cuộc trò chuyện nào.';recentWrap.append(p);return}
  list.forEach(c=>{const b=document.createElement('button');b.className='dr-recent';
   const av=document.createElement('span');av.className='dr-av';av.style.background=c.img?`url(${c.img}) center/cover`:(c.hue||'#4a3a70');
   const t=document.createElement('span');t.textContent=c.name;b.append(av,t);b.onclick=()=>{close();openChar(c)};recentWrap.append(b)});
 }
 dr.append(logo,
  item('🏠 Khám phá',()=>{}),
  item('👤 Persona',openPersona),
  item('＋ Tạo nhân vật',openCreateChoice,'primary'),
  item('🖼 Nền trang chủ',openHomeBg),
  item('⇪ Xuất nhân vật (JSON)',()=>doCharExport()),
  item('⇩ Nhập / Khôi phục nhân vật',()=>openCharImport()),
  item('⇧ Sao lưu dữ liệu',()=>doBackup()),
  item('⇩ Khôi phục dữ liệu',openRestore),
  item('⚙ API',()=>openApi()),
  recentWrap);
 bg.onclick=close;
 applyHomeBg();
 document.body.append(bg,dr);
 const home=$('home');
 if(home){
  const top=document.createElement('div');top.id='homeTop';
  const mb=document.createElement('button');mb.id='menuBtn';mb.textContent='☰';mb.setAttribute('aria-label','Menu');mb.onclick=openDr;
  const title=document.createElement('b');title.textContent='Khám phá';
  top.append(mb,title);home.insertBefore(top,home.firstChild);
 }
})();
