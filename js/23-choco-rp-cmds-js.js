(()=>{
 const CONTINUITY_RULES = `[CONTINUITY & LONG-TERM MEMORY RULES]
- Treat prior summaries, Codex, Arc/Chap, and established history as canon and let them inform every judgment.
- Keep referencing past events, relationship maps, flags, and setting notes naturally when relevant.
- Bonds, arcs, promises, grudges, and shared memories established early stay in force.
- Consequences persist; nothing fades without a stated in-story cause.
- Where the record is thin, defer to what exists rather than inventing contradictory details.
- Check new developments against the established setting and lore before committing to them.
- The sequence and outcomes of key events stay fixed.
- Every relationship and action builds on the accumulated record.
- Settled dynamics do not reset unless a meaningful event changes them.
- A long-absent character returns with memories and standing intact.`;

 window.getContinuityRulesBlock=function(cid){
  if(!cid)return '';
  if(typeof opt!=='undefined'&&opt['continuity_'+cid]===false)return '';
  return CONTINUITY_RULES;
 };

 const CMD_DEFS=[
  {id:'luckyroll',aliases:['luckyroll','lucky','roll'],ic:'🎲',label:'/LuckyRoll',meta:false,needsArg:false,desc:'Tung xúc xắc thật 1–100 (JS RNG) rồi tạo sự kiện đúng mức vận may.'},
  {id:'event',aliases:['event','bienco','sukien'],ic:'⚡',label:'/Event <chủ đề>',meta:false,needsArg:true,hint:'Gõ chủ đề/cường độ (vd: căng, nhẹ, bí mật) rồi gửi — hoặc gửi trống để AI tự chọn.',desc:'Tạo biến cố bất ngờ phù hợp thể loại ngay trong cảnh hiện tại. Dễ ghép combo với /LuckyRoll.'},
  {id:'quest',aliases:['quest','nhiemvu'],ic:'📜',label:'/Quest <mục tiêu | log>',meta:false,needsArg:true,hint:'Gõ "log" để xem nhiệm vụ đang mở/đã xong, hoặc gõ hướng mục tiêu (để trống AI tự tạo 1 quest mới).',desc:'Tạo 1 nhiệm vụ cụ thể có các bước rõ ràng, hoặc xem nhật ký (/Quest log).'},
  {id:'inventory',aliases:['inventory','inv','tuido','hanhtrang'],ic:'🎒',label:'/Inventory',meta:true,needsArg:false,desc:'Kiểm tra trang bị, vật phẩm quan trọng và tiền bạc đang có theo đúng lịch sử truyện (ẩn khỏi NPC).'},
  {id:'povswitch',aliases:['povswitch','pov','gocnhin'],ic:'👁️',label:'/POVSwitch <tên>',meta:true,needsArg:true,hint:'Gõ tên nhân vật muốn đổi góc nhìn rồi gửi (để trống AI chọn người đang giấu nhiều nhất).',desc:'Kể lại đúng cảnh vừa rồi ở ngôi thứ nhất qua mắt 1 nhân vật (ẩn khỏi NPC).'},
  {id:'meanwhile',aliases:['meanwhile','tronglucdo','canhsongsong'],ic:'🎬',label:'/Meanwhile <nơi/tên>',meta:true,needsArg:true,hint:'Gõ địa điểm hoặc nhân vật khác rồi gửi (để trống AI tự chọn cảnh song song đắt giá).',desc:'Ngó nhanh xem 1 nhân vật/nơi khác đang làm gì ngay lúc này, không rẽ hướng cốt truyện (ẩn khỏi NPC).'},
  {id:'forum',aliases:['forum','diendan'],ic:'📋',label:'/Forum',meta:true,needsArg:false,desc:'Diễn đàn ẩn danh của thế giới bàn tán về cảnh hiện tại (ẩn khỏi NPC).'},
  {id:'audience',aliases:['audience','chat','live'],ic:'📺',label:'/Audience',meta:true,needsArg:false,desc:'6–10 bình luận livestream của khán giả bên ngoài (ẩn khỏi NPC).'},
  {id:'daydream',aliases:['daydream','mo','suynghi'],ic:'💭',label:'/Daydream <tên>',meta:true,needsArg:true,hint:'Gõ tên nhân vật rồi bấm Gửi (hoặc gửi luôn để AI tự chọn).',desc:'Suy nghĩ/mộng tưởng thầm kín của 1 NPC về bạn (ẩn khỏi NPC).'},
  {id:'narrator',aliases:['narrator','danchuyen'],ic:'🎙️',label:'/Narrator',meta:true,needsArg:false,desc:'Người dẫn chuyện toàn tri kiểu anime bình luận hóm hỉnh cảnh hiện tại (ẩn khỏi NPC).'},
  {id:'relations',aliases:['relations','rel','quanhe'],ic:'🔗',label:'/Relations',meta:true,needsArg:false,desc:'Bản đồ quan hệ dạng chữ (-100 đến +100) kèm lý do & mong muốn (ẩn khỏi NPC).'},
  {id:'admirer',aliases:['admirer','nguoiyeuthich'],ic:'💘',label:'/Admirer',meta:false,needsArg:false,desc:'1 nhân vật phụ mới xuất hiện bày tỏ hứng thú & phản ứng thật của dàn NPC.'},
  {id:'advance',aliases:['advance','daytruyen'],ic:'⏩',label:'/Advance',meta:false,needsArg:false,desc:'Đẩy cốt truyện bằng 1 hệ quả hợp lý bám theo Arc/Chap hiện tại.'},
  {id:'ending',aliases:['ending','ket'],ic:'🏁',label:'/Ending',meta:false,needsArg:false,desc:'Khép lại câu chuyện bằng cảnh kết & Epilogue theo đúng lựa chọn của bạn.'}
 ];

 function _rpcMatch(cmd){
  const k=String(cmd||'').toLowerCase().trim();
  return CMD_DEFS.find(d=>d.aliases.includes(k))||null;
 }
 function _rpcRollTier(n){
  if(n<=10)return 'Đại họa (Disaster)';
  if(n<=35)return 'Trắc trở (Setback)';
  if(n<=65)return 'Bình thường (Ordinary)';
  if(n<=90)return 'Thuận lợi (Good break)';
  return 'Đại vận may (Extraordinary luck)';
 }
 function _rpcIsQuestLog(arg){
  const a=String(arg||'').toLowerCase().trim();
  return /^(log|status|nhatky|nhật ký|ds|list|xem)$/.test(a);
 }
 function _rpcBuildCtx(cid){
  const parts=[];
  const pName=(typeof me!=='undefined'&&me&&me.name)||'người chơi';
  const h=((typeof hist!=='undefined'&&hist[cid])||[]).filter(m=>(m.role==='user'||m.role==='assistant')&&!m.metaCmd);
  const lastMsgs=h.slice(-8);
  const lastPlain=lastMsgs.map(m=>String(m.content||'')).join(' ');

  if(typeof cur!=='undefined'&&cur){
   parts.push('=== TÀI LIỆU NỀN & LUẬT CỐT LÕI (BẮT BUỘC TUÂN THỦ, KHÔNG BỊA SAI) ===\n'+
    'Truyện: '+(cur.name||'')+
    (cur.context?'\nBối cảnh: '+String(cur.context).slice(0,2200):'')+
    (cur.cast?'\nDàn nhân vật:\n'+String(cur.cast).slice(0,2600):'')+
    (cur.brief?'\nTài liệu nền:\n'+String(cur.brief).slice(0,12000):''));
  }
  if(typeof profilesPromptBlock==='function'){
   const pb=String(profilesPromptBlock(cid)||'').trim();
   if(pb)parts.push(pb.slice(0,3000));
  }
  parts.push('=== NHÂN VẬT NGƯỜI CHƠI ({user}) ===\nTên: '+pName+(typeof me!=='undefined'&&me&&me.desc?'\nMô tả: '+String(me.desc).slice(0,600):''));
  if(opt['mem_'+cid])parts.push('=== GHI CHÚ CỐ ĐỊNH ===\n'+String(opt['mem_'+cid]));
  if(typeof memoryPrompt==='function'){
   const mp=String(memoryPrompt(cid)||'').trim();
   if(mp)parts.push('=== KÝ ỨC DÀI HẠN ===\n'+mp.slice(0,3000));
  }
  if(typeof window.getLorebookReminder==='function'){
   const lb=String(window.getLorebookReminder(cid,lastPlain,lastMsgs)||'').trim();
   if(lb)parts.push(lb);
  }
  if(typeof window.getJournalMemoryReminder==='function'){
   const jn=String(window.getJournalMemoryReminder(cid,lastPlain)||'').trim();
   if(jn)parts.push(jn);
  }
  const sb=opt['statusBoard_'+cid];
  if(sb)parts.push('=== STATUS HIỆN TẠI ===\n'+JSON.stringify({location:sb.location,time:sb.time,weather:sb.weather,mood:sb.mood,task:sb.task,items:sb.items,present:sb.present}));
  const rw=Array.isArray(opt['relWeb_'+cid])?opt['relWeb_'+cid]:[];
  if(rw.length)parts.push('=== SƠ ĐỒ QUAN HỆ ===\n'+rw.map(r=>'- '+r.a+' ↔ '+r.b+' ('+r.type+'): '+(r.note||'')).join('\n'));
  if(lastMsgs.length){
   parts.push('=== DIỄN BIẾN GẦN NHẤT (PHẢI NỐI TIẾP ĐÚNG CẢNH, ĐÚNG ĐỊA ĐIỂM & ĐÚNG NHÂN VẬT ĐANG CÓ MẶT) ===\n'+
    lastMsgs.map(m=>(m.role==='user'?pName+': ':'Truyện: ')+String(m.content||'').replace(/<choices>[\s\S]*?<\/choices>/gi,'').replace(/\[\[IMG_[^\]]+\]\]/g,'').slice(0,1600)).join('\n---\n'));
  }
  const cont=typeof window.getContinuityRulesBlock==='function'?window.getContinuityRulesBlock(cid):'';
  if(cont)parts.push(cont);
  parts.push('[QUY TẮC CHỐNG BỊA ĐẶT]: CHỈ dựa trên đúng bối cảnh, thiết lập, quy tắc thế giới và sự kiện ĐÃ XẢY RA ở trên. TUYỆT ĐỐI KHÔNG tự gộp các phe phái/gia tộc/nhân vật khác nhau, KHÔNG bịa cảnh quá khứ/sự kiện chưa hề xảy ra, và phải giữ đúng vị trí địa lý ngay tại tin nhắn cuối cùng.');
  return parts.join('\n\n');
 }

 function _rpcPrompt(def,arg,cid){
  const pName=(typeof me!=='undefined'&&me&&me.name)||'người chơi';
  const noGod='TUYỆT ĐỐI KHÔNG viết lời thoại, hành động, suy nghĩ, cảm xúc hay quyết định thay cho '+pName+'. Dừng đúng chỗ chờ '+pName+' phản hồi.';
  const ctx=_rpcBuildCtx(cid);

  if(def.id==='luckyroll'){
   const n=Math.floor(Math.random()*100)+1;
   const tier=_rpcRollTier(n);
   return {
    roll:n,tier,isMeta:false,
    prompt:'[LỆNH /LuckyRoll — SỐ XÚC XẮC THẬT ĐÃ TUNG]: '+n+'/100 — '+tier+'\n'+
     'Quy tắc:\n- Mở đầu BẮT BUỘC đúng dòng: 🎲 Luck: '+n+'/100 — '+tier+'\n- Viết 100–200 từ tiếng Việt mô tả sự kiện tiếp theo xảy ra tương ứng đúng mức may mắn đó, bám sát bối cảnh và cảnh hiện tại (không phá thể loại).\n- Điểm thấp gây rắc rối/khó xử hợp lý, KHÔNG gây chết ngay hay hỏng cốt truyện.\n- '+noGod+'\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='event'){
   const theme=String(arg||'').trim();
   return {
    isMeta:false,
    prompt:'[LỆNH /Event — BIẾN CỐ BẤT NGỜ NGAY TRONG CẢNH HIỆN TẠI]\n'+
     (theme?'Chủ đề / cường độ người chơi yêu cầu: '+theme+'\n':'Không có chủ đề cụ thể — hãy tự chọn 1 bất ngờ hợp lý với thể loại và bối cảnh hiện tại.\n')+
     'Quy tắc:\n- Tạo 1 biến cố, bước ngoặt hoặc tình huống phát sinh phù hợp tuyệt đối với thể loại, bối cảnh và địa điểm hiện tại (không phá canon, không gây chết ngay).\n- Đẩy căng thẳng/hứng thú lên và miêu tả phản ứng tức thì của môi trường/NPC xung quanh.\n- Độ dài 120–220 từ tiếng Việt.\n- '+noGod+'\nFormat bắt buộc:\n⚡ **Event Triggered**\n\n(mô tả biến cố và phản ứng môi trường/NPC ngay lúc đó)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='quest'){
   if(_rpcIsQuestLog(arg)){
    return {
     isMeta:true,
     prompt:'[LỆNH /Quest log — NHẬT KÝ NHIỆM VỤ HIỆN TẠI]\nTạm dừng diễn biến và liệt kê CHỈ các mục tiêu/nhiệm vụ đang mở và đã hoàn thành dựa trên lịch sử câu chuyện đã có (KHÔNG tự bịa nhiệm vụ chưa hề xuất hiện).\nFormat bắt buộc (tiếng Việt, giọng hợp thể loại thế giới):\n📜 **Quest Log**\n- **Đang thực hiện:**\n  - [ ] (liệt kê cụ thể từng mục tiêu đang mở, hoặc ghi "Chưa có nhiệm vụ rõ ràng nào đang mở.")\n- **Đã hoàn thành:**\n  - [x] (liệt kê nếu có, hoặc ghi "Chưa có.")\n\nNGỮ CẢNH:\n'+ctx
    };
   }
   const focus=String(arg||'').trim();
   return {
    isMeta:false,
    prompt:'[LỆNH /Quest — TẠO 1 NHIỆM VỤ CỤ THỂ, CÓ THỂ KIỂM CHỨNG]\n'+
     (focus?'Hướng mục tiêu người chơi gợi ý: '+focus+'\n':'')+
     'Quy tắc BẮT BUỘC:\n- Tạo ĐÚNG 1 nhiệm vụ bám sát 1–2 tin nhắn gần nhất, địa điểm và NPC đang liên quan trực tiếp (không phá thể loại).\n- CẤM viết mục tiêu mơ hồ/trừu tượng (như "tìm hiểu thêm", "cải thiện mối quan hệ", "giải quyết vấn đề", "chứng minh bản thân"). Phải nêu rõ ĐỐI TƯỢNG/VẬT PHẨM/ĐỊA ĐIỂM + HÀNH ĐỘNG quan sát được để biết chắc lúc nào xong.\n- Bắt buộc có 2–3 bước hành động cụ thể, điều kiện hoàn thành rõ ràng, hạn chót/hệ quả nếu bỏ qua, và phần thưởng thực tế trong thế giới truyện.\n- KHÔNG tự hoàn thành nhiệm vụ và KHÔNG ép '+pName+' phải nhận ngay — dừng ngay sau khi trình bày quest.\nFormat bắt buộc (tiếng Việt):\n📜 **Quest: [Tên ngắn gọn, cụ thể]**\n- **Mục tiêu:** [1 câu rõ: làm gì / gặp ai / lấy hoặc giao thứ gì / ở đâu]\n- **Các bước:**\n  1. [Bước cụ thể đầu tiên]\n  2. [Bước tiếp theo]\n  3. [Bước chốt, nếu cần]\n- **Điều kiện hoàn thành:** [Trạng thái kiểm chứng được]\n- **Hạn / Rủi ro:** [Mốc thời gian hoặc hậu quả hợp lý nếu không làm]\n- **Độ khó:** [Cấp/mức hợp thể loại]\n- **Phần thưởng:** [Cụ thể trong thế giới: vật phẩm, tiền, thông tin, uy tín, đặc quyền…]\n- **Thưởng phụ (tùy chọn):** [1 điều kiện phụ cụ thể]\n*(1 câu ngắn dẫn nhập nối từ cảnh hiện tại)*\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='inventory'){
   const focus=String(arg||'').trim();
   return {
    isMeta:true,
    prompt:'[LỆNH /Inventory — KIỂM TRA HÀNH TRANG & VẬT PHẨM]\nTạm dừng diễn biến và thống kê chính xác những gì '+pName+' đang mang theo dựa CHỈ trên lịch sử truyện và bảng Status đã ghi nhận (TUYỆT ĐỐI KHÔNG tự bịa vật phẩm chưa từng nhận hoặc đã dùng/mất).\n'+
     (focus?'Người chơi muốn tập trung kiểm tra: '+focus+'\n':'')+
     'Giữ giọng văn hợp thể loại thế giới (vd: cửa sổ hệ thống nếu fantasy/RPG, kiểm tra túi đồ nếu hiện đại, sổ kiểm kê nếu cổ trang/quý tộc). KHÔNG đẩy thời gian tiến lên. '+noGod+'\nFormat bắt buộc (tiếng Việt):\n🎒 **Inventory**\n- **Đang trang bị:** [liệt kê hoặc "Không rõ"]\n- **Vật phẩm / Đồ quan trọng:** [liệt kê kèm ghi chú ngắn hoặc "Không có"]\n- **Vật phẩm tiêu hao:** [nếu có]\n- **Tiền tệ / Tài nguyên:** [số lượng đã biết hoặc "Chưa xác định trong truyện"]\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='povswitch'){
   const who=String(arg||'').trim()||'nhân vật đang giấu nhiều điều hoặc có nhiều mâu thuẫn nội tâm nhất trong cảnh vừa rồi';
   return {
    isMeta:true,
    prompt:'[LỆNH /POVSwitch — KỂ LẠI CẢNH VỪA RỒI Ở GÓC NHÌN KHÁC]\nKể lại CHÍNH XÁC cảnh vừa xảy ra gần nhất ở ngôi thứ nhất (xưng "tôi"/đại từ đúng tính cách) qua góc nhìn của: '+who+'.\nQuy tắc:\n- CÙNG sự kiện, CÙNG mốc thời gian — chỉ đổi góc nhìn.\n- Cho thấy họ nhận ra điều gì mà '+pName+' bỏ lỡ, hiểu lầm điều gì, và điều gì họ chọn KHÔNG nói ra.\n- KHÔNG thêm sự kiện mới và KHÔNG sửa bất kỳ sự thật nào đã thiết lập.\n- '+pName+' chỉ xuất hiện như cách nhân vật này quan sát từ bên ngoài (không đọc được suy nghĩ của '+pName+').\n- 150–250 từ tiếng Việt.\nFormat bắt buộc:\n👁️ **POV: [Tên nhân vật]**\n(nội dung ngôi thứ nhất)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='meanwhile'){
   const target=String(arg||'').trim()||'một nhân vật khác đã xuất hiện trong truyện nhưng hiện không ở cùng cảnh với '+pName;
   return {
    isMeta:true,
    prompt:'[LỆNH /Meanwhile — GÓC MÁY XEM NHANH NHÂN VẬT KHÁC ĐANG LÀM GÌ]\nCắt máy thoáng qua ĐÚNG THỜI ĐIỂM HIỆN TẠI để xem nhân vật/địa điểm sau đang làm gì: '+target+'.\nQuy tắc BẮT BUỘC:\n- ĐÂY CHỈ LÀ CẢNH QUAN SÁT (slice-of-life/status snapshot), TUYỆT ĐỐI KHÔNG rẽ hướng cốt truyện, KHÔNG tự bịa âm mưu mới, phản diện mới, biến cố lớn hay bước ngoặt bất ngờ.\n- Chỉ mô tả: họ đang ở đâu, đang làm việc gì bình thường/đúng tính cách, tâm trạng hiện tại ra sao, và tối đa 1–2 câu thoại ngắn tự nhiên (nếu có người ở cạnh hoặc đang nhắn tin/lẩm bẩm).\n- Giữ đúng tính cách, địa điểm và mối quan hệ đã thiết lập. Chỉ nhắc nhẹ đến '+pName+' nếu hợp tâm trạng nhân vật đó.\n- KHÔNG đẩy mốc thời gian, KHÔNG đổi vị trí của '+pName+' và KHÔNG nhập cảnh này vào cảnh chính.\n- Ngắn gọn 80–150 từ tiếng Việt.\nFormat bắt buộc:\n🎬 **Meanwhile — [Tên nhân vật / Địa điểm]**\n(mô tả ngắn cảnh đang diễn ra lúc này)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='forum'){
   return {
    isMeta:true,
    prompt:'[LỆNH /Forum — DIỄN ĐÀN ẨN DANH TRONG THẾ GIỚI]\nTạm dừng RP và xuất 1 bài đăng trên diễn đàn ẩn danh của thế giới truyện (người thường, nhân viên, cư dân, người qua đường — thiên vị, buồn cười, đoán mò, chỉ biết những gì công khai, KHÔNG biết suy nghĩ nội tâm).\nPha trộn phản ứng: 1 người đoán đúng, 1 người hiểu sai bét, 1 người chỉ quan tâm chuyện vặt.\nFormat bắt buộc:\n📋 [Tên diễn đàn phù hợp thế giới]\n━━━━━━━━━━━━\n[Tiêu đề bài đăng]\n└ (bình luận ẩn danh)\n└ (bình luận ẩn danh)\n└ (bình luận ẩn danh)\n└ (bình luận ẩn danh)\n└ (bình luận ẩn danh)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='audience'){
   return {
    isMeta:true,
    prompt:'[LỆNH /Audience — KHÁN GIẢ LIVESTREAM BÊN NGOÀI]\nTạm dừng RP và viết 6–10 bình luận ngắn kiểu livestream của khán giả bên ngoài đang xem cảnh hiện tại (chỉ phản ứng với điều nhìn thấy trên màn hình, KHÔNG biết suy nghĩ ẩn). Đa dạng: có người cổ vũ '+pName+', có người la ó lựa chọn tệ, có người ship cặp, có người hiểu lầm hài hước.\nFormat bắt buộc:\n📺 Live chat\n━━━━━━━━━━━━\n[nickname] bình luận ngắn\n...\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='daydream'){
   const who=String(arg||'').trim()||'nhân vật đang tập trung chú ý đến '+pName+' nhất trong cảnh hiện tại';
   return {
    isMeta:true,
    prompt:'[LỆNH /Daydream — MỘNG TƯỞNG THẦM KÍN]\nĐây là trí tưởng tượng KHÔNG xảy ra thật. Viết dưới góc nhìn/giọng điệu đúng tính cách của: '+who+'. Mô tả cảnh họ thầm tưởng tượng về '+pName+', ước cảnh vừa rồi diễn ra theo ý mình thế nào, điều họ không bao giờ dám nói thành lời. Giọng lãng mạn hoặc hài hước nhẹ nhàng, dưới 150 từ tiếng Việt.\nFormat bắt buộc:\n💭 [Tên nhân vật]\'s daydream\n(nội dung)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='narrator'){
   return {
    isMeta:true,
    prompt:'[LỆNH /Narrator — NGƯỜI DẪN CHUYỆN TOÀN TRI]\nNhập vai người dẫn chuyện kiểu anime hóm hỉnh, hơi "cà khịa" nhẹ/kịch tính để bình luận cảnh hiện tại: đối chiếu giữa lời nói/vẻ ngoài của nhân vật với cảm xúc thật bên trong, động cơ ẩn hoặc sự trớ trêu giữa các nhân vật. KHÔNG đẩy thời gian tiến lên. '+noGod+'\nFormat bắt buộc (100–160 từ tiếng Việt):\n🎙️ Narrator:\n(lời bình luận)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='relations'){
   return {
    isMeta:true,
    prompt:'[LỆNH /Relations — BẢN ĐỒ QUAN HỆ -100 ĐẾN +100]\nDựa CHỈ trên diễn biến đã xảy ra (không bịa sự kiện chưa có; nếu chưa rõ cảm xúc thì ghi rõ chưa rõ). Bao gồm mọi nhân vật đã xuất hiện/nhắc đến và các mối liên kết chéo giữa họ.\nFormat bắt buộc:\n🔗 Relationships\n━━━━━━━━━━━━\n[Tên] → '+pName+': [điểm từ -100 đến +100] ([nhãn ngắn])\n└ Vì: (1 sự kiện cụ thể)\n└ Muốn: (1 dòng điều họ muốn tiếp theo)\n━━━━━━━━━━━━\nGiữa các nhân vật:\n- (mỗi cặp 1 dòng)\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='admirer'){
   return {
    isMeta:false,
    prompt:'[LỆNH /Admirer — NHÂN VẬT PHỤ HỨNG THÚ VỚI '+pName+']\nTạo 1 nhân vật phụ hoàn toàn hợp lý với bối cảnh hiện tại của thế giới truyện. Cho họ: tên đầy đủ, 1 chi tiết ngoại hình/tính cách nổi bật và 1 cách tiếp cận rõ ràng (táo bạo, vụng về, khéo léo hoặc trêu chọc). Miêu tả chân thực phản ứng của các nhân vật đang có mặt (ghen, thích thú, khó chịu hoặc thờ ơ đúng tính cách). Giữ nhẹ nhàng, tinh tế. 150–250 từ tiếng Việt. '+noGod+'\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  if(def.id==='advance'){
   return {
    isMeta:false,
    prompt:'[LỆNH /Advance — ĐẨY CỐT TRUYỆN]\nCâu chuyện đang chững lại. Hãy tung ra 1 sự kiện mới (100–250 từ tiếng Việt) ưu tiên là HỆ QUẢ của những gì đã xảy ra hoặc bám theo Arc/Chap hiện tại (người chờ tới lượt xuất hiện, bí mật lộ một phần, hạn chót tới gần...). KHÔNG giải quyết hết cả Arc — đặt ra 1 câu hỏi/tình huống mới buộc '+pName+' phải đối mặt. '+noGod+'\n\nNGỮ CẢNH:\n'+ctx
   };
  }
  return {
   isMeta:false,
   prompt:'[LỆNH /Ending — KẾT THÚC CÂU CHUYỆN]\nCân nhắc toàn bộ diễn biến, lựa chọn, lời hứa và quan hệ với từng nhân vật để chọn cái kết xứng đáng (không ép happy ending; ngọt, đắng nhẹ hay lạnh lùng đều hợp nếu đúng mạch). Khép lại các tuyến quan trọng, mỗi nhân vật chính có 1 nhịp chia tay đúng giọng.\nFormat bắt buộc:\n### Ending\n(cảnh kết, 200–400 từ tiếng Việt)\n\n### Epilogue\n- (1 dòng mỗi nhân vật chính: họ đi về đâu)\n\nNGỮ CẢNH:\n'+ctx
  };
 }

 async function executeRpCmd(def,arg){
  if(typeof cur==='undefined'||!cur)return;
  if(typeof busy!=='undefined'&&busy){if(typeof toast==='function')toast('Đợi lượt trả lời hiện tại xong đã.');return;}
  if(typeof hasAI!=='function'||!hasAI()){if(typeof toast==='function')toast('Chưa cấu hình API Gemini trong Cài đặt.');return;}
  const cid=cur.id;
  const h=hist[cid]||(hist[cid]=[]);
  const {prompt,roll,isMeta}=_rpcPrompt(def,arg,cid);
  const useMeta=typeof isMeta==='boolean'?isMeta:!!def.meta;

  const logEl=document.getElementById('log');
  const waitEl=document.createElement('div');
  waitEl.className='rpc-card'+(useMeta?'':' story');
  waitEl.textContent=def.ic+' Đang chạy '+def.label+(def.id==='luckyroll'?' (xúc xắc: '+roll+'/100)':'')+(arg?' '+arg:'')+'…';
  if(logEl){logEl.append(waitEl);logEl.scrollTop=logEl.scrollHeight;}
  if(typeof busy!=='undefined')busy=true;

  try{
   const [cmdRule,cmdCtx]=prompt.split('\n\nNGỮ CẢNH:\n');
   const apiMsgs=cmdCtx
    ?[{role:'system',content:'Bạn là AI hỗ trợ nhập vai tuân thủ TUYỆT ĐỐI tài liệu nền, Codex, Ký ức dài hạn, Continuity rules và diễn biến gần nhất. KHÔNG tự bịa mâu thuẫn.\n\n'+cmdCtx},{role:'user',content:cmdRule}]
    :[{role:'user',content:prompt}];
   const reply=String(await chat(apiMsgs,def.id==='ending'?2600:1600)||'').trim();
   waitEl.remove();
   if(!reply)throw Error('Không nhận được phản hồi.');
   // Meta commands are marked metaCmd:true so AI NPCs NEVER read them on future turns!
   const msg={role:'assistant',content:reply,metaCmd:useMeta,rpCmd:def.label};
   h.push(msg);
   if(typeof keep==='function')keep('hist',hist);
   if(typeof bubble==='function'){
    const b=bubble(msg,h.length-1);
    if(b&&useMeta){
     b.style.borderLeft='3px solid #a855f7';
     b.style.background='rgba(139,92,246,.08)';
     const tag=document.createElement('div');
     tag.style.cssText='font-size:10.5px;color:#c4b5fd;margin-bottom:4px;font-weight:600';
     tag.textContent=def.ic+' '+def.label+(def.id==='quest'?' log':'')+' · Ẩn khỏi bộ nhớ NPC';
     b.prepend(tag);
    }
    if(b&&!useMeta&&def.id==='ending'&&typeof toast==='function'){
     toast('Đã viết cảnh kết! Bạn vẫn có thể bấm 🌿 để giữ mốc trước đó.');
    }
   }
  }catch(e){
   waitEl.textContent='⚠️ Lỗi '+def.label+': '+(e&&e.message||e);
  }finally{
   if(typeof busy!=='undefined')busy=false;
  }
 }

 window.tryRunRpCmd=function(cmd,arg){
  const def=_rpcMatch(cmd);
  if(!def)return false;
  executeRpCmd(def,arg);
  return true;
 };

 window.openRpCmdPalette=function(){
  if(typeof cur==='undefined'||!cur)return;
  const cid=cur.id;
  const contWrap=el('label',{style:'display:flex;align-items:center;gap:8px;padding:8px 10px;margin:0 0 8px;border-radius:10px;background:rgba(16,185,129,.1);border:1px solid rgba(52,211,153,.3);font-size:12px;color:#d1fae5;cursor:pointer'});
  const contCb=el('input',{type:'checkbox',checked:opt['continuity_'+cid]!==false,style:'accent-color:#10b981;width:16px;height:16px;margin:0'});
  contCb.onchange=()=>{opt['continuity_'+cid]=contCb.checked;if(typeof save==='function')save('opt',opt);if(typeof toast==='function')toast(contCb.checked?'Đã bật Continuity Rules (giữ mạch & ký ức dài hạn).':'Đã tắt Continuity Rules.');};
  contWrap.append(contCb,el('span',{textContent:'🔒 Giữ mạch truyện & ký ức dài hạn (Continuity Rules)'}));
  const _makeQuickToggle=(optKey,label,onMsg,offMsg,accent)=>{
   const w=el('label',{style:'display:flex;align-items:center;gap:8px;padding:7px 10px;margin:0 0 6px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.11);font-size:12px;color:#e5e7eb;cursor:pointer'});
   const cb=el('input',{type:'checkbox',checked:opt[optKey]!==false,style:'accent-color:'+accent+';width:16px;height:16px;margin:0'});
   cb.onchange=()=>{opt[optKey]=cb.checked;if(typeof save==='function')save('opt',opt);if(typeof toast==='function')toast(cb.checked?onMsg:offMsg);};
   w.append(cb,el('span',{textContent:label}));
   return w;
  };
  const srWrap=_makeQuickToggle('smartRecall_'+cid,'🧠 Smart Recall (tự lục lại lời thoại cũ 0 API)','Đã bật Smart Recall.','Đã tắt Smart Recall.','#38bdf8');
  const acWrap=_makeQuickToggle('antiCliche_'+cid,'🧹 Chống lặp văn & cụm sáo mòn (Anti-Cliché)','Đã bật Chống lặp văn.','Đã tắt Chống lặp văn.','#f43f5e');
  const inspBtn=el('button',{type:'button',textContent:'🔍 Soi Prompt & Ước tính Token',style:'width:100%;padding:8px 10px;margin:0 0 8px;border-radius:10px;background:rgba(56,189,248,.13);border:1px solid rgba(56,189,248,.35);color:#bae6fd;font-size:12px;font-weight:600;cursor:pointer',onclick:()=>{const d=document.getElementById('dlg');if(d&&d.open)d.close();if(typeof window.openPromptInspector==='function')window.openPromptInspector();}});
  const whBtn=el('button',{type:'button',textContent:opt['whisper_'+cid]?'🤫 Đạo diễn (ĐANG GÀI LỜI THÌ THẦM ●)':'🤫 Lời thì thầm Đạo diễn (kín)',style:'width:100%;padding:8px 10px;margin:0 0 8px;border-radius:10px;background:'+(opt['whisper_'+cid]?'rgba(244,114,182,.2)':'rgba(244,114,182,.1)')+';border:1px solid rgba(244,114,182,.38);color:#fbcfe8;font-size:12px;font-weight:600;cursor:pointer',onclick:()=>{const d=document.getElementById('dlg');if(d&&d.open)d.close();if(typeof window.openDirectorWhisper==='function')window.openDirectorWhisper();}});

  const grid=el('div',{className:'rpc-grid'});
  CMD_DEFS.forEach(def=>{
   const b=el('button',{type:'button',className:'rpc-item'},
    el('span',{className:'rpc-ic',textContent:def.ic}),
    el('div',{className:'rpc-info'},
     el('div',{className:'rpc-top'},
      el('span',{className:'rpc-name',textContent:def.label}),
      el('span',{className:'rpc-tag'+(def.meta?'':' story'),textContent:def.meta?'Ẩn khỏi NPC':'Trong truyện'})),
     el('div',{className:'rpc-desc',textContent:def.desc})));
   b.onclick=()=>{
    const d=document.getElementById('dlg');
    if(def.needsArg){
     if(d)d.close();
     const inp=document.getElementById('in');
     const slash='/'+def.aliases[0]+' ';
     if(inp){inp.value=slash;inp.focus();if(typeof toast==='function')toast(def.hint||'Gõ tham số rồi bấm Gửi.');}
     return;
    }
    if(def.id==='ending'&&typeof toast==='function'){
     toast('Mẹo: dùng 🌿 Mốc lưu trước khi chạy /Ending nếu muốn giữ đường quay lại.');
    }
    if(d)d.close();
    executeRpCmd(def,'');
   };
   grid.append(b);
  });
  const simgWrap=el('div',{style:'display:grid;gap:6px;padding:8px 10px;margin:0 0 8px;border-radius:10px;background:rgba(139,92,246,.1);border:1px solid rgba(167,139,250,.32);font-size:12px;color:#ede9fe'});
  const simgRow1=el('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap'});
  const simgLbl=el('label',{style:'display:flex;align-items:center;gap:8px;cursor:pointer;flex:1 1 160px;min-width:0;white-space:normal;line-height:1.3'});
  const simgCb=el('input',{type:'checkbox',checked:opt['autoCharCard_'+cid]!==false,style:'accent-color:#a855f7;width:16px;height:16px;margin:0'});
  simgCb.onchange=()=>{opt['autoCharCard_'+cid]=simgCb.checked;if(typeof save==='function')save('opt',opt);if(typeof toast==='function')toast(simgCb.checked?'Đã bật hiện ảnh Hồ sơ NV giữa chat.':'Đã tắt hiện ảnh Hồ sơ NV giữa chat.');};
  simgLbl.append(simgCb,el('span',{textContent:'🖼 Hiện ảnh Hồ sơ NV giữa chat'}));
  const simgSel=el('select',{style:'width:auto!important;flex:0 0 auto!important;min-width:96px;max-width:130px;background:#17191e;color:#e5e7eb;border:1px solid rgba(255,255,255,.16);border-radius:8px;padding:4px 8px;font-size:11.5px'});
  [1,2,3,4,5,8].forEach(n=>{const o=el('option',{value:String(n),textContent:n===1?'Mỗi câu':('Cách '+n+' câu')});if(Number(opt['autoCharCardEvery_'+cid]||3)===n)o.selected=true;simgSel.append(o);});
  simgSel.onchange=()=>{opt['autoCharCardEvery_'+cid]=Number(simgSel.value);if(typeof save==='function')save('opt',opt);};
  simgRow1.append(simgLbl,simgSel);
  const simgRow2=el('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:#ddd6fe'});
  simgRow2.append(el('span',{textContent:'Số ảnh tối đa trong 1 tin nhắn:'}));
  const perMsgSel=el('select',{style:'width:auto!important;flex:0 0 auto!important;min-width:96px;max-width:130px;background:#17191e;color:#e5e7eb;border:1px solid rgba(255,255,255,.16);border-radius:8px;padding:4px 8px;font-size:11.5px'});
  [1,2,3,4,5].forEach(n=>{const o=el('option',{value:String(n),textContent:n+' ảnh / câu'});if(Number(opt['autoCharCardPerMsg_'+cid]||1)===n)o.selected=true;perMsgSel.append(o);});
  perMsgSel.onchange=()=>{opt['autoCharCardPerMsg_'+cid]=Number(perMsgSel.value);if(typeof save==='function')save('opt',opt);};
  simgRow2.append(perMsgSel);
  const landLbl=el('label',{style:'display:flex;align-items:center;gap:8px;cursor:pointer;font-size:11.5px;color:#ddd6fe;white-space:normal'});
  const landCb=el('input',{type:'checkbox',checked:opt['onlyLandscapeCard_'+cid]!==false,style:'accent-color:#a855f7;width:15px;height:15px;margin:0'});
  landCb.onchange=()=>{opt['onlyLandscapeCard_'+cid]=landCb.checked;if(typeof save==='function')save('opt',opt);if(typeof toast==='function')toast(landCb.checked?'Đã bật bỏ qua ảnh dọc (chỉ hiện ảnh ngang).':'Đã cho phép hiện cả ảnh dọc.');};
  landLbl.append(landCb,el('span',{textContent:'Chỉ hiện ảnh ngang (bỏ qua ảnh dọc)'}));
  const hideBadgeLbl=el('label',{style:'display:flex;align-items:center;gap:8px;cursor:pointer;font-size:11.5px;color:#ddd6fe;white-space:normal'});
  const hideBadgeCb=el('input',{type:'checkbox',checked:!!opt['hideCardBadge_'+cid],style:'accent-color:#a855f7;width:15px;height:15px;margin:0'});
  hideBadgeCb.onchange=()=>{opt['hideCardBadge_'+cid]=hideBadgeCb.checked;if(typeof save==='function')save('opt',opt);const _lg=document.getElementById('log');const _st=_lg?_lg.scrollTop:0;if(typeof show==='function')show();if(_lg)_lg.scrollTop=_st;};
  hideBadgeLbl.append(hideBadgeCb,el('span',{textContent:'Ẩn khung chữ trên ảnh (chỉ xem ảnh sạch)'}));
  simgWrap.append(simgRow1,simgRow2,landLbl,hideBadgeLbl);

  dialog('⚡ Lệnh RP nhanh ('+CMD_DEFS.length+' lệnh)',
   el('div',{},
    el('p',{style:'margin:0 0 8px;font-size:12px;color:#9ca3af',textContent:'Chạm 1 lệnh để chạy (hoặc gõ thẳng vào ô chat). Lệnh tím ẩn khỏi bộ nhớ NPC; lệnh xanh nằm trong cốt truyện (có thể combo /event → /luckyroll).'}),
    contWrap,
    srWrap,
    acWrap,
    inspBtn,
    whBtn,
    simgWrap,
    grid));
 };
})();
