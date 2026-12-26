(function(){
 const DB_NAME='ChocoChatDataDB';
 const STORE='kv';
 const BIG_KEYS=new Set(['hist','charProfiles','saveSlots']);
 const kv=window._chocoKvCache=(window._chocoKvCache||{});
 const dirty=new Set();
 let dbPromise=null;
 let flushTimer=null;
 let idbHealthy=true;

 window.chocoDataIdbIsBig=function(k){return BIG_KEYS.has(k);};

 function openDataDb(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   try{
    if(!window.indexedDB)return reject(new Error('No IndexedDB'));
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{
     const db=req.result;
     if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'k'});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error||new Error('IndexedDB open error'));
   }catch(e){reject(e)}
  });
  return dbPromise;
 }

 async function idbPutKey(k,val){
  const db=await openDataDb();
  let bytes=0;
  try{bytes=JSON.stringify(val).length}catch(_){}
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.objectStore(STORE).put({k,val,ts:Date.now(),bytes});
   tx.oncomplete=()=>resolve();
   tx.onerror=()=>reject(tx.error||new Error('IDB put error'));
  });
  // Sau khi IDB lưu xong an toàn, dọn bản sao localStorage để giải phóng trần ~5 MB
  try{
   if(localStorage.getItem(k)!==null)localStorage.removeItem(k);
  }catch(_){}
 }

 async function idbGetKey(k){
  const db=await openDataDb();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readonly');
   const req=tx.objectStore(STORE).get(k);
   req.onsuccess=()=>resolve(req.result?req.result.val:undefined);
   req.onerror=()=>reject(req.error);
  });
 }

 window.chocoDataIdbFlush=async function(){
  if(flushTimer){clearTimeout(flushTimer);flushTimer=null;}
  if(!dirty.size)return true;
  const todo=[...dirty];
  dirty.clear();
  try{
   for(const k of todo){
    if(Object.prototype.hasOwnProperty.call(kv,k)){
     await idbPutKey(k,kv[k]);
    }
   }
   idbHealthy=true;
   return true;
  }catch(e){
   idbHealthy=false;
   console.warn('ChocoChatDataDB write failed, fallback localStorage:',e);
   for(const k of todo){
    try{localStorage.setItem(k,JSON.stringify(kv[k]))}catch(_){}
   }
   return false;
  }
 };

 window.chocoDataIdbSet=function(k,v,immediate){
  if(!BIG_KEYS.has(k)){
   try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}
   return;
  }
  kv[k]=v;
  if(k==='hist'&&typeof hist==='object'&&hist!==null&&v&&v!==hist){
   for(const oldK in hist)delete hist[oldK];
   Object.assign(hist,v);
  }
  dirty.add(k);
  if(!idbHealthy){
   try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}
   return;
  }
  if(immediate){
   window.chocoDataIdbFlush();
   return;
  }
  if(flushTimer)clearTimeout(flushTimer);
  flushTimer=setTimeout(()=>{window.chocoDataIdbFlush();},280);
 };

 window.chocoDataIdbStats=async function(){
  try{
   const db=await openDataDb();
   const rows=await new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readonly');
    const req=tx.objectStore(STORE).getAll();
    req.onsuccess=()=>resolve(req.result||[]);
    req.onerror=()=>reject(req.error);
   });
   const keys={};let totalBytes=0;
   rows.forEach(r=>{const b=r.bytes||0;keys[r.k]=b;totalBytes+=b;});
   return {ok:true,keys,totalBytes};
  }catch(e){
   return {ok:false,keys:{},totalBytes:0,error:String(e)};
  }
 };

 async function hydrate(){
  try{
   let changedHist=false;
   for(const k of BIG_KEYS){
    const fromIdb=await idbGetKey(k);
    if(fromIdb!==undefined){
     kv[k]=fromIdb;
     if(k==='hist'&&typeof hist==='object'&&hist!==null&&fromIdb&&typeof fromIdb==='object'){
      const prevLen=Object.keys(hist).reduce((s,cid)=>s+(Array.isArray(hist[cid])?hist[cid].length:0),0);
      for(const oldK in hist)delete hist[oldK];
      Object.assign(hist,fromIdb);
      const nextLen=Object.keys(hist).reduce((s,cid)=>s+(Array.isArray(hist[cid])?hist[cid].length:0),0);
      if(nextLen!==prevLen)changedHist=true;
     }
     try{if(localStorage.getItem(k)!==null)localStorage.removeItem(k);}catch(_){}
    }else{
     const raw=localStorage.getItem(k);
     if(raw!==null){
      try{
       const parsed=JSON.parse(raw);
       kv[k]=parsed;
       await idbPutKey(k,parsed);
      }catch(_){}
     }
    }
   }
   idbHealthy=true;
   window._chocoDataIdbReady=true;
   if(changedHist){
    const appEl=document.getElementById('app');
    if(appEl&&!appEl.hidden&&typeof show==='function'&&typeof cur!=='undefined'&&cur)show();
    const homeEl=document.getElementById('home');
    if(homeEl&&!homeEl.hidden&&typeof home==='function')home();
   }
  }catch(e){
   idbHealthy=false;
   window._chocoDataIdbReady=true;
   console.warn('ChocoChatDataDB hydrate fallback to localStorage:',e);
  }
 }

 window.addEventListener('pagehide',()=>{if(dirty.size)window.chocoDataIdbFlush();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty.size)window.chocoDataIdbFlush();});
 window.chocoDataIdbReady=hydrate();
})();
