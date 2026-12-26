(function(){
 // ---------- 1. 🎭 Đổi giọng văn (Rewrite Tone) ----------
 window.openRewriteTone=function(msgIdx){
  if(typeof cur==='undefined'||!cur||!cur.id)return;
  const list=(typeof hist!=='undefined'&&Array.isArray(hist[cur.id]))?hist[cur.id]:null;
  if(!list||!list[msgIdx]||list[msgIdx].role!=='assistant')return;
  const target=list[msgIdx];
  const bg=document.createElement('div');bg.className='cx-ext-bg';
  const card=document.createElement('div');card.className='cx-ext-card';
  const h=document.createElement('h3');h.textContent='🎭 Đổi giọng văn câu trả lời';
  const closeB=document.createElement('button');closeB.className='gc-btn';closeB.textContent='×';closeB.onclick=()=>bg.remove();
  h.append(closeB);
  const sub=document.createElement('div');sub.style.cssText='font-size:12px;color:#9ca3af;margin-bottom:4px';
  sub.textContent='Giữ nguyên toàn bộ tình tiết, tên nhân vật và các thẻ hệ thống (<status>, <choices>, <scene>...), chỉ viết lại sắc thái lời văn.';
  const grid=document.createElement('div');grid.className='cx-tone-grid';
  const statusEl=document.createElement('div');statusEl.style.cssText='font-size:12px;color:#93c5fd;margin-top:10px;min-height:18px';
  const tones=[
   ['🔥 Kịch tính hơn','Viết lại với nhịp độ căng thẳng, giàu sức nặng cảm xúc và hình ảnh mạnh mẽ hơn.'],
   ['🌸 Dịu dàng hơn','Viết lại ấm áp, nhẹ nhàng, tinh tế và giàu sự quan tâm hơn.'],
   ['😄 Hài hước hơn','Viết lại duyên dáng, dí dỏm, thêm chút tung hứng tự nhiên nhưng không phá tính cách nhân vật.'],
   ['✂ Cô đọng hơn','Cắt bỏ câu chữ rườm rà, viết súc tích khoảng 55–70% độ dài gốc mà vẫn đủ ý và cảm xúc.'],
   ['📖 Văn học / Sâu lắng','Chau chuốt câu từ giàu chất thơ, nội tâm sâu sắc và nhịp điệu mượt mà như tiểu thuyết.']
  ];
  tones.forEach(([label,inst])=>{
   const b=document.createElement('button');b.className='cx-tone-btn';b.textContent=label;
   b.onclick=async()=>{
    statusEl.textContent='⏳ Đang viết lại theo giọng "'+label+'"…';
    Array.from(grid.querySelectorAll('button')).forEach(x=>x.disabled=true);
    try{
     const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.chat||0])||{};
     if(!api.key)throw new Error('Chưa cấu hình API key Gemini.');
     const sys='Bạn là biên tập viên nhập vai tiếng Việt. Nhiệm vụ: viết lại đoạn văn dưới đây theo đúng chỉ dẫn giọng văn. QUY TẮC TUYỆT ĐỐI: giữ nguyên 100% sự kiện, nhân vật, logic truyện và giữ nguyên định dạng/thẻ XML nếu có (<status>...</status>, <choices>...</choices>, <scene>...</scene>, <letter>...</letter>). CHỈ xuất ra bản đã viết lại, không thêm lời mở đầu hay giải thích.';
     const prompt='GIỌNG VĂN MỤC TIÊU: '+inst+'\n\nĐOẠN VĂN GỐC:\n'+target.content;
     let out='';
     if(typeof chat==='function')out=await chat([{role:'system',content:sys},{role:'user',content:prompt}],4096);
     if(!out||!String(out).trim())throw new Error('Không nhận được phản hồi.');
     if(!target._origBeforeTone)target._origBeforeTone=target.content;
     target.content=String(out).trim();
     if(typeof save==='function')save('hist',hist);
     if(typeof show==='function')show();
     else if(typeof renderAll==='function')renderAll();
     bg.remove();
     if(typeof toast==='function')toast('Đã đổi giọng văn: '+label);
    }catch(e){
     statusEl.textContent='⚠ '+(e&&e.message?e.message:'Lỗi khi viết lại.');
     Array.from(grid.querySelectorAll('button')).forEach(x=>x.disabled=false);
    }
   };
   grid.append(b);
  });
  if(target._origBeforeTone){
   const undo=document.createElement('button');undo.className='cx-tone-btn';undo.style.cssText='grid-column:span 2;text-align:center;color:#fcd34d;border-color:rgba(252,211,77,.35)';
   undo.textContent='↩ Hoàn tác về bản gốc trước khi đổi giọng';
   undo.onclick=()=>{
    target.content=target._origBeforeTone;delete target._origBeforeTone;
    if(typeof save==='function')save('hist',hist);
    if(typeof show==='function')show();
    bg.remove();
    if(typeof toast==='function')toast('Đã hoàn tác về bản gốc.');
   };
   grid.append(undo);
  }
  card.append(h,sub,grid,statusEl);
  bg.onclick=ev=>{if(ev.target===bg)bg.remove();};
  bg.append(card);document.body.append(bg);
 };

 // ---------- 2. ✨ Codex tự hành (Auto-Codex Suggest) ----------
 window.openAutoCodex=async function(){
  if(typeof cur==='undefined'||!cur||!cur.id){
   if(typeof toast==='function')toast('Hãy mở một cuộc trò chuyện trước.');return;
  }
  const cid=cur.id;
  const msgs=((typeof hist!=='undefined'&&Array.isArray(hist[cid]))?hist[cid]:[]).filter(m=>m&&!m.metaCmd&&m.content).slice(-14);
  if(msgs.length<2){
   if(typeof toast==='function')toast('Cần ít nhất vài lượt chat để quét Codex.');return;
  }
  const existing=(typeof opt!=='undefined'&&Array.isArray(opt['lorebook_'+cid]))?opt['lorebook_'+cid]:[];
  const existingNames=existing.map(x=>x.title||'').filter(Boolean);

  const bg=document.createElement('div');bg.className='cx-ext-bg';
  const card=document.createElement('div');card.className='cx-ext-card';
  const h=document.createElement('h3');h.textContent='✨ Codex tự hành';
  const closeB=document.createElement('button');closeB.className='gc-btn';closeB.textContent='×';closeB.onclick=()=>bg.remove();
  h.append(closeB);
  const body=document.createElement('div');body.innerHTML='<div style="font-size:13px;color:#93c5fd;padding:12px 0">⏳ Đang quét các lượt thoại gần nhất để tìm nhân vật phụ, địa danh, vật phẩm và sự kiện mới chưa có trong Codex…</div>';
  card.append(h,body);
  bg.onclick=ev=>{if(ev.target===bg)bg.remove();};
  bg.append(card);document.body.append(bg);

  try{
   const api=(typeof CFG!=='undefined'&&CFG.list&&CFG.list[CFG.chat||0])||{};
   if(!api.key)throw new Error('Chưa cấu hình API key Gemini.');
   const model=(api.model||'gemini-3.5-flash-lite').trim();
   const excerpt=msgs.map(m=>(m.role==='user'?'USER':'AI')+': '+String(m.content).replace(/<(status|choices|scene|letter)[^>]*>[\s\S]*?<\/\1>/gi,'').slice(0,900)).join('\n---\n');
   const sys='Bạn là trợ lý quản lý Codex cho game nhập vai. Đọc đoạn chat và liệt kê TỐI ĐA 6 mục MỚI THỰC SỰ ĐÁNG LƯU (nhân vật phụ/NPC mới, địa danh mới, vật phẩm/tổ chức mới, hoặc manh mối/bí mật quan trọng) CHƯA CÓ trong danh sách đã tồn tại.\nTrả về DUY NHẤT JSON hợp lệ:\n{"items":[{"title":"Tên mục ngắn","category":"character|location|item|lore","keys":["từ khóa 1","từ khóa 2"],"content":"Mô tả ngắn gọn 1-2 câu chính xác theo truyện"}]}\nNếu không có gì mới thì trả về {"items":[]}.';
   const ep='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
   const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':api.key},body:JSON.stringify({contents:[{parts:[{text:sys+'\n\nĐÃ CÓ TRONG CODEX (không lặp lại): '+(existingNames.join(', ')||'(trống)')+'\n\nLỊCH SỬ CHAT:\n'+excerpt}]}],generationConfig:{maxOutputTokens:1200,temperature:0.2,responseMimeType:'application/json'}})});
   if(!r.ok)throw new Error('Lỗi API '+r.status);
   const j=await r.json();
   const raw=(j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
   const a=raw.indexOf('{'),b=raw.lastIndexOf('}');
   const data=JSON.parse(raw.slice(a,b+1));
   const items=Array.isArray(data.items)?data.items.filter(x=>x&&x.title&&x.content):[];
   body.innerHTML='';
   if(!items.length){
    body.innerHTML='<div style="font-size:13px;color:#9ca3af;padding:12px 0">✅ Codex hiện tại đã rất đầy đủ — chưa phát hiện mục mới đáng lưu trong các lượt gần đây.</div>';
    return;
   }
   const catLabel=c=>c==='character'?'👤 Nhân vật':c==='location'?'📍 Địa danh':c==='item'?'🎒 Vật phẩm':'📜 Thiết lập';
   const addEntry=it=>{
    if(typeof opt==='undefined')return false;
    if(!Array.isArray(opt['lorebook_'+cid]))opt['lorebook_'+cid]=[];
    const arr=opt['lorebook_'+cid];
    if(arr.some(x=>String(x.title||'').toLowerCase()===String(it.title).toLowerCase()))return false;
    arr.push({id:'cx_'+Date.now()+'_'+Math.random().toString(36).slice(2,6),title:String(it.title).trim(),category:it.category||'lore',keys:Array.isArray(it.keys)?it.keys:[String(it.title).trim()],content:String(it.content).trim(),enabled:true,always:false,priority:1});
    if(typeof save==='function')save('opt',opt);
    return true;
   };
   const topBar=document.createElement('div');topBar.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px';
   topBar.innerHTML='<span style="font-size:12px;color:#9ca3af">Phát hiện '+items.length+' mục mới:</span>';
   const addAllB=document.createElement('button');addAllB.className='gc-btn pri';addAllB.textContent='+ Thêm tất cả';
   addAllB.onclick=()=>{
    let n=0;items.forEach(it=>{if(addEntry(it))n++;});
    if(typeof toast==='function')toast('Đã thêm '+n+' mục vào Codex!');
    bg.remove();
   };
   topBar.append(addAllB);body.append(topBar);
   items.forEach(it=>{
    const row=document.createElement('div');row.className='cx-auto-item';
    const hd=document.createElement('div');hd.className='cx-auto-head';
    hd.append(Object.assign(document.createElement('span'),{textContent:catLabel(it.category)+' · '+it.title}));
    const ab=document.createElement('button');ab.className='gc-btn';ab.textContent='+ Thêm';
    ab.onclick=()=>{if(addEntry(it)){ab.textContent='✓ Đã thêm';ab.disabled=true;ab.style.color='#86efac';if(typeof toast==='function')toast('Đã thêm "'+it.title+'" vào Codex!');}};
    hd.append(ab);
    const bd=document.createElement('div');bd.className='cx-auto-body';bd.textContent=it.content;
    row.append(hd,bd);body.append(row);
   });
  }catch(e){
   body.innerHTML='<div style="font-size:13px;color:#fca5a5;padding:12px 0">⚠ '+(e&&e.message?e.message:'Không quét được Codex.')+'</div>';
  }
 };

})();
