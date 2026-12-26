(()=>{
 function _ccNorm(s){
  return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
 }

 function _ccCleanShort(s,maxLen){
  const t=String(s||'').trim();
  if(t.length<=maxLen)return t;
  const cut=t.slice(0,maxLen);
  const sp=cut.lastIndexOf(' ');
  return (sp>10?cut.slice(0,sp):cut).trim()+'…';
 }

 function _ccOriMap(){
  if(typeof opt==='undefined')return {};
  if(!opt.charCardOriMap||typeof opt.charCardOriMap!=='object')opt.charCardOriMap={};
  return opt.charCardOriMap;
 }

 function _ccMarkOri(ref,w,h){
  if(!ref||!w||!h)return;
  const map=_ccOriMap();
  const v=w>h*1.08?'L':'P';
  if(map[ref]!==v){
   map[ref]=v;
   if(typeof save==='function')save('opt',opt);
  }
 }

 function _ccIsLandscape(ref){
  const map=_ccOriMap();
  return map[ref]!=='P';
 }

 function _ccStripMetaTags(txt){
  return String(txt||'')
   .replace(/<status>[\s\S]*?<\/status>/gi,' ')
   .replace(/<choices>[\s\S]*?<\/choices>/gi,' ')
   .replace(/<scene>[\s\S]*?<\/scene>/gi,' ')
   .replace(/<letter>[\s\S]*?<\/letter>/gi,' ')
   .replace(/<[^>]+>/g,' ');
 }

 function _ccGetCandidates(cid,onlyLandscape){
  const allP=(typeof getProfilesMap==='function')?getProfilesMap():{};
  const pMap=(allP[cid]&&typeof allP[cid]==='object')?allP[cid]:{};
  const w=(typeof rpWorld==='function')?rpWorld():{characters:[]};
  const out=[];
  const seen=new Set();

  const pushCand=(name,key,rec)=>{
   const nm=String(name||'').trim();
   if(!nm)return;
   const k=key||_ccNorm(nm);
   if(seen.has(k))return;
   let pool=[];
   const extras=Array.isArray(rec.imgs)?rec.imgs.filter(Boolean):[];
   if(onlyLandscape){
    // Prefer extra gallery photos (and any known-landscape images); skip known-portrait images!
    const all=[...extras];
    if(rec.img&&!all.includes(rec.img))all.push(rec.img);
    pool=all.filter(r=>_ccIsLandscape(r));
   }else{
    if(rec.img)pool.push(rec.img);
    extras.forEach(x=>{if(!pool.includes(x))pool.push(x);});
   }
   if(!pool.length)return;
   seen.add(k);
   let traits=String(rec.badgeTraits||'').trim();
   if(!traits&&rec.bio){
    traits=_ccCleanShort(String(rec.bio).split(/[.;\n]/)[0].trim(),54);
   }
   let role=String(rec.badgeRole||'').trim();
   if(!role&&rec.rel)role=_ccCleanShort(String(rec.rel).trim(),34);
   out.push({name:nm,key:k,pool,role,traits});
  };

  Object.keys(pMap).forEach(k=>{
   const rec=pMap[k]||{};
   let dispName='';
   if(typeof cur!=='undefined'&&cur&&_ccNorm(cur.name||'')===k)dispName=cur.name;
   if(!dispName){
    const wc=(w.characters||[]).find(c=>_ccNorm(c.name||'')===k);
    if(wc)dispName=wc.name;
   }
   if(!dispName&&typeof cur!=='undefined'&&cur&&typeof cur.cast==='string'){
    const ln=cur.cast.split('\n').map(l=>l.split('|')[0].trim()).find(n=>_ccNorm(n)===k);
    if(ln)dispName=ln;
   }
   if(!dispName)dispName=k.replace(/\b\w/g,ch=>ch.toUpperCase());
   const mergedRec={...rec};
   if(!mergedRec.img&&typeof cur!=='undefined'&&cur&&_ccNorm(cur.name||'')===k&&cur.img)mergedRec.img=cur.img;
   if(!mergedRec.img){
    const wc=(w.characters||[]).find(c=>_ccNorm(c.name||'')===k);
    if(wc&&wc.img)mergedRec.img=wc.img;
   }
   pushCand(dispName,k,mergedRec);
  });

  if(typeof cur!=='undefined'&&cur&&cur.name&&cur.img){
   pushCand(cur.name,_ccNorm(cur.name),{img:cur.img,bio:cur.bio||cur.intro||''});
  }
  (w.characters||[]).forEach(c=>{
   if(c&&c.name&&c.img)pushCand(c.name,_ccNorm(c.name),c);
  });
  return out;
 }

 function _ccNameTokens(name){
  const full=_ccNorm(name);
  const parts=full.split(' ').filter(Boolean);
  const toks=[];
  if(full&&full.length>=3)toks.push(full);
  if(parts.length>=3){
   const last2=parts.slice(-2).join(' ');
   if(last2!==full&&last2.length>=5)toks.push(last2);
  }
  return toks;
 }

 function _ccFindExactPos(normHay,tok){
  if(!normHay||!tok)return -1;
  const esc=tok.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const re=new RegExp('(?:^|\\s)'+esc+'(?:$|\\s)');
  const m=re.exec(normHay);
  return m?m.index:-1;
 }

 function _ccStripQuotes(t){
  return String(t||'').replace(/“[^”]*”/g,' ').replace(/"[^"]*"/g,' ').replace(/«[^»]*»/g,' ');
 }

 function _ccIsSpeakerBlock(rawBlock,cand){
  const head=String(rawBlock||'').trim().replace(/^[*_\s]+/,'').slice(0,80);
  const colonIdx=head.indexOf(':');
  if(colonIdx<1||colonIdx>42)return false;
  const spNorm=_ccNorm(head.slice(0,colonIdx));
  if(!spNorm)return false;
  return _ccNameTokens(cand.name).some(t=>spNorm===t||spNorm.endsWith(' '+t));
 }

 function _ccIsActiveInText(rawClean,cand){
  const toks=_ccNameTokens(cand.name);
  if(!toks.length)return -1;
  // Strip spoken dialogue quotes so mentioning another character inside someone's speech never triggers their card!
  const nonQuoted=_ccStripQuotes(rawClean);
  const sentences=nonQuoted.split(/[.!?…\n]+/);
  const absentRe=/\b(khong co mat|khong o day|vang mat|da roi di|nhac toi|nhac den|ke ve|nghi ve|nho ve|tieu thu nha|nghe noi|chua den|o nha)\b/;
  let bestPos=-1;
  let hasSpeakerBoost=false;
  let cursor=0;

  for(const sent of sentences){
   const isSpk=_ccIsSpeakerBlock(sent,cand);
   const sNorm=_ccNorm(sent);
   let found=-1;
   for(const t of toks){
    const idx=_ccFindExactPos(sNorm,t);
    if(idx!==-1&&(found===-1||idx<found))found=idx;
   }
   if(found!==-1&&!absentRe.test(sNorm)){
    const pos=cursor+found;
    if(bestPos===-1||(isSpk&&!hasSpeakerBoost)){
     bestPos=pos;
     hasSpeakerBoost=isSpk;
    }
   }
   cursor+=sent.length;
  }
  return bestPos;
 }

 function _ccPickRandom(pool,avoidRef){
  if(!pool.length)return '';
  if(pool.length===1)return pool[0];
  const filtered=pool.filter(r=>r!==avoidRef);
  const use=filtered.length?filtered:pool;
  return use[Math.floor(Math.random()*use.length)];
 }

 window.openCharLightbox=function(src,caption){
  if(!src)return;
  let ov=document.getElementById('chocoLightboxOv');
  if(ov){try{ov.close();}catch(e){}ov.remove();}
  ov=document.createElement('dialog');
  ov.id='chocoLightboxOv';
  ov.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:18px;border:0;background:rgba(4,6,10,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;box-sizing:border-box;overflow:hidden';
  const closeB=document.createElement('button');
  closeB.type='button';closeB.textContent='✕ Đóng';
  closeB.style.cssText='position:fixed;top:14px;right:14px;padding:7px 14px!important;border-radius:999px!important;background:rgba(255,255,255,.18)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;font-size:13px!important;cursor:pointer;z-index:2';
  const im=document.createElement('img');
  im.src=src;
  im.style.cssText='max-width:96vw;max-height:76vh;object-fit:contain;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.65)';
  const cap=document.createElement('div');
  cap.textContent=caption||'';
  cap.style.cssText='font-size:13px;color:#e2e8f0;text-align:center;max-width:90vw';
  const dl=document.createElement('a');
  dl.href=src;dl.download=addTimestampToFilename((String(caption||'image').replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+/g,'_')||'image')+'.png');
  dl.textContent='⬇ Tải ảnh';
  dl.style.cssText='padding:7px 15px;border-radius:999px;background:#7c3aed;color:#fff;text-decoration:none;font-size:12.5px;font-weight:600';
  const close=()=>{try{ov.close();}catch(e){}ov.remove();};
  closeB.onclick=close;
  ov.onclick=(e)=>{if(e.target===ov)close();};
  ov.oncancel=(e)=>{e.preventDefault();close();};
  ov.append(closeB,im);
  if(caption)ov.append(cap);
  ov.append(dl);
  document.body.append(ov);
  if(typeof ov.showModal==='function'){ov.showModal();}
 };

 function _ccOpenZoom(src,meta){
  const cap=meta?[meta.role,meta.name,meta.traits].filter(Boolean).join(' · '):'';
  window.openCharLightbox(src,cap);
 }

 window.autoPickCharCards=function(cid,replyText,historyArr){
  if(!cid||typeof opt==='undefined')return [];
  if(opt['autoCharCard_'+cid]===false)return [];
  const onlyLandscape=opt['onlyLandscapeCard_'+cid]!==false;
  const cands=_ccGetCandidates(cid,onlyLandscape);
  if(!cands.length)return [];

  const every=Math.max(1,Number(opt['autoCharCardEvery_'+cid]||3));
  const perMsg=Math.max(1,Math.min(5,Number(opt['autoCharCardPerMsg_'+cid]||1)));
  const asst=(Array.isArray(historyArr)?historyArr:[]).filter(m=>m.role==='assistant'&&!m.metaCmd);
  let since=0;
  let lastCardKey='';
  let lastRefByKey={};
  for(let i=asst.length-1;i>=0;i--){
   const ccList=Array.isArray(asst[i].charCards)&&asst[i].charCards.length?asst[i].charCards:(asst[i].charCard?[asst[i].charCard]:[]);
   if(ccList.length){
    if(!lastCardKey)lastCardKey=ccList[0].key||'';
    ccList.forEach(item=>{if(item&&item.key&&!lastRefByKey[item.key])lastRefByKey[item.key]=item.ref||'';});
    break;
   }
   since++;
  }
  // Fix: every === 1 ("Mỗi câu") ALWAYS triggers on every message!
  if(every>1&&asst.length>0&&since<every)return [];

  const cleanText=_ccStripMetaTags(replyText);
  if(!cleanText.trim())return [];

  const matched=[];
  cands.forEach(c=>{
   const pos=_ccIsActiveInText(cleanText,c);
   if(pos===-1)return;
   matched.push({c,pos});
  });
  if(!matched.length)return [];
  matched.sort((a,b)=>a.pos-b.pos);

  let ordered=matched.map(x=>x.c);
  if(perMsg===1&&ordered.length>1&&ordered[0].key===lastCardKey){
   ordered=[ordered[1],ordered[0],...ordered.slice(2)];
  }
  const picks=ordered.slice(0,perMsg);
  return picks.map(pick=>{
   const ref=_ccPickRandom(pick.pool,lastRefByKey[pick.key]||'');
   return ref?{name:pick.name,key:pick.key,ref,role:pick.role||'',traits:pick.traits||''}:null;
  }).filter(Boolean);
 };

 window.autoPickCharCard=function(cid,replyText,historyArr){
  const arr=window.autoPickCharCards(cid,replyText,historyArr);
  return arr.length?arr[0]:null;
 };

 function _ccBuildFrameEl(meta,cid){
  const onlyLandscape=(typeof opt!=='undefined'&&opt['onlyLandscapeCard_'+cid]!==false);
  const frame=el('div',{className:'ccard-frame'});
  const bg=el('img',{className:'ccard-bg','aria-hidden':'true',alt:'',loading:'lazy',decoding:'async'});
  const fg=el('img',{className:'ccard-fg',alt:meta.name||'Ảnh nhân vật',loading:'lazy',decoding:'async'});
  const ref=meta.ref;

  fg.onload=()=>{
   if(!fg.naturalWidth||!fg.naturalHeight)return;
   _ccMarkOri(ref,fg.naturalWidth,fg.naturalHeight);
   if(fg.naturalWidth>fg.naturalHeight*1.08){
    fg.classList.add('landscape');frame.classList.add('is-land');bg.removeAttribute('src');
   }else if(onlyLandscape){
    // Auto-swap to a known landscape photo from the same character if available, otherwise hide this vertical card!
    const cands=_ccGetCandidates(cid,true);
    const match=cands.find(c=>c.key===meta.key);
    if(match&&match.pool.length){
     const altRef=match.pool.find(r=>r!==ref);
     if(altRef){
      meta.ref=altRef;
      if(typeof keep==='function')keep('hist',hist);
      const setAlt=d=>{if(d){bg.src=d;fg.src=d;}};
      if(typeof altRef==='string'&&altRef.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
       const pk=typeof window.chocoIdbPeek==='function'?window.chocoIdbPeek(altRef):'';
       if(pk)setAlt(pk);
       window.chocoIdbGet(altRef).then(setAlt);
      }else{setAlt(altRef);}
      return;
     }
    }
    frame.remove();
   }
  };
  const knownL=_ccOriMap()[ref]==='L';
  if(knownL){frame.classList.add('is-land');fg.classList.add('landscape');}
  const setSrc=(d)=>{if(d){if(!knownL)bg.src=d;fg.src=d;}};
  fg.onerror=()=>{frame.remove();};
  if(typeof ref==='string'&&ref.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
   const pk=typeof window.chocoIdbPeek==='function'?window.chocoIdbPeek(ref):'';
   if(pk)setSrc(pk);
   window.chocoIdbGet(ref).then(d=>{if(d)setSrc(d);else frame.remove();});
  }else if(ref){setSrc(ref);}else{frame.remove();}
  fg.onclick=async()=>{
   const full=(typeof meta.ref==='string'&&meta.ref.startsWith('idb://')&&typeof window.chocoIdbGet==='function')?(await window.chocoIdbGet(meta.ref))||fg.src:fg.src;
   _ccOpenZoom(full,meta);
  };
  frame.append(bg,fg);

  if(!(typeof opt!=='undefined'&&opt['hideCardBadge_'+cid])){
   const badge=el('div',{className:'ccard-badge'});
   if(meta.role)badge.append(el('div',{className:'ccard-role',textContent:meta.role}));
   badge.append(el('div',{className:'ccard-name',textContent:meta.name||''}));
   if(meta.traits)badge.append(el('div',{className:'ccard-traits',textContent:meta.traits}));
   frame.append(badge);
  }
  return frame;
 }

 function _ccIsMetaBox(elNode){
  if(!elNode||!elNode.classList)return false;
  if(elNode.classList.contains('ccard-frame')||elNode.classList.contains('scene-card')||elNode.classList.contains('status-card')||elNode.classList.contains('choices')||elNode.classList.contains('letter-card'))return true;
  const txt=_ccNorm(elNode.textContent||'');
  if(/^(trang phuc|bau khong khi|dia diem|thoi gian)\b/.test(txt))return true;
  return false;
 }

 window.renderCharCardOnBubble=function(msgObj,bubbleEl,cid,idx){
  if(!msgObj||!bubbleEl)return;
  const list=Array.isArray(msgObj.charCards)&&msgObj.charCards.length?msgObj.charCards:(msgObj.charCard&&msgObj.charCard.ref?[msgObj.charCard]:[]);
  if(!list.length)return;
  bubbleEl.querySelectorAll('.ccard-frame').forEach(x=>x.remove());

  const contentEl=bubbleEl.querySelector('.assistant-content');
  const usedTargets=new Set();
  list.forEach(meta=>{
   if(!meta||!meta.ref)return;
   const frame=_ccBuildFrameEl(meta,cid);
   if(contentEl){
    const blocks=Array.from(contentEl.children).filter(x=>!_ccIsMetaBox(x));
    const toks=_ccNameTokens(meta.name||'');
    let target=null;
    // Priority 1: block that starts with this character speaking ("Tên: ...")
    for(const bl of blocks){
     if(usedTargets.has(bl))continue;
     if(_ccIsSpeakerBlock(bl.textContent||'',{name:meta.name||''})){target=bl;break;}
    }
    // Priority 2: narration paragraph mentioning them OUTSIDE spoken quotes ("...")
    if(!target){
     for(const bl of blocks){
      if(usedTargets.has(bl))continue;
      const nonQ=_ccStripQuotes(bl.textContent||'');
      if(!nonQ.trim())continue;
      const txt=_ccNorm(nonQ);
      if(toks.some(t=>_ccFindExactPos(txt,t)!==-1)){target=bl;break;}
     }
    }
    if(target){
     usedTargets.add(target);
     // Walk forward through continuation dialogue paragraphs belonging to this character
     let endIdx=blocks.indexOf(target);
     if(endIdx!==-1){
      const spkHeaderRe=/^[*_\s]*[^:<>\n]{1,36}:\s+/;
      const quoteStartRe=/^[\s*_]*[“"«—–-]/;
      while(endIdx+1<blocks.length){
       const nxt=blocks[endIdx+1];
       if(!nxt||usedTargets.has(nxt)||_ccIsMetaBox(nxt))break;
       const nt=String(nxt.textContent||'').trim();
       if(!nt)break;
       // Stop if another character's speaker header starts
       if(spkHeaderRe.test(nt)&&!_ccIsSpeakerBlock(nt,{name:meta.name||''}))break;
       // Include continuation spoken quote paragraph belonging to this character
       if(quoteStartRe.test(nt)){
        endIdx++;
        continue;
       }
       break;
      }
      blocks[endIdx].after(frame);
     }else{
      target.after(frame);
     }
    }
    // If the name only appeared inside someone else's spoken quote, skip inserting the card to avoid breaking their dialogue!
   }else{
    bubbleEl.append(frame);
   }
  });
 };

 window.pickCharCardForMsg=function(idx){
  if(typeof cur==='undefined'||!cur)return;
  const cid=cur.id;
  const h=hist[cid]||[];
  const m=h[idx];
  if(!m||m.role!=='assistant')return;
  const onlyLandscape=opt['onlyLandscapeCard_'+cid]!==false;
  const cands=_ccGetCandidates(cid,onlyLandscape);
  if(!cands.length){
   toast(onlyLandscape?'Chưa có ảnh ngang 16:9 nào trong Hồ sơ NV/NPC (tắt "Chỉ hiện ảnh ngang" nếu muốn dùng ảnh dọc).':'Chưa có nhân vật nào có ảnh trong Hồ sơ NV/NPC.');
   return;
  }
  const existing=Array.isArray(m.charCards)&&m.charCards.length?m.charCards:(m.charCard?[m.charCard]:[]);
  const grid=el('div',{className:'ccard-pick-grid'});
  const removeBtn=existing.length?btn('🗑 Gỡ tất cả ảnh khỏi tin này',()=>{
   delete m.charCard;delete m.charCards;keep('hist',hist);
   const _lg=document.getElementById('log');const _st=_lg?_lg.scrollTop:0;const d=document.getElementById('dlg');if(d)d.close();show();if(_lg)_lg.scrollTop=_st;
  }):null;

  cands.forEach(c=>{
   const prevRef=(existing.find(x=>x.key===c.key)||{}).ref||'';
   const ref=_ccPickRandom(c.pool,prevRef);
   const b=el('button',{type:'button',className:'ccard-pick-item'});
   const im=el('img',{alt:c.name});
   if(typeof ref==='string'&&ref.startsWith('idb://')&&typeof window.chocoIdbGet==='function'){
    const pk=typeof window.chocoIdbPeek==='function'?window.chocoIdbPeek(ref):'';
    if(pk)im.src=pk;
    window.chocoIdbGet(ref).then(d=>{if(d)im.src=d;});
   }else{im.src=ref;}
   b.append(im,el('span',{textContent:c.name+(c.pool.length>1?' ('+c.pool.length+' ảnh)':'')}));
   b.onclick=()=>{
    const card={name:c.name,key:c.key,ref,role:c.role||'',traits:c.traits||''};
    const nextList=existing.filter(x=>x.key!==c.key);
    nextList.push(card);
    m.charCards=nextList.slice(-5);
    m.charCard=m.charCards[0];
    keep('hist',hist);
    const _lg=document.getElementById('log');const _st=_lg?_lg.scrollTop:0;const d=document.getElementById('dlg');if(d)d.close();show();if(_lg)_lg.scrollTop=_st;
   };
   grid.append(b);
  });

  const nodes=[el('p',{style:'margin:0;font-size:12px;color:#9ca3af',textContent:'Chạm nhân vật để chèn ảnh ngang 16:9 ngẫu nhiên (hoặc đổi ảnh khác). Tối đa 5 nhân vật / câu.'}),grid];
  if(removeBtn)nodes.push(el('div',{style:'margin-top:10px'},removeBtn));
  dialog('📷 Chèn ảnh Hồ sơ nhân vật',el('div',{},...nodes));
 };
})();
