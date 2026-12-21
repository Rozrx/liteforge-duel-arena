/* lf-csp-refactor-21des: script inline #7 diekstrak, urutan persis. */

/* lf-hp-perf: respon visual seketika saat pointerdown di tombol/
   kartu/zona/cell — kelas .lf-pressed dilepas saat pointerup/
   cancel/click atau 400ms. Delegasi satu listener passive, nol
   kerja saat tidak disentuh. Tidak mengubah aksi klik apa pun. */
(function(){
"use strict";
var cur=null,timer=0;
function clear(){if(cur){cur.classList.remove("lf-pressed");cur=null}
 if(timer){clearTimeout(timer);timer=0}}
document.addEventListener("pointerdown",function(e){
 var t=e.target&&e.target.closest?e.target.closest(
  "button,[data-lf-onclick],.handcard,.zone,.cell,.tile,.hpanel,.pack"):null;
 if(!t||t.disabled)return;
 clear();cur=t;t.classList.add("lf-pressed");
 timer=setTimeout(clear,400);
},{passive:true,capture:true});
["pointerup","pointercancel","click","scroll"].forEach(function(ev){
 document.addEventListener(ev,clear,{passive:true,capture:true})});
})();
