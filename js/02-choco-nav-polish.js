/* Home nav button labels & API local-storage privacy notice */
(()=>{
 const $=id=>document.getElementById(id);
 const home=$('home');
 if(home){
  const nav=home.querySelector('nav');
  if(nav){
   if($('persona'))$('persona').textContent='♙ Persona';
   if($('newChar'))$('newChar').textContent='＋ Tạo mới';
   if($('importPrompt'))$('importPrompt').textContent='⤓ Nhập thẻ';
  }
 }
 const oldOpenApi=window.openApi;
 if(typeof oldOpenApi==='function'){
  window.openApi=function(n){
   oldOpenApi(n);
   const dlg=$('dlg');
   if(dlg&&dlg.open){
    const note=document.createElement('p');
    note.textContent='Bảo mật: API key chỉ được lưu trong bộ nhớ trình duyệt này. Không chia sẻ file sao lưu nếu chưa xóa key.';
    note.style.cssText='padding:10px;border-radius:12px;background:#8e6ac522;border:1px solid #cbb3ef44;font-size:12px;line-height:1.5;color:inherit';
    dlg.insertBefore(note,dlg.children[1]||null);
   }
  };
 }
})();
