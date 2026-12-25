'use strict';
(()=> {
 const key='neko-ui-palette-v1', options=['auto','day','night'];
 let mode='auto';
 try{const saved=localStorage.getItem(key);if(options.includes(saved))mode=saved}catch{}
 const mq=matchMedia('(prefers-color-scheme: dark)');
 const mobile=matchMedia('(max-width:700px), (hover:none) and (pointer:coarse) and (max-width:900px) and (max-height:540px)');
 function localCopy(){const day=mobile.matches&&document.documentElement.dataset.nekoTheme==='day';const title=document.querySelector('.p13-home .p13-eyebrow');if(title){for(const n of title.childNodes){if(n.nodeType===3){n.textContent=' '+(day?'\u4eca\u65e5\u7684\u8282\u76ee\u5355':'\u4eca\u665a\u7684\u8282\u76ee\u5355')+' ';break}}}const footer=document.querySelector('.home-shell .footer span:first-child');if(footer)footer.textContent='Neko\u7535\u53f0 \u00b7 '+(day?'\u65e5\u95f4\u9891\u9053':'\u66ae\u8272\u9891\u9053');}
 function apply(){
   document.documentElement.dataset.nekoTheme=mode==='auto'?(mq.matches?'night':'day'):mode;
   const select=document.getElementById('neko-theme-mode');if(select)select.value=mode;localCopy();
 }
 function sync(){
   try{const saved=localStorage.getItem(key);mode=options.includes(saved)?saved:'auto'}catch{}
   apply();
 }
 apply();
 mq.addEventListener?.('change',()=>{if(mode==='auto')apply()});
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync()});
 window.addEventListener('pageshow',sync);
 mobile.addEventListener?.('change',localCopy);
 document.addEventListener('DOMContentLoaded',()=>{
   const bar=document.querySelector('.topbar-inner');if(!bar)return;
   const label=document.createElement('label');label.className='neko-theme-control';
   const caption=document.createElement('span');caption.className='sr-only';caption.textContent='\u663c\u591c\u754c\u9762';
   const select=document.createElement('select');select.id='neko-theme-mode';select.setAttribute('aria-label','\u663c\u591c\u754c\u9762');
   for(const [value,text] of [['auto','\u8ddf\u968f\u7cfb\u7edf'],['day','\u65e5\u95f4'],['night','\u591c\u95f4']]){
     const item=document.createElement('option');item.value=value;item.textContent=text;select.append(item);
   }
   label.append(caption,select);bar.append(label);select.addEventListener('change',()=>{
      mode=options.includes(select.value)?select.value:'auto';
      try{localStorage.setItem(key,mode)}catch{}apply();
   });apply();
 },{once:true});
})();