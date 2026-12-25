/* lf-csp-refactor-21des: script inline #3 diekstrak, urutan persis. */

(function(){
"use strict";
var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function makeAmb(){
 var d=document.createElement("div");d.className="lf-amb";d.setAttribute("aria-hidden","true");
 d.innerHTML='<div class="aur a"></div><div class="aur b"></div><div class="aur c"></div><canvas></canvas>';
 return d;
}
function inject(){
 document.querySelectorAll(".screen:not(#scr-duel):not(#scr-home)").forEach(function(sc){
  if(!sc.querySelector(":scope > .lf-amb"))sc.insertBefore(makeAmb(),sc.firstChild);
 });
 var home=document.getElementById("home");
 if(home&&!home.querySelector(":scope > .lf-amb"))home.insertBefore(makeAmb(),home.firstChild);
 var auth=document.getElementById("lfauth");
 if(auth&&!auth.querySelector(":scope > .lf-amb"))auth.insertBefore(makeAmb(),auth.firstChild);
}
inject();
/* buildScreens() mengganti isi #app saat login/logout -> pasang ulang */
var app=document.getElementById("app");
if(app&&window.MutationObserver)new MutationObserver(function(){inject()}).observe(app,{childList:true});
if(reduced)return; /* aurora diam (CSS), tanpa partikel bergerak */
var W=0,H=0,parts=[],raf=0,last=0,deltas=[],slowChecked=false;
/* lf-perf-hp-25des (Bos: smooth tanpa bug): HP <=480px partikel
   36->14 dan 30->15fps, pause saat scroll + saat tab berat
   Shop/Cards aktif, aurora statis di HP (app.css). Desktop/pad
   tidak berubah. */
function isHP(){return window.matchMedia&&matchMedia("(max-width:480px)").matches}
var hpMode=isHP(),scrollUntil=0;
function fxLow(){return document.body.classList.contains("fx-low")}
function seed(){
 var n=(fxLow()||hpMode)?14:36;parts=[];
 for(var i=0;i<n;i++)parts.push({
  x:Math.random(),y:Math.random(),r:.8+Math.random()*1.9,
  vy:-(.008+Math.random()*.02),vx:(Math.random()-.5)*.006,
  ph:Math.random()*6.283,tw:.5+Math.random()*1.1,
  gold:Math.random()<.62});
}
seed();
function activeCanvas(){
 var auth=document.getElementById("lfauth");
 if(auth&&auth.classList.contains("on"))return auth.querySelector(".lf-amb canvas");
 var duel=document.getElementById("scr-duel");
 if(duel&&duel.classList.contains("on"))return null; /* arena: pause total */
 var sc=document.querySelector(".screen.on:not(#scr-duel)");
 if(hpMode&&sc&&(sc.id==="scr-shop"||sc.id==="scr-collection"))return null; /* tab berat HP: ambient pause */
 return sc?sc.querySelector(".lf-amb canvas"):null;
}
function frame(t){
 if(document.hidden){last=0;setTimeout(function(){raf=requestAnimationFrame(frame)},700);return}
 var cv=activeCanvas();
 if(!cv){last=0;setTimeout(function(){raf=requestAnimationFrame(frame)},700);return}
 raf=requestAnimationFrame(frame);
 if(hpMode&&Date.now()<scrollUntil){last=0;return} /* scroll HP: jangan rebut frame */
 if(t-(window.__lfAmbLast||0)<(hpMode?66:33))return; /* HP 15fps, lain 30fps */
 window.__lfAmbLast=t;
 var dt=last?Math.min(50,t-last):16;last=t;
 /* auto fx-low: frame rata-rata lambat -> kurangi partikel + aurora melambat */
 if(!slowChecked&&dt>0&&dt<50){deltas.push(dt);
  if(deltas.length>=70){slowChecked=true;
   var avg=deltas.reduce(function(a,b){return a+b},0)/deltas.length;
   if(avg>26&&!fxLow()){document.body.classList.add("fx-low");seed()}}}
 /* lf-hp-perf: ukuran+ctx di-cache per canvas — dulu clientWidth/
    clientHeight dibaca tiap frame (forced layout bila DOM kotor). */
 if(cv._lfW==null||cv._lfResize){
  cv._lfResize=false;
  var dpr0=Math.min(window.devicePixelRatio||1,1.5);
  cv._lfW=cv.clientWidth;cv._lfH=cv.clientHeight;cv._lfDpr=dpr0;
  if(cv._lfW&&cv._lfH){cv.width=Math.round(cv._lfW*dpr0);cv.height=Math.round(cv._lfH*dpr0)}
  cv._lfCtx=cv.getContext("2d");
 }
 var w=cv._lfW,h=cv._lfH,dpr=cv._lfDpr;if(!w||!h)return;
 var ctx=cv._lfCtx;ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,w,h);
 var s=dt/1000;
 for(var i=0;i<parts.length;i++){var p=parts[i];
  p.y+=p.vy*s;p.x+=p.vx*s+Math.sin(t/2400+p.ph)*.00012;
  if(p.y<-.02){p.y=1.02;p.x=Math.random()}
  if(p.x<-.02)p.x=1.02;if(p.x>1.02)p.x=-.02;
  var a=.28+.5*Math.abs(Math.sin(t/900*p.tw+p.ph));
  ctx.beginPath();
  ctx.arc(p.x*w,p.y*h,p.r,0,6.283);
  ctx.fillStyle=p.gold?"rgba(255,205,110,"+a.toFixed(3)+")":"rgba(190,220,255,"+(a*.85).toFixed(3)+")";
  ctx.fill();
  if(p.r>2.1){ctx.beginPath();ctx.arc(p.x*w,p.y*h,p.r*2.6,0,6.283);
   ctx.fillStyle=p.gold?"rgba(255,190,90,"+(a*.14).toFixed(3)+")":"rgba(140,190,255,"+(a*.12).toFixed(3)+")";ctx.fill()}
 }
}
raf=requestAnimationFrame(frame);
window.addEventListener("resize",function(){
 var hp=isHP();if(hp!==hpMode){hpMode=hp;seed()}
 document.querySelectorAll(".lf-amb canvas").forEach(function(c){c._lfResize=true})},{passive:true});
document.addEventListener("scroll",function(){
 if(hpMode)scrollUntil=Date.now()+180;
},{capture:true,passive:true});
document.addEventListener("visibilitychange",function(){last=0});
})();
