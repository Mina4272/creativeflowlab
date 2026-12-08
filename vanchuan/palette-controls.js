(() => {
  'use strict';
  const options=[...document.querySelectorAll('.palette-switch[data-options="four"] button')];
  const classic=document.body.dataset.page==='classic';
  const root=new URL('.',document.currentScript?.src||location.href);
  for(const button of options){
    const name=button.dataset.palette;
    if(classic)button.setAttribute('aria-pressed',String(name==='classic'));
    if(!classic&&name!=='classic')continue;
    button.addEventListener('click',()=>{
      if(classic&&name==='classic')return;
      const target=new URL(root);target.searchParams.set('palette',name);
      if(name==='iridescent')target.searchParams.set('quality','hd5');
      const language=new URLSearchParams(location.search).get('lang');if(language)target.searchParams.set('lang',language);
      location.assign(target.href);
    });
  }
  const footer=document.querySelector('.experience-footer');
  const toggle=document.getElementById('mobile-controls-toggle');
  if(classic&&footer&&toggle){
    const setOpen=open=>{
      footer.classList.toggle('is-open',open);
      toggle.setAttribute('aria-expanded',String(open));
    };
    toggle.addEventListener('click',()=>setOpen(toggle.getAttribute('aria-expanded')!=='true'));
    document.addEventListener('click',event=>{
      if(toggle.getAttribute('aria-expanded')==='true'&&!footer.contains(event.target))setOpen(false);
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){
        setOpen(false);
        toggle.focus();
      }
    });
  }
})();
