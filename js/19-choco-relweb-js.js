(()=>{
 const normK=(s)=>typeof normNpcName==='function'?normNpcName(s):String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
 const REL_TYPES=[
  {id:'bestie',label:'Bạn thân',col:'#34d399',bg:'rgba(52,211,153,.18)'},
  {id:'ally',label:'Đồng minh',col:'#60a5fa',bg:'rgba(96,165,250,.18)'},
  {id:'crush',label:'Thầm mến',col:'#f472b6',bg:'rgba(244,114,182,.18)'},
  {id:'rival',label:'Đối thủ',col:'#fbbf24',bg:'rgba(251,191,36,.18)'},
  {id:'jealous',label:'Ghen ngầm',col:'#fb7185',bg:'rgba(251,113,133,.18)'},
  {id:'enemy',label:'Thù địch',col:'#ef4444',bg:'rgba(239,68,68,.2)'}
 ];
 function getRelMap(cid){
  return Array.isArray(opt['relWeb_'+cid])?opt['relWeb_'+cid]:[];
 }
 function saveRelMap(cid,arr){
  opt['relWeb_'+cid]=arr;
  if(typeof save==='function')save('opt',opt);
 }
 function getCharNodes(cid){
  const apAll=typeof getProfilesMap==='function'?getProfilesMap():{};
  const cp=(apAll[cid]&&typeof apAll[cid]==='object')?apAll[cid]:{};
  const map=new Map();
  const add=(name,info)=>{
   const n=String(name||'').trim();if(!n)return;
   const nk=normK(n);if(!nk)return;
   const p=cp[nk]||{};
   const o=map.get(nk)||{name:n,fk:nk,img:'',imgPos:null};
   if(info&&info.img&&!o.img)o.img=info.img;
   if(info&&info.imgPos&&!o.imgPos)o.imgPos=info.imgPos;
   if(p.img)o.img=p.img;
   if(p.imgPos)o.imgPos=p.imgPos;
   map.set(nk,o);
  };
  if(typeof parseCast==='function'&&cur)parseCast(cur.cast).forEach(x=>add(x.name,x));
  if(typeof rpWorld==='function'){
   const rw=rpWorld();
   if(rw&&Array.isArray(rw.characters))rw.characters.forEach(x=>{if(x&&x.status!=='dead')add(x.name,x)});
  }
  Object.entries(cp).forEach(([k,p])=>{if(p&&p.name)add(p.name,p)});
  // Exclude story card title when real individual characters exist
  if(map.size>2&&cur&&cur.name){
   const cn=normK(cur.name);
   if(map.has(cn))map.delete(cn);
  }
  if(!map.size&&cur&&cur.name)add(cur.name,{img:cur.img||''});
  return [...map.values()];
 }
 function findBestNode(nodes,raw){
  const t=normK(String(raw||'').replace(/\([^)]*\)/g,''));if(!t)return null;
  let hit=nodes.find(n=>n.fk===t);
  if(hit)return hit;
  hit=nodes.find(n=>n.fk.includes(t)||t.includes(n.fk));
  if(hit)return hit;
  const toks=t.split(/\s+/).filter(w=>w.length>=3);
  if(toks.length){
   hit=nodes.find(n=>toks.some(w=>n.fk.includes(w)));
   if(hit)return hit;
  }
  return null;
 }
 function parseRelJson(rawText){
  const cleaned=String(rawText||'').replace(/```(?:json)?/gi,'').replace(/```/g,'').trim();
  const m=cleaned.match(/\[[\s\S]*\]/);
  if(!m)return null;
  let s=m[0].replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/,\s*([}\]])/g,'$1');
  try{
   const arr=JSON.parse(s);
   if(Array.isArray(arr))return arr;
  }catch(e){}
  // Loose object-by-object recovery if array was slightly truncated
  const out=[];
  const objs=s.match(/\{[^{}]+\}/g)||[];
  for(const o of objs){
   try{out.push(JSON.parse(o));}catch(e){}
  }
  return out.length?out:null;
 }

 window.getRelWebReminder=function(cid){
  const links=getRelMap(cid);
  if(!links.length)return '';
  const lines=links.slice(0,16).map(l=>{
   const rt=REL_TYPES.find(x=>x.id===l.type)||REL_TYPES[0];
   return `- ${l.a} ↔ ${l.b}: ${rt.label}${l.note?' ('+l.note+')':''}`;
  });
  return '[QUAN HỆ CHÉO GIỮA CÁC NHÂN VẬT — thể hiện tự nhiên qua ánh mắt, lời nói, sự ghen tuông hoặc đồng minh khi họ cùng xuất hiện]:\n'+lines.join('\n');
 };

 window.openRelWeb=function(){
  if(typeof cur==='undefined'||!cur||!cur.id)return toast('Hãy mở một cuộc trò chuyện trước.');
  const cid=cur.id;
  const nodes=getCharNodes(cid);
  if(nodes.length<2)return toast('Cần ít nhất 2 nhân vật trong hồ sơ để tạo sơ đồ quan hệ.');
  const links=getRelMap(cid);
  let focusFk='';

  const statusEl=el('div',{className:'rw-status',textContent:'💡 Bấm "✨ AI tự phân tích quan hệ từ truyện" để đọc prompt gốc + hồ sơ + diễn biến và vẽ sơ đồ tự động. Chạm vào từng nhân vật trên hình để lọc riêng.'});
  const setStatus=(msg,cls)=>{statusEl.className='rw-status'+(cls?' '+cls:'');statusEl.textContent=msg;};

  const svgWrap=el('div',{className:'rw-svg-wrap'});
  const leg=el('div',{className:'rw-legend'});
  REL_TYPES.forEach(rt=>{
   leg.append(el('span',{className:'rw-leg'},el('span',{className:'rw-dot',style:'background:'+rt.col}),rt.label));
  });
  const filterBar=el('div',{className:'rw-filter-bar'});

  const miniAv=(name)=>{
   const nd=findBestNode(nodes,name);
   const w=el('span',{className:'rw-mini-av'});
   if(nd&&nd.img){
    const pos=nd.imgPos||{x:50,y:15,z:1};
    w.append(el('img',{src:nd.img,style:`width:100%;height:100%;object-fit:cover;object-position:${pos.x||50}% ${pos.y||15}%;display:block`}));
   }else w.textContent=String(name||'?').charAt(0).toUpperCase();
   return w;
  };

  const buildSvg=()=>{
   const W=380,H=310,cx=W/2,cy=H/2,R=112;
   const pos={};
   const defs=[];
   nodes.forEach((nd,idx)=>{
    const ang=(Math.PI*2*idx/nodes.length)-Math.PI/2;
    pos[nd.fk]={x:cx+R*Math.cos(ang),y:cy+R*Math.sin(ang),nd};
    defs.push(`<clipPath id="rwcp_${idx}"><circle cx="${(cx+R*Math.cos(ang)).toFixed(1)}" cy="${(cy+R*Math.sin(ang)).toFixed(1)}" r="22"/></clipPath>`);
   });
   const edgeHtml=links.map((l)=>{
    const n1=findBestNode(nodes,l.a),n2=findBestNode(nodes,l.b);
    if(!n1||!n2)return '';
    const p1=pos[n1.fk],p2=pos[n2.fk];
    if(!p1||!p2)return '';
    const rt=REL_TYPES.find(x=>x.id===l.type)||REL_TYPES[0];
    const active=!focusFk||n1.fk===focusFk||n2.fk===focusFk;
    const op=active?(focusFk?0.98:0.86):0.14;
    const sw=active?(focusFk?3.2:2.4):1.4;
    const dash=(l.type==='jealous'||l.type==='rival')?' stroke-dasharray="5,4"':'';
    const mx=((p1.x+p2.x)/2).toFixed(1),my=((p1.y+p2.y)/2).toFixed(1);
    const lblTag=(active&&focusFk)?`<rect x="${(mx-24).toFixed(1)}" y="${(my-8).toFixed(1)}" width="48" height="15" rx="7.5" fill="rgba(15,23,42,.94)" stroke="${rt.col}" stroke-width="1"/><text x="${mx}" y="${(+my+3).toFixed(1)}" text-anchor="middle" fill="${rt.col}" font-size="8.2" font-weight="700">${esc(rt.label)}</text>`:'';
    return `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="${rt.col}" stroke-width="${sw}" opacity="${op}"${dash}/>${lblTag}`;
   }).join('');
   const nodeHtml=nodes.map((nd,idx)=>{
    const p=pos[nd.fk];
    const isSel=focusFk===nd.fk;
    const linkedCount=links.filter(l=>{const a=findBestNode(nodes,l.a),b=findBestNode(nodes,l.b);return (a&&a.fk===nd.fk)||(b&&b.fk===nd.fk);}).length;
    const strokeCol=isSel?'#fde047':(linkedCount?'#7dd3fc':'#64748b');
    const shortN=nd.name.split(/\s+/).slice(-2).join(' ');
    const fillInner=nd.img
     ?`<image href="${nd.img}" x="${(p.x-22).toFixed(1)}" y="${(p.y-22).toFixed(1)}" width="44" height="44" preserveAspectRatio="xMidYMin slice" clip-path="url(#rwcp_${idx})"/>`
     :`<text x="${p.x.toFixed(1)}" y="${(p.y+5).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">${esc(nd.name.charAt(0).toUpperCase())}</text>`;
    const badge=linkedCount?`<circle cx="${(p.x+16).toFixed(1)}" cy="${(p.y-16).toFixed(1)}" r="8" fill="#0f172a" stroke="${strokeCol}" stroke-width="1.2"/><text x="${(p.x+16).toFixed(1)}" y="${(p.y-13).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="8.5" font-weight="800">${linkedCount}</text>`:'';
    return `<g class="rw-node" data-fk="${esc(nd.fk)}" style="cursor:pointer"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSel?26:23}" fill="#1e293b" stroke="${strokeCol}" stroke-width="${isSel?3:1.8}"/>${fillInner}${badge}<rect x="${(p.x-40).toFixed(1)}" y="${(p.y+24).toFixed(1)}" width="80" height="16" rx="8" fill="rgba(15,23,42,.9)"/><text x="${p.x.toFixed(1)}" y="${(p.y+35).toFixed(1)}" text-anchor="middle" fill="${isSel?'#fde047':'#f1f5f9'}" font-size="9.2" font-weight="600">${esc(shortN)}</text></g>`;
   }).join('');
   svgWrap.innerHTML=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs>${defs.join('')}</defs>${edgeHtml}${nodeHtml}</svg>`;
   svgWrap.querySelectorAll('.rw-node').forEach(g=>{
    g.onclick=()=>{
     const fk=g.getAttribute('data-fk')||'';
     focusFk=(focusFk===fk)?'':fk;
     paintList();
    };
   });
  };

  const selA=el('select',{style:'flex:1;min-width:0'});
  const selB=el('select',{style:'flex:1;min-width:0'});
  nodes.forEach((n,i)=>{selA.add(new Option(n.name,n.name,false,i===0));selB.add(new Option(n.name,n.name,false,i===1));});
  const selT=el('select',{style:'width:100%'});
  REL_TYPES.forEach(rt=>selT.add(new Option(rt.label,rt.id)));
  const noteIn=el('input',{type:'text',placeholder:'Chi tiết quan hệ (tính cách, lý do ghen/thân, quá khứ chung...)',style:'width:100%'});
  const listBox=el('div',{style:'display:grid;gap:7px;max-height:240px;overflow:auto;margin-top:8px'});

  const paintList=()=>{
   buildSvg();
   const shown=focusFk?links.filter(l=>{
    const a=findBestNode(nodes,l.a),b=findBestNode(nodes,l.b);
    return (a&&a.fk===focusFk)||(b&&b.fk===focusFk);
   }):links;
   filterBar.replaceChildren();
   const focusNode=focusFk?nodes.find(n=>n.fk===focusFk):null;
   filterBar.append(el('span',{textContent:focusNode?('Đang lọc: '+focusNode.name+' ('+shown.length+' liên kết)'):('Tổng cộng: '+links.length+' mối quan hệ chéo')}));
   if(focusNode){
    filterBar.append(el('button',{type:'button',textContent:'Xem tất cả',style:'background:none;border:0;color:#7dd3fc;font-size:11.5px;cursor:pointer;text-decoration:underline',onclick:()=>{focusFk='';paintList();}}));
   }
   listBox.replaceChildren();
   if(!shown.length){
    listBox.append(el('p',{className:'cc-hint',style:'margin:4px 0',textContent:focusNode?'Nhân vật này chưa có liên kết nào.':'Chưa có liên kết nào. Bấm "✨ AI tự phân tích" hoặc tự thêm bên trên.'}));
    return;
   }
   shown.forEach((l)=>{
    const idx=links.indexOf(l);
    const rt=REL_TYPES.find(x=>x.id===l.type)||REL_TYPES[0];
    const card=el('div',{className:'rw-card'});
    const pair=el('div',{className:'rw-pair'});
    pair.append(miniAv(l.a),el('b',{style:'font-size:12.5px;line-height:1.25',textContent:l.a}),el('span',{style:'opacity:.65',textContent:'↔'}),miniAv(l.b),el('b',{style:'font-size:12.5px;line-height:1.25',textContent:l.b}));
    card.append(pair);
    if(l.note)card.append(el('div',{style:'font-size:12px;line-height:1.4;color:#cbd5e1;overflow-wrap:anywhere',textContent:l.note}));
    const badge=el('span',{className:'rw-badge',style:`color:${rt.col};background:${rt.bg};border:1px solid ${rt.col}55`,textContent:rt.label});
    const acts=el('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:2px'});
    const btnsR=el('div',{style:'display:flex;gap:6px'});
    btnsR.append(
     el('button',{type:'button',textContent:'✎ Sửa',style:'background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);border-radius:7px;color:#e2e8f0;font-size:11px;padding:3px 9px;cursor:pointer',onclick:()=>{
      selA.value=l.a;selB.value=l.b;selT.value=l.type;noteIn.value=l.note||'';noteIn.focus();
      setStatus('Đang chỉnh sửa cặp '+l.a+' ↔ '+l.b+'. Sửa xong bấm "+ Lưu mối quan hệ".','');
     }}),
     el('button',{type:'button',textContent:'✕ Xóa',style:'background:rgba(244,63,94,.12);border:1px solid rgba(244,63,94,.3);border-radius:7px;color:#fda4af;font-size:11px;padding:3px 9px;cursor:pointer',onclick:()=>{
      links.splice(idx,1);saveRelMap(cid,links);paintList();
     }})
    );
    acts.append(badge,btnsR);
    card.append(acts);
    listBox.append(card);
   });
  };

  const aiRelBtn=btn('✨ AI tự phân tích quan hệ từ truyện',async()=>{
   if(typeof hasAI==='function'&&!hasAI()){setStatus('⚠️ Chưa nhập Gemini API Key! Hãy mở ⚙ API trước.','err');return;}
   aiRelBtn.disabled=true;
   aiRelBtn.textContent='⏳ Đang phân tích...';
   setStatus('⏳ Đang đọc toàn bộ prompt xây bot ('+Math.round([cur.sys||'',cur.context||'',cur.bio||''].join('').length/1000*10)/10+'k ký tự), '+nodes.length+' nhân vật và 16 tin gần nhất...','');
   try{
    const names=nodes.map(n=>n.name);
    const rw=typeof rpWorld==='function'?rpWorld():{};
    const cpAll=typeof getProfilesMap==='function'?getProfilesMap():{};
    const h=(hist[cid]||[]).filter(m=>m&&(m.role==='user'||m.role==='assistant')).slice(-16)
     .map(m=>(m.role==='user'?'Người chơi: ':'AI: ')+String(m.content||'').replace(/<(scene|status|choices|image|video)>[\s\S]*?<\/\1>/gi,'').slice(0,520)).join('\n');
    const profDesc=names.map(nm=>{
     const p=(cpAll[cid]&&cpAll[cid][normK(nm)])||{};
     return '- '+nm+(p.bio?': '+p.bio:'')+(p.bg?' | Gia thế: '+p.bg:'')+(p.rel?' | Quan hệ: '+p.rel:'');
    }).join('\n');
    // Read FULL bot-builder prompt (no 2600-char truncation!) across all fields so Section 7/relationship lore is ALWAYS included
    const _rawParts=[
     cur.sys||'',
     cur.context||'',
     cur.bio||'',
     cur.cast||'',
     cur.intro||'',
     rw.setting||'',
     (typeof cur.lore==='string'?cur.lore:''),
     (typeof cur.notes==='string'?cur.notes:'')
    ].filter(Boolean);
    const _fullText=_rawParts.join('\n\n');
    let initPrompt=_fullText;
    if(_fullText.length>22000){
     // Keep start + any relationship-focused section if prompt is extraordinarily long
     const _relIdx=_fullText.search(/quan hệ giữa|hồ sơ quan hệ|mối quan hệ|7\./i);
     const _relChunk=_relIdx>=0?_fullText.slice(_relIdx,_relIdx+12000):'';
     initPrompt=(_fullText.slice(0,9000)+'\n\n'+_relChunk).slice(0,22000);
    }
    const prompt='Bạn là nhà phân tích cốt truyện. ĐỌC KỸ TOÀN BỘ PROMPT XÂY BOT BAN ĐẦU (đặc biệt các mục Hồ sơ quan hệ giữa các nhân vật), hồ sơ nhân vật và diễn biến chat gần nhất để trích xuất ĐẦY ĐỦ mọi cặp quan hệ chéo (tất cả các cặp được nhắc đến, không bỏ sót!).\n'
     +'CHỈ trả về một JSON array duy nhất (không giải thích thừa), đúng định dạng:\n'
     +'[{"a":"Tên chính xác A","b":"Tên chính xác B","type":"bestie|ally|crush|rival|jealous|enemy","note":"Mô tả ngắn rõ lý do 5-12 chữ"}]\n\n'
     +'DANH SÁCH NHÂN VẬT:\n'+profDesc+'\n\n'
     +'PROMPT & BỐI CẢNH BAN ĐẦU:\n'+initPrompt+'\n\n'
     +'DIỄN BIẾN GẦN NHẤT:\n'+h;
    const raw=await chat([{role:'user',content:prompt}],2000);
    const arr=parseRelJson(raw);
    if(!arr||!arr.length)throw Error('AI không trả về danh sách quan hệ hợp lệ. Thử bấm lại.');
    const validTypes=new Set(REL_TYPES.map(x=>x.id));
    let added=0,updated=0;
    arr.forEach(item=>{
     if(!item)return;
     const ra=item.a||item.from||item.char1||'';
     const rb=item.b||item.to||item.char2||'';
     const na=findBestNode(nodes,ra);
     const nb=findBestNode(nodes,rb);
     if(!na||!nb||na.fk===nb.fk)return;
     const rawType=String(item.type||item.relation||'ally').toLowerCase().trim();
     const tp=validTypes.has(rawType)?rawType:(/than|best/.test(rawType)?'bestie':/doi thu|rival|canh tranh/.test(rawType)?'rival':/ghen|jealous/.test(rawType)?'jealous':/thu|enemy|ghet/.test(rawType)?'enemy':/thich|yeu|crush/.test(rawType)?'crush':'ally');
     const nt=String(item.note||item.desc||item.reason||'').trim().slice(0,110);
     const ex=links.find(l=>{const la=findBestNode(nodes,l.a),lb=findBestNode(nodes,l.b);return la&&lb&&((la.fk===na.fk&&lb.fk===nb.fk)||(la.fk===nb.fk&&lb.fk===na.fk));});
     if(ex){ex.type=tp;if(nt)ex.note=nt;updated++;}
     else{links.push({a:na.name,b:nb.name,type:tp,note:nt});added++;}
    });
    if(added===0&&updated===0)throw Error('Không khớp được tên nhân vật nào từ phản hồi AI. Hãy thử lại.');
    saveRelMap(cid,links);
    focusFk='';
    paintList();
    setStatus('✅ Hoàn tất! Đã thêm '+added+' mối quan hệ mới'+(updated?' và cập nhật '+updated+' cặp cũ':'')+'. Chạm từng nhân vật trên sơ đồ để lọc chi tiết.','ok');
   }catch(e){
    setStatus('⚠️ Lỗi phân tích: '+(e.message||e),'err');
   }finally{
    aiRelBtn.disabled=false;
    aiRelBtn.textContent='✨ AI tự phân tích quan hệ từ truyện';
   }
  });
  aiRelBtn.style.cssText='width:100%;margin:2px 0 4px;background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;border:0;font-weight:700';

  const addBtn=btn('＋ Lưu mối quan hệ',()=>{
   const a=selA.value,b=selB.value;
   if(!a||!b||normK(a)===normK(b)){setStatus('⚠️ Hãy chọn 2 nhân vật khác nhau.','err');return;}
   const ex=links.find(l=>(normK(l.a)===normK(a)&&normK(l.b)===normK(b))||(normK(l.a)===normK(b)&&normK(l.b)===normK(a)));
   if(ex){ex.type=selT.value;ex.note=noteIn.value.trim();setStatus('✅ Đã cập nhật cặp '+a+' ↔ '+b+'.','ok');}
   else{links.push({a,b,type:selT.value,note:noteIn.value.trim()});setStatus('✅ Đã thêm cặp '+a+' ↔ '+b+'.','ok');}
   noteIn.value='';
   saveRelMap(cid,links);
   paintList();
  });
  addBtn.style.cssText='background:linear-gradient(135deg,#38bdf8,#6366f1);color:#fff;border:0';

  paintList();
  dialog('🕸 Sơ đồ quan hệ chéo',
   aiRelBtn,
   statusEl,
   svgWrap,
   leg,
   filterBar,
   listBox,
   el('div',{style:'display:grid;gap:7px;margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12)'},
    el('b',{style:'font-size:12.5px;opacity:.9',textContent:'Thêm / sửa thủ công'}),
    el('div',{style:'display:flex;gap:6px;align-items:center'},selA,el('span',{textContent:'↔'}),selB),
    selT,noteIn,addBtn));
 };
})();
