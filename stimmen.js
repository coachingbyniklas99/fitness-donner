(function(){
  var T=document.getElementById('rvT'),sl=[].slice.call(T.children),P=document.getElementById('rvP'),N=document.getElementById('rvN'),Bx=document.getElementById('rvB'),C=document.getElementById('rvC'),view=T.parentNode,cur=0;
  sl.forEach(function(_,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Bewertung '+(i+1));b.innerHTML='<i></i>';b.addEventListener('click',function(){go(i);});Bx.appendChild(b);});
  function go(i){cur=Math.max(0,Math.min(sl.length-1,i));T.style.transform='translateX('+(-cur*100)+'%)';P.disabled=cur===0;N.disabled=cur===sl.length-1;C.textContent=('0'+(cur+1)).slice(-2);[].forEach.call(Bx.children,function(b,k){b.setAttribute('aria-current',k===cur?'true':'false');});sl.forEach(function(s,k){s.setAttribute('aria-hidden',k===cur?'false':'true');});fit();}
  function fit(){view.style.height=sl[cur].offsetHeight+'px';}
  window.addEventListener('resize',fit);window.addEventListener('load',fit);
  P.addEventListener('click',function(){go(cur-1);});N.addEventListener('click',function(){go(cur+1);});
  view.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(cur+1);}if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1);}});
  var sx=null,sy=null;
  view.addEventListener('pointerdown',function(e){sx=e.clientX;sy=e.clientY;});
  view.addEventListener('pointerup',function(e){if(sx===null)return;var dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))go(cur+(dx<0?1:-1));});
  view.addEventListener('pointercancel',function(){sx=null;});
  go(0);
})();
