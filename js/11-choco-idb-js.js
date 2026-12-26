(function(){
 const DB_NAME='ChocoChatMediaDB';
 const STORE='media';
 const cache=new Map();
 let dbPromise=null;
 let offloadTimer=null;

 function openDb(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   try{
    if(!window.indexedDB)return reject(new Error('No IndexedDB'));
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{
     const db=req.result;
     if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error||new Error('IndexedDB open error'));
   }catch(e){reject(e)}
  });
  return dbPromise;
 }

 window.chocoIdbPeek=function(ref){
  return cache.get(ref)||'';
 };

 window.chocoIdbPut=async function(dataUrl){
  if(!dataUrl||typeof dataUrl!=='string'||!dataUrl.startsWith('data:image/'))return dataUrl;
  const id='m_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
  const ref='idb://'+id;
  cache.set(ref,dataUrl);
  try{
   const db=await openDb();
   await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite');
    tx.objectStore(STORE).put({id,data:dataUrl,ts:Date.now(),bytes:dataUrl.length});
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error);
   });
   return ref;
  }catch(e){
   console.warn('IndexedDB put failed, keeping inline:',e);
   return dataUrl;
  }
 };

 window.chocoIdbGet=async function(ref){
  if(!ref||!String(ref).startsWith('idb://'))return ref||'';
  if(cache.has(ref))return cache.get(ref);
  const id=String(ref).slice(6);
  try{
   const db=await openDb();
   const data=await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readonly');
    const req=tx.objectStore(STORE).get(id);
    req.onsuccess=()=>resolve(req.result?req.result.data:'');
    req.onerror=()=>reject(req.error);
   });
   if(data)cache.set(ref,data);
   return data||'';
  }catch(e){
   return '';
  }
 };

 window.chocoIdbDelete=async function(ref){
  if(!ref||!String(ref).startsWith('idb://'))return;
  cache.delete(ref);
  const id=String(ref).slice(6);
  try{
   const db=await openDb();
   await new Promise((resolve)=>{
    const tx=db.transaction(STORE,'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>resolve();
   });
  }catch{}
 };

 window.chocoIdbExportAll=async function(filterRefs){
  const out={};
  try{
   const db=await openDb();
   const rows=await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readonly');
    const req=tx.objectStore(STORE).getAll();
    req.onsuccess=()=>resolve(req.result||[]);
    req.onerror=()=>reject(req.error);
   });
   const allow=Array.isArray(filterRefs)&&filterRefs.length?new Set(filterRefs):null;
   rows.forEach(r=>{
    if(!r||!r.id||!r.data)return;
    const ref='idb://'+r.id;
    if(allow&&!allow.has(ref))return;
    out[ref]=r.data;
   });
  }catch(e){console.warn('IndexedDB export failed:',e);}
  return out;
 };

 window.chocoIdbImportAll=async function(map){
  if(!map||typeof map!=='object')return 0;
  const entries=Object.entries(map).filter(([k,v])=>k&&String(k).startsWith('idb://')&&typeof v==='string'&&v.startsWith('data:image/'));
  if(!entries.length)return 0;
  entries.forEach(([k,v])=>cache.set(k,v));
  try{
   const db=await openDb();
   await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite');
    const st=tx.objectStore(STORE);
    entries.forEach(([k,v])=>{
     const id=String(k).slice(6);
     st.put({id,data:v,ts:Date.now(),bytes:v.length});
    });
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(tx.error);
   });
  }catch(e){console.warn('IndexedDB import failed:',e);}
  return entries.length;
 };

 window.chocoIdbStats=async function(){
  try{
   const db=await openDb();
   return await new Promise((resolve)=>{
    const tx=db.transaction(STORE,'readonly');
    const req=tx.objectStore(STORE).getAll();
    req.onsuccess=()=>{
     const rows=req.result||[];
     const bytes=rows.reduce((sum,r)=>sum+((r&&r.data)?r.data.length:0),0);
     resolve({count:rows.length,bytes});
    };
    req.onerror=()=>resolve({count:0,bytes:0});
   });
  }catch{return {count:0,bytes:0}}
 };

 window.chocoHydrateImages=function(root){
  const scope=root||document;
  const imgs=scope.querySelectorAll('img[data-idb]');
  imgs.forEach(img=>{
   const ref=img.getAttribute('data-idb');
   if(!ref)return;
   const hit=cache.get(ref);
   if(hit){
    if(img.src!==hit)img.src=hit;
    img.classList.remove('idb-pending');
    img.style.minHeight='';
    return;
   }
   window.chocoIdbGet(ref).then(data=>{
    if(data){
     img.src=data;
     img.classList.remove('idb-pending');
     img.style.minHeight='';
     img.style.background='';
    }
   });
  });
 };

 let migrating=false;
 window.chocoMigrateAllImages=async function(silent){
  if(migrating||typeof hist==='undefined'||!hist)return 0;
  migrating=true;
  let moved=0;
  try{
   const re=/<image>(data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+)<\/image>/gi;
   for(const cid of Object.keys(hist)){
    const arr=hist[cid];
    if(!Array.isArray(arr))continue;
    for(const m of arr){
     if(!m||typeof m.content!=='string'||!m.content.includes('data:image/'))continue;
     const matches=[...m.content.matchAll(re)];
     for(const mt of matches){
      const rawData=mt[1];
      const ref=await window.chocoIdbPut(rawData);
      if(ref&&ref.startsWith('idb://')){
       m.content=m.content.replace(rawData,ref);
       moved++;
      }
     }
    }
   }
   if(moved>0){
    if(typeof window.chocoDataIdbSet==='function'){window.chocoDataIdbSet('hist',hist)}else{try{localStorage.setItem('hist',JSON.stringify(hist))}catch(e){}}
    if(!silent&&typeof toast==='function')toast('Đã chuyển '+moved+' ảnh sang IndexedDB — giải phóng đáng kể bộ nhớ ~5 MB!');
    if(typeof show==='function'&&typeof cur!=='undefined'&&cur&&!document.getElementById('app').hidden){
     try{show()}catch{}
    }
   }
  }finally{migrating=false}
  return moved;
 };

 window.chocoScheduleOffload=function(){
  clearTimeout(offloadTimer);
  offloadTimer=setTimeout(()=>{window.chocoMigrateAllImages(true)},450);
 };

 function compressStoredDataUrl(dataUrl,maxDim,quality){
  return new Promise((resolve)=>{
   if(!dataUrl||typeof dataUrl!=='string'||!dataUrl.startsWith('data:image/'))return resolve(dataUrl);
   if(dataUrl.length<75000)return resolve(dataUrl);
   const img=new Image();
   img.onload=()=>{
    try{
     const w=img.width||1,h=img.height||1;
     const scale=Math.min(1,maxDim/Math.max(w,h));
     const c=document.createElement('canvas');
     c.width=Math.max(1,Math.round(w*scale));
     c.height=Math.max(1,Math.round(h*scale));
     const ctx=c.getContext('2d');
     ctx.fillStyle='#111118';
     ctx.fillRect(0,0,c.width,c.height);
     ctx.drawImage(img,0,0,c.width,c.height);
     const out=c.toDataURL('image/jpeg',quality||0.76);
     resolve(out.length<dataUrl.length?out:dataUrl);
    }catch{resolve(dataUrl)}
   };
   img.onerror=()=>resolve(dataUrl);
   img.src=dataUrl;
  });
 }

 window.chocoOptimizeLocalStorage=async function(silent){
  let savedBytes=0,touched=0;
  const shrinkKey=async(val,maxDim,q)=>{
   if(typeof val!=='string'||!val.startsWith('data:image/')||val.length<75000)return val;
   const out=await compressStoredDataUrl(val,maxDim,q);
   if(out.length<val.length){savedBytes+=(val.length-out.length)*2;touched++}
   return out;
  };
  // 1. Move any inline chat images to IndexedDB first
  const moved=await window.chocoMigrateAllImages(true);
  // 2. Compress heavy PNG/JPEG portraits in charProfiles
  try{
   const cp=typeof load==='function'?load('charProfiles',{}):JSON.parse(localStorage.getItem('charProfiles')||'{}');
   if(cp&&typeof cp==='object'){
    let changed=false;
    for(const cid of Object.keys(cp)){
     const list=cp[cid];if(!list||typeof list!=='object')continue;
     for(const name of Object.keys(list)){
      const prof=list[name];
      if(prof&&prof.img){
       const nImg=await shrinkKey(prof.img,420,0.75);
       if(nImg!==prof.img){prof.img=nImg;changed=true}
      }
     }
    }
    if(changed){if(typeof window.chocoDataIdbSet==='function'){window.chocoDataIdbSet('charProfiles',cp)}else{localStorage.setItem('charProfiles',JSON.stringify(cp))};if(typeof charProfiles!=='undefined')Object.assign(charProfiles,cp)}
   }
  }catch(e){}
  // 3. Compress bot covers in chars
  try{
   const chars=JSON.parse(localStorage.getItem('chars')||'[]');
   if(Array.isArray(chars)){
    let changed=false;
    for(const c of chars){
     if(c&&c.img){
      const nImg=await shrinkKey(c.img,520,0.78);
      if(nImg!==c.img){c.img=nImg;changed=true;if(typeof cur!=='undefined'&&cur&&cur.id===c.id)cur.img=nImg}
     }
    }
    if(changed)localStorage.setItem('chars',JSON.stringify(chars));
   }
  }catch(e){}
  // 4. Compress chat backgrounds
  try{
   const bgs=JSON.parse(localStorage.getItem('chatBgs')||'{}');
   if(bgs&&typeof bgs==='object'){
    let changed=false;
    for(const k of Object.keys(bgs)){
     const nImg=await shrinkKey(bgs[k],540,0.74);
     if(nImg!==bgs[k]){bgs[k]=nImg;changed=true}
    }
    if(changed)localStorage.setItem('chatBgs',JSON.stringify(bgs));
   }
  }catch(e){}
  // 5. Compress Persona portraits
  try{
   const p=JSON.parse(localStorage.getItem('persona')||'null');
   if(p&&p.img){
    const nImg=await shrinkKey(p.img,420,0.75);
    if(nImg!==p.img){p.img=nImg;localStorage.setItem('persona',JSON.stringify(p));if(typeof me!=='undefined'&&me)me.img=nImg}
   }
   const ps=JSON.parse(localStorage.getItem('personas')||'[]');
   if(Array.isArray(ps)){
    let changed=false;
    for(const item of ps){
     if(item&&item.img){
      const nImg=await shrinkKey(item.img,420,0.75);
      if(nImg!==item.img){item.img=nImg;changed=true}
     }
    }
    if(changed)localStorage.setItem('personas',JSON.stringify(ps));
   }
  }catch(e){}
  // 6. Compress reference images inside opt (styleRefImg, imgRef_*)
  try{
   const o=JSON.parse(localStorage.getItem('opt')||'{}');
   if(o&&typeof o==='object'){
    let changed=false;
    for(const k of Object.keys(o)){
     if((k==='styleRefImg'||k.startsWith('imgRef_'))&&typeof o[k]==='string'){
      const nImg=await shrinkKey(o[k],520,0.75);
      if(nImg!==o[k]){o[k]=nImg;changed=true;if(typeof opt!=='undefined')opt[k]=nImg}
     }
    }
    if(changed)localStorage.setItem('opt',JSON.stringify(o));
   }
  }catch(e){}
  // 7. Also compress meBgImg in chatLook if huge
  try{
   const lk=JSON.parse(localStorage.getItem('chatLook')||'{}');
   if(lk&&lk.meBgImg){
    const nImg=await shrinkKey(lk.meBgImg,480,0.72);
    if(nImg!==lk.meBgImg){lk.meBgImg=nImg;localStorage.setItem('chatLook',JSON.stringify(lk))}
   }
  }catch(e){}
  const savedMb=(savedBytes/1048576).toFixed(2);
  if(!silent&&typeof toast==='function'){
   if(moved>0||touched>0)toast('Đã tối ưu xong! Chuyển '+moved+' ảnh sang IndexedDB & nén '+touched+' ảnh nền/chân dung (giảm ~'+savedMb+' MB).');
   else toast('Bộ nhớ đã gọn tối đa rồi!');
  }
  return {moved,touched,savedBytes};
 };

 function getKeyBreakdown(){
  const labelMap={hist:'Lịch sử chat (chữ)',charProfiles:'Hồ sơ NV/NPC',chars:'Nhân vật & ảnh bìa',chatBgs:'Ảnh nền chat',personas:'Danh sách Persona',persona:'Persona chính',opt:'Cài đặt & ảnh mẫu',saveSlots:'Save Slots',chatLook:'Giao diện chat'};
  const rows=[];
  try{
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    const v=localStorage.getItem(k)||'';
    const bytes=((k?k.length:0)+v.length)*2;
    if(bytes<4096)continue;
    rows.push({key:k,label:labelMap[k]||k,bytes});
   }
  }catch{}
  rows.sort((a,b)=>b.bytes-a.bytes);
  return rows.slice(0,7);
 }

 window.openStorageManager=async function(){
  const dlg=document.getElementById('dlg');if(!dlg)return;
  const lsBytes=typeof getStorageUsageBytes==='function'?getStorageUsageBytes():0;
  const lsMb=(lsBytes/1048576).toFixed(2);
  const pct=Math.min(100,Math.round((lsBytes/5242880)*100));
  const idb=await window.chocoIdbStats();
  const idbMb=(idb.bytes/1048576).toFixed(2);
  let estTxt='';
  try{
   if(navigator.storage&&navigator.storage.estimate){
    const est=await navigator.storage.estimate();
    if(est.quota)estTxt=' / ~'+(est.quota/1048576/1024>=1?(est.quota/1073741824).toFixed(1)+' GB':Math.round(est.quota/1048576)+' MB');
   }
  }catch{}

  const title=el('h3',{textContent:'💾 Bộ nhớ & Kho ảnh IndexedDB'});
  const desc=el('p',{className:'rq-hint',textContent:'Ảnh AI trong khung chat nằm trong IndexedDB (rất rộng). Ảnh bìa/chân dung NPC được nén JPEG siêu nhẹ để localStorage luôn thoáng!'});

  const lsBox=el('div',{className:'rq-sec'},
   el('h4',{textContent:'localStorage (chữ, nhân vật, chân dung, cài đặt)'}),
   el('div',{style:'font-size:14px;font-weight:600;margin-bottom:6px'},lsMb+' MB / ~5 MB ('+pct+'%)'),
   el('div',{style:'height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-bottom:8px'},
    el('div',{style:'height:100%;width:'+pct+'%;background:'+(pct>80?'#f87171':pct>55?'#fbbf24':'#34d399')})
   )
  );
  const brk=getKeyBreakdown();
  if(brk.length){
   const list=el('div',{style:'display:flex;flex-direction:column;gap:4px;margin-top:6px'});
   brk.forEach(r=>{
    const mb=r.bytes>=102400?(r.bytes/1048576).toFixed(2)+' MB':Math.round(r.bytes/1024)+' KB';
    list.append(el('div',{style:'display:flex;justify-content:space-between;font-size:12px;opacity:.88'},
     el('span',{textContent:r.label}),
     el('span',{style:'font-weight:600;color:'+(r.bytes>1048576?'#fca5a5':'#bae6fd'),textContent:mb})
    ));
   });
   lsBox.append(list);
  }

  const idbBox=el('div',{className:'rq-sec'},
   el('h4',{textContent:'IndexedDB (kho ảnh AI trong hội thoại)'}),
   el('div',{style:'font-size:14px;font-weight:600'},idb.count+' ảnh đang lưu · '+idbMb+' MB'+estTxt),
   el('p',{className:'rq-hint',style:'margin-top:4px',textContent:'Ảnh trong kho vẫn hiện đầy đủ trong khung chat và Album ảnh.'})
  );

  const acts=el('div',{className:'rq-row',style:'flex-wrap:wrap;margin-top:8px'},
   btn('⚡ Tối ưu & Nén gọn toàn bộ ảnh',async()=>{
    await window.chocoOptimizeLocalStorage(false);
    window.openStorageManager();
   },'send'),
   btn('Đóng',()=>dlg.close())
  );
  dlg.replaceChildren(title,desc,lsBox,idbBox,acts);
  if(!dlg.open)dlg.showModal();
 };

 // Observe #log to hydrate any idb:// images instantly
 const obsLog=()=>{
  const log=document.getElementById('log');
  if(!log||log.dataset.idbObs)return;
  log.dataset.idbObs='1';
  new MutationObserver(()=>window.chocoHydrateImages(log)).observe(log,{childList:true,subtree:true});
  window.chocoHydrateImages(log);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',obsLog);
 else obsLog();
 setTimeout(()=>{obsLog();if(typeof getStorageUsageBytes==='function'&&getStorageUsageBytes()>=2200000)window.chocoOptimizeLocalStorage(true);else window.chocoMigrateAllImages(true)},900);
})();
