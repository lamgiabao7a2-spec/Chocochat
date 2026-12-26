(()=>{
 const $=id=>document.getElementById(id);
 const load=(k,d)=>{try{if(window._chocoKvCache&&Object.prototype.hasOwnProperty.call(window._chocoKvCache,k))return window._chocoKvCache[k]??d;return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 const save=(k,v)=>{if(typeof window.chocoDataIdbSet==='function'&&typeof window.chocoDataIdbIsBig==='function'&&window.chocoDataIdbIsBig(k)){window.chocoDataIdbSet(k,v);return}try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const ME_PRESETS=[
 {name:'Xanh biển',c1:'#254f73',c2:'#1d4f7f',b:'#3d6e96',t:'#f5faff'},
 {name:'Tím mộng mơ',c1:'#6b48a8',c2:'#493078',b:'#9a78d8',t:'#f7f2ff'},
 {name:'Hồng đào',c1:'#9e4268',c2:'#6e2c49',b:'#d87ba2',t:'#fff5f9'},
 {name:'Ngọc lục bảo',c1:'#1d6356',c2:'#14453c',b:'#449e8d',t:'#f2fffb'},
 {name:'Đêm tối',c1:'#212430',c2:'#14161f',b:'#44495e',t:'#eef1fa'},
 {name:'Hổ phách',c1:'#8a5226',c2:'#5e3415',b:'#c9864d',t:'#fff8f0'}
 ];
 const DEF_LOOK={theme:'slate',stickers:true,stickerPack:'auto',fxMode:'auto',sceneStyle:'auto',sceneArtMode:'img',textAnim:'stream',textSpeed:2,bubble:'glass',font:15,opacity:90,round:17,effect:'soft',accent:'#7dd3fc',meColor1:'#254f73',meColor2:'#1d4f7f',meGrad:true,meBorder:'#3d6e96',meText:'#f5faff',meBgImg:'',narrColor:'#AEB8C8',nameColor:'#F2D08A',spokenColor:'#F4EFFF',actionColor:'#CDBFE6'};
 let chatLook={...DEF_LOOK,...load('chatLook',{})};
 function hexRgba(hex,a){
  const m=String(hex||'').replace('#','');
  const full=m.length===3?m.split('').map(x=>x+x).join(''):m;
  if(full.length!==6)return hex;
  const n=parseInt(full,16);
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
 }
 function computeMeBg(){
  const a=Math.max(0.15,Math.min(1,(chatLook.opacity??90)/100));
  if(chatLook.meBgImg){
   const safe=String(chatLook.meBgImg).replace(/"/g,'%22');
   return 'linear-gradient(rgba(10,10,18,0.35),rgba(10,10,18,0.35)),url("'+safe+'") center/cover no-repeat';
  }
  const c1=hexRgba(chatLook.meColor1||'#254f73',a),c2=hexRgba(chatLook.meColor2||'#1d4f7f',a);
  return chatLook.meGrad!==false?'linear-gradient(135deg,'+c1+','+c2+')':c1;
 }
 function apply(){
  const root=$('app');if(!root)return;
  root.style.setProperty('--chat-font',chatLook.font+'px');
  root.style.setProperty('--chat-opacity',(chatLook.opacity/100));
  root.style.setProperty('--chat-round',chatLook.round+'px');
  root.style.setProperty('--chat-accent',chatLook.accent);
  root.style.setProperty('--me-bg',computeMeBg());
  root.style.setProperty('--me-border',chatLook.meBorder||'#3d6e96');
  root.style.setProperty('--me-text',chatLook.meText||'#f5faff');
  root.style.setProperty('--rp-narr',chatLook.narrColor||'#AEB8C8');
  root.style.setProperty('--rp-name',chatLook.nameColor||'#F2D08A');
  root.style.setProperty('--rp-spoken',chatLook.spokenColor||'#F4EFFF');
  root.style.setProperty('--rp-action',chatLook.narrColor||'#AEB8C8');
  const th=(window.CHAT_THEMES&&window.CHAT_THEMES[chatLook.theme])||(window.CHAT_THEMES&&window.CHAT_THEMES.slate);
  root.dataset.theme=chatLook.theme||'slate';
  root.dataset.bubble=chatLook.bubble;
  root.dataset.effect=chatLook.effect;
  root.dataset.stickers=chatLook.stickers!==false?'on':'off';
  if(th){
   const op=Math.max(0.25,Math.min(1,(chatLook.opacity??90)/100));
   root.style.setProperty('--ai-bg',hexRgba(th.bgHex,op));
   root.style.setProperty('--ai-border',th.border);
   root.style.setProperty('--ai-text',th.text);
   root.style.setProperty('--ai-spoken',th.spoken);
   root.style.setProperty('--ai-pill-bg',th.pillBg);
   root.style.setProperty('--ai-accent',th.accent);
   root.style.setProperty('--ai-send',th.sendBg);
  }
  if(typeof window.syncBubbleStickers==='function')window.syncBubbleStickers(chatLook);
  if(typeof window.syncSceneFx==='function')window.syncSceneFx(chatLook.fxMode||'auto');
 }
 function addSettings(){
  if(!$('app')||$('chatLookBtn'))return;
  const header=$('chars');
  if(header){
   const b=document.createElement('button');b.id='chatLookBtn';b.type='button';b.title='Tùy chỉnh giao diện chat';b.textContent='Aa';
   b.onclick=openSettings;header.append(b);
  }
 }
 function openSettings(){
  const dlg=$('dlg');if(!dlg)return;
  const title=document.createElement('h3');title.textContent='Giao diện trò chuyện';
  const note=document.createElement('p');note.textContent='Các thay đổi chỉ ảnh hưởng giao diện trên thiết bị này.';
  const field=(label,node)=>{const wrap=document.createElement('label');wrap.textContent=label;wrap.append(node);return wrap};
  const select=(values,current)=>{const s=document.createElement('select');values.forEach(([v,l])=>{const o=new Option(l,v);s.add(o)});s.value=current;return s};
  const range=(min,max,step,value)=>{const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=value;return i};
  const colorIn=val=>{const i=document.createElement('input');i.type='color';i.value=val;return i};
  const bubble=select([['glass','Kính mờ'],['solid','Đậm, rõ nét'],['minimal','Tối giản']],chatLook.bubble);
  const font=range(13,20,1,chatLook.font),opacity=range(45,100,5,chatLook.opacity),round=range(8,26,1,chatLook.round);
  const effect=select([['soft','Mượt nhẹ'],['glow','Ánh sáng dịu'],['none','Không hiệu ứng']],chatLook.effect);
  const accent=colorIn(chatLook.accent);
  const themeSec=document.createElement('h4');themeSec.textContent='Chủ đề giao diện & Sticker';themeSec.style.cssText='margin:10px 0 6px;color:var(--ai-accent,#7dd3fc);font-size:14px';
  const themeWrap=document.createElement('div');themeWrap.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:4px 0 10px';
  let selTheme=chatLook.theme||'slate';
  const themeButtons=[];
  const themeDefs=window.CHAT_THEMES?Object.entries(window.CHAT_THEMES):[];
  const syncThemeBtns=()=>themeButtons.forEach(([k,b])=>{
   b.style.outline=k===selTheme?'2px solid #fff':'none';
   b.style.transform=k===selTheme?'scale(1.03)':'none';
  });
  themeDefs.forEach(([k,th])=>{
   const b=document.createElement('button');b.type='button';
   b.textContent=th.icon+' '+th.label;
   b.style.cssText='background:'+th.chipBg+';border:1px solid '+th.border+';color:'+th.text+';font-size:12px;padding:7px 6px;border-radius:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer';
   b.onclick=()=>{selTheme=k;accent.value=th.accent;syncThemeBtns();update()};
   themeButtons.push([k,b]);themeWrap.append(b);
  });
  syncThemeBtns();
  const stickerChk=document.createElement('input');stickerChk.type='checkbox';stickerChk.checked=chatLook.stickers!==false;stickerChk.style.width='auto';
  const stickerChkWrap=document.createElement('label');stickerChkWrap.style.cssText='display:flex;align-items:center;gap:8px;margin:4px 0';stickerChkWrap.append(stickerChk,' Hiện sticker & hình vẽ trang trí');
  const stickerPack=select([['auto','Tự động theo chủ đề'],['sakura','Hoa anh đào'],['autumn','Lá thu'],['stars','Sao & Trăng'],['cats','Mèo dễ thương'],['coffee','Cà phê & Sách'],['none','Không dùng sticker']],chatLook.stickerPack||'auto');
  const fxSel=select([['auto','Tự động theo cảnh (<scene>)'],['sakura','Hoa anh đào rơi'],['rain','Mưa rơi nhẹ'],['snow','Tuyết rơi chậm'],['autumn','Lá thu bay'],['firefly','Đom đóm đêm'],['sparkle','Bụi sáng lấp lánh'],['hearts','Tim bay nhẹ'],['bubbles','Bong bóng sáng'],['embers','Tàn lửa ấm'],['mist','Sương mờ trôi'],['off','Tắt hiệu ứng nền']],chatLook.fxMode||'auto');
  const scStyleSel=select([['auto','Tự động theo nội dung cảnh'],['day','Cố định: Ban ngày (Nắng)'],['rain','Cố định: Mưa rơi'],['snow','Cố định: Tuyết lạnh'],['sakura','Cố định: Hoa anh đào'],['autumn','Cố định: Lá thu'],['night','Cố định: Đêm trăng'],['tense','Cố định: Kịch tính'],['sunset','Cố định: Hoàng hôn'],['ocean','Cố định: Biển xanh'],['library','Cố định: Thư viện cổ'],['romantic','Cố định: Ngọt ngào / Lãng mạn']],chatLook.sceneStyle||'auto');
  const scArtSel=select([['img','Ảnh màu nước'],['svg','Nét vẽ SVG nhẹ']],chatLook.sceneArtMode||'img');
  const animSel=select([['stream','Stream thẳng (mặc định)'],['typewriter','Máy đánh chữ (từng ký tự)'],['fade','Mờ dần theo đoạn'],['slide','Trượt nhẹ lên'],['word','Nhảy từng từ']],chatLook.textAnim||'stream');
  const speedSel=select([['1','Chậm'],['2','Vừa'],['3','Nhanh']],String(chatLook.textSpeed||2));
  const meSec=document.createElement('h4');meSec.textContent='Nền khung chat của bạn (Người dùng)';meSec.style.cssText='margin:16px 0 6px;color:#e7c5ff;font-size:14px';
  const presetWrap=document.createElement('div');presetWrap.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px';
  const meC1=colorIn(chatLook.meColor1),meC2=colorIn(chatLook.meColor2),meB=colorIn(chatLook.meBorder),meT=colorIn(chatLook.meText);
  const meGrad=document.createElement('input');meGrad.type='checkbox';meGrad.checked=chatLook.meGrad!==false;meGrad.style.width='auto';
  const meFile=document.createElement('input');meFile.type='file';meFile.accept='image/*';
  const clrImgBtn=document.createElement('button');clrImgBtn.type='button';clrImgBtn.textContent='Xóa ảnh nền khung chat';clrImgBtn.style.display=chatLook.meBgImg?'inline-block':'none';
  ME_PRESETS.forEach(pr=>{
   const b=document.createElement('button');b.type='button';b.textContent=pr.name;
   b.style.cssText='background:linear-gradient(135deg,'+pr.c1+','+pr.c2+');border:1px solid '+pr.b+';color:'+pr.t+';font-size:12px;padding:6px 10px';
   b.onclick=()=>{meC1.value=pr.c1;meC2.value=pr.c2;meB.value=pr.b;meT.value=pr.t;meGrad.checked=true;chatLook.meBgImg='';clrImgBtn.style.display='none';update()};
   presetWrap.append(b);
  });
  const preview=document.createElement('div');preview.textContent='(Nhân vật khẽ nghiêng đầu.)  Ta đã chờ ngươi.';preview.style.cssText='padding:13px;margin:10px 0 8px;border-radius:16px;background:#ffffff18;border:1px solid #ffffff25;font-size:14px';
  const mePreview=document.createElement('div');mePreview.textContent='Tin nhắn của bạn sẽ hiển thị như thế này.';mePreview.style.cssText='padding:11px 14px;margin:0 0 12px 18%;border-radius:16px;border:1px solid #3d6e96;font-size:14px';
  const update=()=>{
   chatLook={...chatLook,theme:selTheme,stickers:stickerChk.checked,stickerPack:stickerPack.value,fxMode:fxSel.value,sceneStyle:scStyleSel.value,sceneArtMode:scArtSel.value,textAnim:animSel.value,textSpeed:+speedSel.value,bubble:bubble.value,font:+font.value,opacity:+opacity.value,round:+round.value,effect:effect.value,accent:accent.value,meColor1:meC1.value,meColor2:meC2.value,meGrad:meGrad.checked,meBorder:meB.value,meText:meT.value};
   apply();
   preview.style.fontSize=chatLook.font+'px';preview.style.borderRadius=chatLook.round+'px';
   const pth=(window.CHAT_THEMES&&window.CHAT_THEMES[selTheme])||(window.CHAT_THEMES&&window.CHAT_THEMES.slate);
   preview.style.background=chatLook.bubble==='solid'?(pth?pth.bgHex:'#223044'):chatLook.bubble==='minimal'?'transparent':(pth?hexRgba(pth.bgHex,0.78):'#ffffff18');
   preview.style.borderColor=pth?pth.border:'#ffffff25';
   preview.style.color=pth?pth.text:'#eef3f9';
   preview.style.boxShadow=chatLook.effect==='glow'?'0 0 22px '+chatLook.accent+'55':chatLook.effect==='soft'?'0 6px 22px #0004':'none';
   mePreview.style.fontSize=chatLook.font+'px';mePreview.style.borderRadius=chatLook.round+'px';
   mePreview.style.background=computeMeBg();mePreview.style.borderColor=chatLook.meBorder;mePreview.style.color=chatLook.meText;
  };
  meFile.onchange=()=>{
   const f=meFile.files&&meFile.files[0];if(!f)return;
   const img=new Image(),u=URL.createObjectURL(f);
   img.onload=()=>{
    const r=Math.min(1,640/Math.max(img.width,img.height));
    const c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);
    chatLook.meBgImg=c.toDataURL('image/jpeg',0.78);clrImgBtn.style.display='inline-block';update();
   };
   img.onerror=()=>{URL.revokeObjectURL(u)};img.src=u;
  };
  clrImgBtn.onclick=()=>{chatLook.meBgImg='';clrImgBtn.style.display='none';update()};
  [bubble,font,opacity,round,effect,accent,meC1,meC2,meGrad,meB,meT,stickerChk,stickerPack,fxSel,scStyleSel,scArtSel,animSel,speedSel].forEach(x=>{x.addEventListener('input',update);x.addEventListener('change',update)});
  const gradWrap=document.createElement('label');gradWrap.style.cssText='display:flex;align-items:center;gap:8px';gradWrap.append(meGrad,' Dùng màu chuyển sắc (Gradient)');
  const saveBtn=document.createElement('button');saveBtn.textContent='Lưu giao diện';saveBtn.className='send';saveBtn.onclick=()=>{update();save('chatLook',chatLook);dlg.close();if(typeof show==='function'&&typeof cur!=='undefined'&&cur&&!document.getElementById('app').hidden)show()};
  const reset=document.createElement('button');reset.textContent='Mặc định';reset.onclick=()=>{chatLook={...DEF_LOOK};save('chatLook',chatLook);dlg.close();openSettings();apply()};
  const rpColSec=document.createElement('h4');rpColSec.textContent='Màu chữ truyện (Tùy chỉnh tự do)';rpColSec.style.cssText='margin:14px 0 6px;color:var(--ai-accent,#7dd3fc);font-size:14px';
  const mkRpColor=(label,key,defVal)=>{
   const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;font-size:13px';
   const lbl=document.createElement('span');lbl.textContent=label;
   const right=document.createElement('div');right.style.cssText='display:flex;align-items:center;gap:8px';
   const hexEl=document.createElement('span');hexEl.style.cssText='font-size:11.5px;opacity:.8;font-family:monospace;min-width:62px;text-align:right';
   const inp=document.createElement('input');inp.type='color';inp.value=chatLook[key]||defVal;
   inp.style.cssText='width:42px;height:30px;border:1px solid rgba(255,255,255,.25);border-radius:8px;background:none;cursor:pointer;padding:1px';
   hexEl.textContent=inp.value.toUpperCase();
   inp.oninput=()=>{
    chatLook[key]=inp.value;
    hexEl.textContent=inp.value.toUpperCase();
    apply();
   };
   right.append(hexEl,inp);
   row.append(lbl,right);
   return {row,inp,hexEl,key,defVal};
  };
  const rcNarr=mkRpColor('Dẫn chuyện & hành động','narrColor','#AEB8C8');
  const rcName=mkRpColor('Màu tên nhân vật','nameColor','#F2D08A');
  const rcSpoken=mkRpColor('Màu thoại nhân vật','spokenColor','#F4EFFF');
  const rcWrap=document.createElement('div');rcWrap.style.cssText='background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:8px 10px;margin-bottom:8px;display:grid;gap:2px';
  const rcReset=document.createElement('button');rcReset.type='button';rcReset.textContent='↺ Khôi phục màu gốc';
  rcReset.style.cssText='margin-top:6px;font-size:12px;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;cursor:pointer';
  rcReset.onclick=()=>{
   [rcNarr,rcName,rcSpoken].forEach(c=>{c.inp.value=c.defVal;c.hexEl.textContent=c.defVal.toUpperCase();chatLook[c.key]=c.defVal;});
   chatLook.actionColor=chatLook.narrColor;
   apply();
  };
  const rpPresets=[
   {label:'Gốc dịu',narr:'#AEB8C8',name:'#F2D08A',spoken:'#F4EFFF'},
   {label:'Đêm xanh',narr:'#94A3B8',name:'#7DD3FC',spoken:'#E8F1F8'},
   {label:'Nến ấm',narr:'#BFAEA0',name:'#F6C177',spoken:'#FBF1E3'},
   {label:'Rừng êm',narr:'#9AB0A6',name:'#A7F3D0',spoken:'#ECFDF5'},
   {label:'Anh đào',narr:'#BBA8B8',name:'#F9A8D4',spoken:'#FDF2F8'},
   {label:'Giấy cũ',narr:'#B8B2A6',name:'#E5C07B',spoken:'#EFEAE0'},
   {label:'Oải hương',narr:'#B0A7C8',name:'#D8B4FE',spoken:'#F5F0FF'},
   {label:'Biển sương',narr:'#93B0BC',name:'#67E8F9',spoken:'#ECFEFF'},
   {label:'Trà sữa',narr:'#BFA99B',name:'#F5B971',spoken:'#FAF0E6'},
   {label:'Mực trầm',narr:'#9CA3AF',name:'#CBD5E1',spoken:'#F1F5F9'},
   {label:'Đào nhạt',narr:'#C2A6A0',name:'#FDBA74',spoken:'#FFF5EB'},
   {label:'Ngọc bích',narr:'#95B3AF',name:'#5EEAD4',spoken:'#F0FDFA'}
  ];
  const rcPreGrid=document.createElement('div');
  rcPreGrid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:2px 0 8px';
  rpPresets.forEach(p=>{
   const b=document.createElement('button');b.type='button';
   b.style.cssText='display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(15,18,28,.55);color:#e5e7eb;font-size:11px;cursor:pointer';
   const dots=document.createElement('span');dots.style.cssText='display:flex;gap:3px';
   [p.narr,p.name,p.spoken].forEach(c=>{
    const d=document.createElement('span');
    d.style.cssText='width:9px;height:9px;border-radius:50%;background:'+c+';border:1px solid rgba(255,255,255,.22)';
    dots.append(d);
   });
   const lbl=document.createElement('span');lbl.textContent=p.label;
   b.append(dots,lbl);
   b.onclick=()=>{
    const map=[[rcNarr,p.narr],[rcName,p.name],[rcSpoken,p.spoken]];
    map.forEach(([c,v])=>{c.inp.value=v;c.hexEl.textContent=v.toUpperCase();chatLook[c.key]=v;});
    chatLook.actionColor=p.narr;
    apply();
   };
   rcPreGrid.append(b);
  });
  rcWrap.append(rcPreGrid,rcNarr.row,rcName.row,rcSpoken.row,rcReset);
  dlg.replaceChildren(title,note,themeSec,themeWrap,stickerChkWrap,field('Gói sticker trên bong bóng AI',stickerPack),field('Chủ đề thẻ <scene>',scStyleSel),field('Kiểu hình góc thẻ <scene>',scArtSel),field('Kiểu nhảy chữ thoại AI',animSel),field('Tốc độ nhảy chữ',speedSel),field('Hiệu ứng nền (hạt rơi)',fxSel),field('Kiểu bong bóng AI',bubble),field('Cỡ chữ',font),field('Độ trong suốt',opacity),field('Độ bo góc',round),field('Hiệu ứng khung',effect),field('Màu nhấn AI',accent),rpColSec,rcWrap,meSec,presetWrap,field('Màu nền 1 (của bạn)',meC1),field('Màu nền 2 (Gradient)',meC2),gradWrap,field('Màu viền khung của bạn',meB),field('Màu chữ của bạn',meT),field('Hoặc dùng ảnh làm nền khung của bạn',meFile),clrImgBtn,preview,mePreview,saveBtn,reset);
  if(!dlg.open)dlg.showModal();update();
 }
 const oldShow=window.show;
 if(typeof oldShow==='function')window.show=function(){oldShow();apply();addSettings()};
 document.addEventListener('DOMContentLoaded',()=>{apply();addSettings()});
 apply();addSettings();
})();
