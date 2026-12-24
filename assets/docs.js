(function(){
  var chips=[].slice.call(document.querySelectorAll('.chip'));
  var secs=[].slice.call(document.querySelectorAll('[data-cat]'));
  var input=document.getElementById('docs-search');
  var cat='start';
  function apply(){
    var q=(input.value||'').trim().toLowerCase();
    secs.forEach(function(el){
      var cats=(el.getAttribute('data-cat')||'').split(' ');
      var okCat = q ? true : cats.indexOf(cat)>=0;
      var okQ = !q || el.textContent.toLowerCase().indexOf(q)>=0;
      el.classList.toggle('hide', !(okCat&&okQ));
    });
    chips.forEach(function(c){c.classList.toggle('on', c.getAttribute('data-chip')===cat && !q);});
  }
  chips.forEach(function(c){
    c.addEventListener('click',function(){
      cat=c.getAttribute('data-chip');
      input.value='';
      apply();
      document.getElementById('docs-body').scrollIntoView({behavior:'smooth',block:'start'});
    });
  });
  input.addEventListener('input',apply);
  // topnav / sidebar links jump to a section and switch its tab
  [].slice.call(document.querySelectorAll('[data-go]')).forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('data-go');
      var el=document.getElementById(id);
      if(!el) return;
      e.preventDefault();
      var cats=(el.getAttribute('data-cat')||'start').split(' ');
      cat=cats[0]; input.value=''; apply();
      el.scrollIntoView({behavior:'smooth',block:'start'});
      history.replaceState(null,'','#'+id);
    });
  });
  if(location.hash){
    var t=document.getElementById(location.hash.slice(1));
    if(t && t.hasAttribute('data-cat')){
      cat=(t.getAttribute('data-cat')||'start').split(' ')[0];
    }
  }
  apply();
})();
