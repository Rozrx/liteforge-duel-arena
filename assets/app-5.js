/* lf-csp-refactor-21des: script inline #5 diekstrak, urutan persis. */

/* Duel perf adaptif: tab tersembunyi = pause animasi arena; bila frame
   duel rata-rata lambat di HP pemain, turun ke fx-low otomatis
   (detail hologram tetap tampil, spark/gerak ekstra mati). */
(function(){
"use strict";
document.addEventListener("visibilitychange",function(){
 document.body.classList.toggle("lf-hidden",document.hidden)});
var deltas=[],last=0,checking=false,running=false;
function duelOn(){var d=document.getElementById("scr-duel");
 return !document.hidden&&d&&d.classList.contains("on")&&
  !document.body.classList.contains("fx-low")}
function frame(t){
 /* ukur JUGA saat lf-fx-busy: lag attack/summon justru di situ */
 if(!duelOn()){running=false;last=0;deltas=[];return}
 if(checking){last=0;setTimeout(function(){requestAnimationFrame(frame)},1000);return}
 requestAnimationFrame(frame);
 if(last){var d=t-last;if(d>0&&d<120)deltas.push(d)}
 last=t;
 if(deltas.length>=60&&!checking){
  checking=true;
  var avg=deltas.reduce(function(a,b){return a+b},0)/deltas.length;
  var long=deltas.filter(function(d){return d>25}).length/deltas.length;
  deltas=[];
  if(avg>18||long>=.25){document.body.classList.add("fx-low");
   try{fxLow=true}catch(e){}}
  setTimeout(function(){checking=false},8000);
 }
}
setInterval(function(){if(!running&&duelOn()){running=true;
 requestAnimationFrame(frame)}},800);
})();
