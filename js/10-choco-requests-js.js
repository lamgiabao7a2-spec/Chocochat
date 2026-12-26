(function(){
 const DEFAULT_FIELDS=['Thời gian','Thời tiết','Địa điểm','Bầu không khí'];
 const EXTRA_PRESETS=['Nhân vật có mặt','Trang phục','Âm thanh','Tâm trạng chung','Khoảng cách','Ánh sáng','Mục tiêu','Hành động hiện tại'];

 function getSceneCfg(cid){
  const saved=(typeof opt!=='undefined'&&opt['sceneCfg_'+cid])||null;
  if(saved&&Array.isArray(saved.fields)&&saved.fields.length){
   return {fields:[...saved.fields],always:!!saved.always};
  }
  return {fields:[...DEFAULT_FIELDS],always:false};
 }
 function saveSceneCfg(cid,cfg){
  opt['sceneCfg_'+cid]={fields:cfg.fields,always:!!cfg.always};
  save('opt',opt);
 }

 window.scenePromptRule=function(cid){
  const cfg=getSceneCfg(cid);
  const fields=cfg.fields.length?cfg.fields:DEFAULT_FIELDS;
  const tpl=fields.map(f=>f+': ...').join('\n');
  if(cfg.always){
   return 'LUÔN thêm ở ĐẦU mỗi câu trả lời một khối <scene> với ĐÚNG đầy đủ các dòng sau (giữ nguyên tên từng mục, mỗi mục 1 dòng ngắn gọn):\n<scene>\n'+tpl+'\n</scene>';
  }
  return 'Khi thời gian, địa điểm, thời tiết, bầu không khí hoặc các mục cảnh thay đổi, thêm ở ĐẦU câu trả lời một khối <scene> với ĐÚNG đầy đủ các dòng sau (mỗi mục 1 dòng ngắn gọn):\n<scene>\n'+tpl+'\n</scene>. Không dùng khối này khi không có thay đổi.';
 };

 function getDirList(cid){
  const arr=opt['dirList_'+cid];
  return Array.isArray(arr)?arr:[];
 }
 function saveDirList(cid,arr){
  opt['dirList_'+cid]=arr;
  save('opt',opt);
 }
 window.getActiveDirectivesBlock=function(cid){
  const active=getDirList(cid).filter(x=>x&&x.on!==false&&String(x.text||'').trim());
  if(!active.length)return '';
  return 'YÊU CẦU HỆ THỐNG LÂU DÀI TỪ NGƯỜI CHƠI (BẮT BUỘC tuân theo ở mọi lượt; KHÔNG nhắc lại thành lời trong truyện):\n'+
   active.map((x,i)=>(i+1)+'. '+String(x.text).trim()).join('\n');
 };

 window.syncReqBadge=function(){
  const b=document.getElementById('reqBtn');
  if(!b||typeof cur==='undefined'||!cur)return;
  const q=String(opt['oneTurn_'+cur.id]||'').trim();
  b.classList.toggle('has-note',!!q);
 };

 window.getSceneTailReminder=function(cid,oneTurnText,dirBlockText,ruleTailText){
  const _phTail=typeof window.getPhoneContextForStory==='function'?window.getPhoneContextForStory(cid):'';
  const cfg=getSceneCfg(cid);
  const fields=cfg.fields.length?cfg.fields:DEFAULT_FIELDS;
  const isCustom=cfg.always||fields.length!==DEFAULT_FIELDS.length||fields.some((f,i)=>f!==DEFAULT_FIELDS[i]);
  const parts=[];
  if(isCustom){
   const tpl=fields.map(f=>f+': ...').join('\n');
   parts.push('Bắt đầu câu trả lời bằng khối <scene> có ĐỦ '+fields.length+' dòng sau (BẮT BUỘC điền hết từng mục, KHÔNG chép lại kiểu 4 dòng cũ của các lượt trước):\n<scene>\n'+tpl+'\n</scene>');
  }
  const _lenVal=String((typeof opt!=='undefined'&&opt.len)||'adaptive');
  if(_lenVal&&_lenVal!=='adaptive'){
   const _lMap={
    '100–150':'ĐỘ DÀI BẮT BUỘC: Viết NGẮN GỌN khoảng 100–150 từ (chỉ 1–2 đoạn cô đọng + thoại ngắn, không kéo dài).',
    '200–300':'ĐỘ DÀI BẮT BUỘC: Viết VỪA PHẢI khoảng 200–300 từ (2–3 đoạn vừa đủ, cân bằng thoại và hành động).',
    '300–500':'ĐỘ DÀI BẮT BUỘC: Viết CHI TIẾT khoảng 300–500 từ (miêu tả giàu cảm xúc, biểu cảm và đối thoại).',
    '600–800':'ĐỘ DÀI BẮT BUỘC: Viết DÀI KIỂU TIỂU THUYẾT khoảng 600–800 từ (đào sâu nội tâm, bối cảnh và nhiều nhịp đối thoại).'
   };
   const _lMsg=_lMap[_lenVal]||('ĐỘ DÀI BẮT BUỘC: khoảng '+_lenVal+' từ.');
   parts.push(_lMsg);
  }
  if(ruleTailText)parts.push(ruleTailText);
  if(dirBlockText)parts.push(dirBlockText);
  if(_phTail)parts.push(_phTail);
  if(oneTurnText)parts.push(oneTurnText);
  if(!parts.length)return '';
  return '[HỆ THỐNG — ÁP DỤNG NGAY LƯỢT NÀY, KHÔNG NHẮC LẠI TRONG TRUYỆN]\n'+parts.join('\n\n');
 };

 window.consumeOneTurnNote=function(cid){
  const q=String(opt['oneTurn_'+cid]||'').trim();
  if(!q)return '';
  delete opt['oneTurn_'+cid];
  save('opt',opt);
  setTimeout(()=>{window.syncReqBadge();if(typeof toast==='function')toast('Đã gửi kèm ghi chú lượt này!')},10);
  return 'YÊU CẦU TẠM CHỈ ÁP DỤNG CHO LƯỢT NÀY (ưu tiên thực hiện ngay trong lượt này, không đưa vào lời thoại nhân vật nếu là chỉ đạo): '+q;
 };

 window.openRequests=function(){
  if(typeof cur==='undefined'||!cur)return;
  const dlg=document.getElementById('dlg');if(!dlg)return;
  const cid=cur.id;
  const cfg=getSceneCfg(cid);
  const dirs=getDirList(cid).map(x=>({...x}));

  const title=el('h3',{textContent:'🎬 Yêu cầu hệ thống & Tùy chỉnh cảnh'});
  const sub=el('p',{className:'rq-hint',textContent:'Riêng cho '+cur.name+'. Nội dung ở đây KHÔNG lẫn vào lịch sử trò chuyện nên AI không nhầm là lời thoại nhân vật.'});

  // --- Section 1: <scene> fields ---
  const scSec=el('div',{className:'rq-sec'});
  scSec.append(el('h4',{textContent:'1. Mục hiển thị trong thẻ <scene>'}));
  scSec.append(el('p',{className:'rq-hint',textContent:'Chạm để bật/tắt mục. Mọi mục đang bật sẽ ghi thẳng vào mẫu <scene> ở cuối prompt gửi Gemini.'}));

  const chipsWrap=el('div',{className:'rq-chips'});
  const preview=el('div',{className:'rq-preview'});
  const alwaysChk=document.createElement('input');alwaysChk.type='checkbox';alwaysChk.checked=cfg.always;alwaysChk.style.width='auto';
  const alwaysWrap=el('label',{style:'display:flex;align-items:center;gap:8px;font-size:13px;margin:6px 0 2px;cursor:pointer'},alwaysChk,' Luôn xuất thẻ <scene> ở MỖI lượt (khuyên bật khi thêm mục mới)');

  function renderSceneEditor(){
   chipsWrap.replaceChildren();
   const allChoices=[...new Set([...DEFAULT_FIELDS,...EXTRA_PRESETS,...cfg.fields])];
   allChoices.forEach(name=>{
    const isOn=cfg.fields.includes(name);
    const isCustom=!DEFAULT_FIELDS.includes(name)&&!EXTRA_PRESETS.includes(name);
    const chip=document.createElement('button');chip.type='button';
    chip.className='rq-chip'+(isOn?' on':'');
    chip.textContent=(isOn?'✓ ':'＋ ')+name;
    chip.onclick=()=>{
     if(isOn){
      if(cfg.fields.length<=1){if(typeof toast==='function')toast('Cần giữ ít nhất 1 mục trong <scene>');return}
      cfg.fields=cfg.fields.filter(x=>x!==name);
     }else{
      cfg.fields.push(name);
     }
     saveSceneCfg(cid,cfg);renderSceneEditor();
    };
    if(isCustom){
     const del=document.createElement('span');del.className='rq-x';del.textContent='×';del.title='Xóa mục tự tạo';
     del.onclick=(e)=>{
      e.stopPropagation();
      cfg.fields=cfg.fields.filter(x=>x!==name);
      saveSceneCfg(cid,cfg);renderSceneEditor();
     };
     chip.append(del);
    }
    chipsWrap.append(chip);
   });
   preview.textContent='<scene>\n'+cfg.fields.map(f=>f+': ...').join('\n')+'\n</scene>';
  }
  alwaysChk.onchange=()=>{cfg.always=alwaysChk.checked;saveSceneCfg(cid,cfg)};

  const addScRow=el('div',{className:'rq-row'});
  const addScIn=el('input',{placeholder:'Tự thêm mục (vd: Sát khí, Tin đồn, Nhiệt độ...)'});
  const addScBtn=btn('＋ Thêm',()=>{
   const v=addScIn.value.trim().replace(/[:\n]/g,'');
   if(!v)return;
   if(!cfg.fields.includes(v))cfg.fields.push(v);
   saveSceneCfg(cid,cfg);addScIn.value='';renderSceneEditor();
  });
  addScRow.append(addScIn,addScBtn);
  renderSceneEditor();
  scSec.append(chipsWrap,addScRow,alwaysWrap,preview);

  // --- Section 2: Persistent Directives ---
  const dirSec=el('div',{className:'rq-sec'});
  dirSec.append(el('h4',{textContent:'2. Yêu cầu lâu dài (Bật / Tắt từng dòng)'}));
  dirSec.append(el('p',{className:'rq-hint',textContent:'AI bắt buộc tuân theo các dòng đang tick ở mọi lượt (vd: “Ưu tiên đối thoại ngắn”, “Không nhảy cóc thời gian”).'}));
  const dirListEl=el('div');
  function renderDirs(){
   dirListEl.replaceChildren();
   if(!dirs.length){dirListEl.append(el('p',{className:'rq-hint',textContent:'Chưa có yêu cầu lâu dài nào.'}));return}
   dirs.forEach((item,idx)=>{
    const row=el('div',{className:'rq-item'});
    const chk=document.createElement('input');chk.type='checkbox';chk.checked=item.on!==false;
    chk.onchange=()=>{item.on=chk.checked;saveDirList(cid,dirs)};
    const lbl=el('label',{},chk,document.createTextNode(item.text));
    const edBtn=btn('✎',()=>{
     const ta=el('textarea',{rows:2,value:item.text,style:'width:100%;margin-top:4px'});
     const sv=btn('Lưu',()=>{
      const nv=ta.value.trim();if(!nv)return;
      item.text=nv;saveDirList(cid,dirs);renderDirs();
     },'send');
     row.replaceChildren(ta,sv);
    });
    const rmBtn=btn('🗑',()=>{dirs.splice(idx,1);saveDirList(cid,dirs);renderDirs()});
    row.append(lbl,edBtn,rmBtn);
    dirListEl.append(row);
   });
  }
  const addDirRow=el('div',{className:'rq-row'});
  const addDirIn=el('input',{placeholder:'Nhập yêu cầu lâu dài cho AI...'});
  const addDirBtn=btn('＋ Lưu',()=>{
   const v=addDirIn.value.trim();if(!v)return;
   dirs.push({id:Date.now().toString(36),text:v,on:true});
   saveDirList(cid,dirs);addDirIn.value='';renderDirs();
  },'send');
  addDirRow.append(addDirIn,addDirBtn);
  renderDirs();
  dirSec.append(addDirRow,dirListEl);

  // --- Section 3: One-turn note ---
  const otSec=el('div',{className:'rq-sec'});
  otSec.append(el('h4',{textContent:'3. Ghi chú tạm cho LƯỢT KẾ TIẾP'}));
  otSec.append(el('p',{className:'rq-hint',textContent:'Chỉ áp dụng 1 lần ở lượt tiếp theo rồi tự xóa (vd: “Lượt tới cho Cố Vân Khê bước vào và bắt gặp cảnh này”).'}));
  const otIn=el('textarea',{rows:2,placeholder:'Nhập chỉ đạo tình tiết cho lượt tiếp theo...',value:opt['oneTurn_'+cid]||''});
  const otBtns=el('div',{className:'rq-row',style:'flex-wrap:wrap'});
  otBtns.append(
   btn('Lưu cho lượt sau',()=>{
    const v=otIn.value.trim();
    if(v)opt['oneTurn_'+cid]=v;else delete opt['oneTurn_'+cid];
    save('opt',opt);window.syncReqBadge();
    if(typeof toast==='function')toast(v?'Đã đặt ghi chú tạm (có chấm vàng ở nút 🎬 Yêu cầu)':'Đã xóa ghi chú tạm');
    dlg.close();
   },'send'),
   btn('Áp dụng & Viết tiếp ngay',()=>{
    const v=otIn.value.trim();
    if(v){opt['oneTurn_'+cid]=v;save('opt',opt);window.syncReqBadge()}
    dlg.close();
    const cb=document.getElementById('contBtn');
    if(cb)cb.click();
   }),
   btn('Xóa',()=>{otIn.value='';delete opt['oneTurn_'+cid];save('opt',opt);window.syncReqBadge()})
  );
  otSec.append(otIn,otBtns);

  const foot=el('div',{className:'rq-row',style:'justify-content:flex-end;margin-top:8px'});
  foot.append(btn('Xong',()=>dlg.close()));
  const lenSec=el('div',{className:'rq-sec'});
  lenSec.append(el('h4',{textContent:'Độ dài lượt trả lời (Ngắn / Vừa / Dài)'}));
  const lenSel=document.createElement('select');
  [['adaptive','Tự điều chỉnh theo tình huống'],['100–150','Ngắn (100–150 từ)'],['200–300','Vừa (200–300 từ)'],['300–500','Chi tiết (300–500 từ)'],['600–800','Dài kiểu tiểu thuyết (600–800 từ)']].forEach(([v,lb])=>lenSel.add(new Option(lb,v,false,v===(opt.len||'adaptive'))));
  lenSel.onchange=()=>{opt.len=lenSel.value;save('opt',opt);if(typeof toast==='function')toast('Độ dài: '+lenSel.options[lenSel.selectedIndex].text)};
  lenSec.append(lenSel);
  dlg.replaceChildren(title,sub,lenSec,scSec,dirSec,otSec,foot);
  if(!dlg.open)dlg.showModal();
 };

 const wireReqBtn=()=>{
  const b=document.getElementById('reqBtn');
  if(b&&!b.dataset.wired){b.dataset.wired='1';b.onclick=()=>window.openRequests()}
  window.syncReqBadge();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wireReqBtn);
 else wireReqBtn();
 setTimeout(wireReqBtn,200);
 const origShow=window.show;
 if(typeof origShow==='function'){
  window.show=function(){origShow();wireReqBtn()};
 }
})();
