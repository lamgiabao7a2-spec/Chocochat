(()=>{
 const normK=(s)=>typeof normNpcName==='function'?normNpcName(s):String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
 function parseAffinityNum(val){
  if(val===null||val===undefined)return null;
  const s=String(val).trim();
  if(!s)return null;
  const mSlash=s.match(/(-?\d{1,3})\s*\/\s*100/);
  if(mSlash)return Math.max(0,Math.min(100,parseInt(mSlash[1],10)));
  const mNum=s.match(/^\s*(-?\d{1,3})\b/);
  if(mNum)return Math.max(0,Math.min(100,parseInt(mNum[1],10)));
  return null;
 }
 function extractAffinityFromHistory(cid,name){
  const h=(typeof hist!=='undefined'&&Array.isArray(hist[cid]))?hist[cid]:[];
  const nk=normK(name);
  if(!nk)return null;
  const parts=nk.split(/\s+/).filter(Boolean);
  const shortN=parts.length>1?parts[parts.length-1]:nk;
  for(let i=h.length-1;i>=0;i--){
   const m=h[i];if(!m||m.role!=='assistant'||typeof m.content!=='string')continue;
   const blocks=[...(m.content.match(/<(?:status|scene)>[\s\S]*?<\/(?:status|scene)>/gi)||[])];
   if(!blocks.length)continue;
   const txt=blocks.join('\n');
   for(const line of txt.split(/\n/)){
    const ln=normK(line);
    if(!ln.includes(nk)&&!(shortN.length>=3&&ln.includes(shortN)))continue;
    const ms=line.match(/(-?\d{1,3})\s*\/\s*100/);
    if(ms)return Math.max(0,Math.min(100,parseInt(ms[1],10)));
    const mc=line.match(/[:：]\s*(-?\d{1,3})(?!\d)/);
    if(mc)return Math.max(0,Math.min(100,parseInt(mc[1],10)));
   }
  }
  return null;
 }
 function affMeta(v){
  if(v>=85)return {lbl:'Si mê / Gắn bó',col:'linear-gradient(90deg,#f472b6,#fbbf24)'};
  if(v>=65)return {lbl:'Động lòng',col:'linear-gradient(90deg,#fb7185,#f9a8d4)'};
  if(v>=40)return {lbl:'Thân thiết',col:'linear-gradient(90deg,#38bdf8,#818cf8)'};
  if(v>=20)return {lbl:'Quen biết',col:'linear-gradient(90deg,#64748b,#7dd3fc)'};
  return {lbl:'Cảnh giác / Xa lạ',col:'linear-gradient(90deg,#475569,#94a3b8)'};
 }
 function saveAffinityVal(cid,charName,val){
  const clamped=Math.max(0,Math.min(100,Math.round(val)));
  const ap=typeof getProfilesMap==='function'?getProfilesMap():(typeof load==='function'?load('charProfiles',{}):{});
  if(!ap[cid])ap[cid]={};
  const fk=normK(charName)||charName.toLowerCase();
  const ex=ap[cid][fk]||{};
  ex.affinity=clamped+'/100';
  if(!ex.name)ex.name=charName;
  ap[cid][fk]=ex;
  if(typeof save==='function')save('charProfiles',ap);
  else if(typeof window.chocoDataIdbSet==='function')window.chocoDataIdbSet('charProfiles',ap);else localStorage.setItem('charProfiles',JSON.stringify(ap));
  return clamped;
 }
 function makeAffAvatar(item){
  const srcImg=item.img||'';
  if(srcImg){
   const pos=(item.imgPos&&typeof item.imgPos==='object')?item.imgPos:{x:50,y:15,z:1};
   const x=Number.isFinite(+pos.x)?+pos.x:50;
   const y=Number.isFinite(+pos.y)?+pos.y:15;
   const z=Number.isFinite(+pos.z)?+pos.z:1;
   const w=document.createElement('span');w.className='aff-av';
   const im=document.createElement('img');im.src=srcImg;im.alt=item.name||'';
   im.style.cssText=`width:100%;height:100%;object-fit:cover;object-position:${x}% ${y}%;transform-origin:${x}% ${y}%;transform:scale(${z});display:block`;
   w.append(im);return w;
  }
  const d=document.createElement('div');d.className='aff-av';
  d.textContent=String(item.name||'?').trim().charAt(0).toUpperCase();
  return d;
 }
 window.openAffinityBoard=function(){
  if(typeof cur==='undefined'||!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
  const cid=cur.id;
  const apAll=typeof getProfilesMap==='function'?getProfilesMap():{};
  const cp=(apAll[cid]&&typeof apAll[cid]==='object')?apAll[cid]:{};
  const map=new Map();
  const add=(name,info)=>{
   const n=String(name||'').trim();if(!n)return;
   const nk=normK(n);if(!nk)return;
   const p=cp[nk]||{};
   const curObj=map.get(nk)||{name:n,img:'',imgPos:null,rel:'',bio:'',note:'',affinity:null,srcVal:''};
   if(info){
    ['img','rel','bio','note'].forEach(k=>{if(info[k]&&!curObj[k])curObj[k]=info[k]});
    if(info.imgPos&&!curObj.imgPos)curObj.imgPos=info.imgPos;
    if(info.affinity&&!curObj.srcVal)curObj.srcVal=info.affinity;
   }
   ['img','rel','bio','note'].forEach(k=>{if(p[k])curObj[k]=p[k]});
   if(p.imgPos)curObj.imgPos=p.imgPos;
   if(p.affinity)curObj.srcVal=p.affinity;
   if(curObj.affinity===null){
    const n1=parseAffinityNum(curObj.srcVal);
    const n2=extractAffinityFromHistory(cid,curObj.name);
    curObj.affinity=n1!==null?n1:(n2!==null?n2:50);
    curObj.autoDetected=n1===null&&n2!==null;
   }
   map.set(nk,curObj);
  };
  if(cur.name)add(cur.name,{img:cur.img||'',bio:cur.bio||''});
  if(typeof parseCast==='function')parseCast(cur.cast).forEach(x=>add(x.name,x));
  if(typeof rpWorld==='function'){
   const rw=rpWorld();
   if(rw&&Array.isArray(rw.characters))rw.characters.forEach(x=>{if(x&&x.status!=='dead')add(x.name,x)});
  }
  Object.entries(cp).forEach(([k,p])=>{if(p&&p.name)add(p.name,p)});
  const list=[...map.values()].sort((a,b)=>(b.affinity||0)-(a.affinity||0));
  const box=el('div',{style:'display:grid;gap:9px;max-height:58vh;overflow:auto;padding-right:2px;margin:8px 0'});
  const paint=()=>{
   box.replaceChildren();
   if(!list.length){
    box.append(el('p',{className:'cc-hint',textContent:'Chưa có nhân vật nào. Hãy vào Hồ sơ nhân vật để thêm.'}));
    return;
   }
   list.forEach(item=>{
    const meta=affMeta(item.affinity);
    const card=el('div',{className:'aff-card'});
    const top=el('div',{className:'aff-top'});
    const info=el('div',{style:'flex:1;min-width:0'});
    const nmRow=el('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:6px'});
    nmRow.append(el('b',{style:'font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis',textContent:item.name}));
    const scoreEl=el('span',{style:'font-size:13px;font-weight:700;color:#fde68a;font-variant-numeric:tabular-nums',textContent:item.affinity+'/100'});
    nmRow.append(scoreEl);
    const sub=el('div',{style:'font-size:11.5px;opacity:.75;margin-top:2px',textContent:meta.lbl+(item.rel?' · '+item.rel:'')+(item.autoDetected?' · (tự đọc từ truyện)':'')});
    info.append(nmRow,sub);
    top.append(makeAffAvatar(item),info);
    const barBg=el('div',{className:'aff-bar-bg'});
    const barFill=el('div',{className:'aff-bar-fill'});
    barFill.style.width=item.affinity+'%';
    barFill.style.background=meta.col;
    barBg.append(barFill);
    const ctl=el('div',{className:'aff-ctl'});
    const btnsL=el('div',{style:'display:flex;gap:5px'});
    const upd=(nv)=>{
     item.affinity=saveAffinityVal(cid,item.name,nv);
     item.autoDetected=false;
     paint();
    };
    btnsL.append(
     el('button',{type:'button',className:'aff-mini',textContent:'−5',onclick:()=>upd(item.affinity-5)}),
     el('button',{type:'button',className:'aff-mini',textContent:'+5',onclick:()=>upd(item.affinity+5)}),
     el('button',{type:'button',className:'aff-mini',textContent:'✎',title:'Nhập điểm 0-100',onclick:()=>{
      const numIn=el('input',{type:'number',min:'0',max:'100',value:String(item.affinity),style:'width:100%;font-size:16px;padding:8px 10px'});
      const sv=btn('Lưu điểm',()=>{
       const n=parseInt(numIn.value,10);
       if(Number.isFinite(n))upd(n);
       window.openAffinityBoard();
      });
      dialog('Điểm thiện cảm: '+item.name,el('p',{className:'cc-hint',style:'margin:0 0 6px',textContent:'Nhập mức từ 0 đến 100:'}),numIn,sv);
     }})
    );
    const btnsR=el('div',{style:'display:flex;gap:5px'});
    if(typeof window.openPhone==='function'){
     btnsR.append(el('button',{type:'button',className:'aff-mini',textContent:'📱 Nhắn',onclick:()=>{$('dlg').close();window.openPhone('dm',item.name)}}));
    }
    ctl.append(btnsL,btnsR);
    card.append(top,barBg,ctl);
    if(item.note){
     card.append(el('div',{style:'font-size:11.5px;opacity:.7;font-style:italic;border-top:1px solid rgba(255,255,255,.07);padding-top:5px',textContent:'📝 '+item.note}));
    }
    box.append(card);
   });
  };
  paint();
  const hint=el('p',{className:'cc-hint',style:'margin:0 0 4px',textContent:'Tự đồng bộ từ hồ sơ nhân vật & thẻ <status>/<scene>. Bấm −5/+5 để chỉnh tay bất kỳ lúc nào.'});
  const affTools=el('div',{style:'display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 6px'});
  affTools.append(
   btn('🕸 Sơ đồ quan hệ chéo',()=>{if(typeof window.openRelWeb==='function')window.openRelWeb()}),
   btn('🎧 Giọng đọc phân vai',()=>{if(typeof window.openVoiceSettings==='function')window.openVoiceSettings()})
  );
  dialog('💕 Bảng Thiện Cảm',hint,affTools,box);
 };

 function makeSnapshot(cid,sliceArr,label){
  const optSnap={};
  ['auto_','long_','sum_','mem_','address_','pron_','rule_','rpworld_','noSpeak_','noSpeakName_'].forEach(k=>{
   optSnap[k]=Object.prototype.hasOwnProperty.call(opt,k+cid)?JSON.parse(JSON.stringify(opt[k+cid])):null;
  });
  const last=sliceArr.filter(x=>x&&typeof x.content==='string').slice(-1)[0];
  const prevTxt=last?String(last.content).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().slice(0,95):'';
  const d=new Date();
  const tStr=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+' '+d.getDate()+'/'+(d.getMonth()+1);
  return {name:label,hist:JSON.parse(JSON.stringify(sliceArr)),msgCount:sliceArr.length,time:tStr,preview:prevTxt,optSnap};
 }
 function pushSlot(cid,snap){
  const all=typeof getSaveSlotsMap==='function'?getSaveSlotsMap():(typeof load==='function'?load('saveSlots',{}):{});
  if(!Array.isArray(all[cid]))all[cid]=[];
  all[cid].unshift(snap);
  if(all[cid].length>25)all[cid]=all[cid].slice(0,25);
  if(typeof save==='function')save('saveSlots',all);
  else if(typeof window.chocoDataIdbSet==='function')window.chocoDataIdbSet('saveSlots',all);else localStorage.setItem('saveSlots',JSON.stringify(all));
 }
 window.branchFromMsg=function(idx){
  if(typeof cur==='undefined'||!cur||!cur.id)return;
  const cid=cur.id;
  const h=hist[cid]||[];
  if(idx<0||idx>=h.length)return;
  const m=h[idx];
  const rawPrev=String((m&&m.content)||'').replace(/<(scene|status|choices|image|video)>[\s\S]*?<\/\1>/gi,'').replace(/\s+/g,' ').trim();
  const hintTxt=el('p',{className:'cc-hint',style:'margin:0 0 6px',textContent:'Chọn cách rẽ nhánh từ tin nhắn #'+(idx+1)+' ('+(m.role==='user'?'Bạn':cur.name)+'):'});
  const prevBox=el('div',{className:'br-preview',textContent:rawPrev.slice(0,260)+(rawPrev.length>260?'…':'')});
  const nmIn=el('input',{type:'text',placeholder:'Tên nhánh (ví dụ: Nhánh B · Rẽ ở phòng y tế)',value:'Nhánh #'+(idx+1),style:'width:100%;margin-top:8px'});
  const saveOnly=btn('💾 Lưu thành mốc nhánh mới',()=>{
   const slice=h.slice(0,idx+1);
   const lbl=nmIn.value.trim()||('Nhánh #'+(idx+1));
   pushSlot(cid,makeSnapshot(cid,slice,lbl));
   $('dlg').close();
   toast('Đã lưu mốc "'+lbl+'" (truyện hiện tại vẫn giữ nguyên)!');
  });
  const jumpNow=btn('🌿 Rẽ nhánh ngay tại đây',()=>{
   const lbl=nmIn.value.trim()||('Nhánh #'+(idx+1));
   // Safety backup of full current timeline before cutting
   pushSlot(cid,makeSnapshot(cid,h,'Tự lưu trước khi rẽ ('+h.length+' tin)'));
   hist[cid]=JSON.parse(JSON.stringify(h.slice(0,idx+1)));
   if(typeof keep==='function')keep('hist',hist);
   $('dlg').close();
   if(typeof show==='function')show();
   toast('Đã rẽ nhánh tại tin #'+(idx+1)+'. Bản gốc đã tự lưu trong Mốc lưu!');
  });
  jumpNow.style.cssText='background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:0';
  const note=el('p',{className:'cc-hint',style:'margin:6px 0 0;font-size:11.5px',textContent:'Mẹo: "Rẽ nhánh ngay" luôn tự động lưu lại bản gốc vào Mốc lưu (🌿) để bạn quay lại bất cứ lúc nào.'});
  dialog('🌿 Rẽ nhánh truyện',hintTxt,prevBox,nmIn,el('div',{style:'display:grid;gap:8px;margin-top:10px'},jumpNow,saveOnly),note);
 };
})();
