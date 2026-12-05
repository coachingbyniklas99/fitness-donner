(function(){
  var ul=document.querySelector('.partner-logos');
  if(!ul||ul.getAttribute('data-ps'))return;
  ul.setAttribute('data-ps','1');
  [].slice.call(ul.children).forEach(function(li){
    var c=li.cloneNode(true);
    c.className=(c.className?c.className+' ':'')+'pl-clone';
    c.setAttribute('aria-hidden','true');
    [].forEach.call(c.querySelectorAll('a'),function(a){a.tabIndex=-1;});
    ul.appendChild(c);
  });
})();
