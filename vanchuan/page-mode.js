(() => {
  'use strict';
  const base=new URL('.',document.currentScript?.src||location.href);
  const parameters=new URLSearchParams(location.search),requested=parameters.get('palette');
  const mode=['classic','warm','iridescent','latte'].includes(requested)?requested:parameters.has('light')?'warm':'classic';
  const absolute=path=>new URL(path,base).href;
  function script(path){return new Promise((resolve,reject)=>{const element=document.createElement('script');element.src=absolute(path);element.onload=resolve;element.onerror=()=>reject(Error('A page component could not load.'));document.head.append(element);});}
  function stylesheet(path){return new Promise((resolve,reject)=>{const element=document.createElement('link');element.rel='stylesheet';element.href=absolute(path);element.onload=resolve;element.onerror=()=>reject(Error('The page styles could not load.'));document.head.append(element);});}
  async function start(){
    document.documentElement.dataset.mode=mode;
    if(mode==='classic'){
      document.body.dataset.page='classic';document.body.dataset.palette='classic';
      await script('vanchuan-hook/flow-engine.js?v=1');
      await script('classic-app.js?v=modes-7');
    }else{
      const response=await fetch(absolute('ink-view.html?v=modes-7'));if(!response.ok)throw Error('The selected ink view could not load.');
      const view=new DOMParser().parseFromString(await response.text(),'text/html');
      await stylesheet('style.css?v=quality-7');
      for(const style of document.querySelectorAll('[data-classic-style]'))style.disabled=true;
      document.body.replaceWith(view.body.cloneNode(true));document.body.dataset.page='ink';
      document.title=view.title;
      for(const selector of ['meta[name="theme-color"]','meta[name="description"]']){const source=view.querySelector(selector),target=document.querySelector(selector);if(source&&target){target.setAttribute('content',source.getAttribute('content'));if(source.dataset.i18nContent)target.dataset.i18nContent=source.dataset.i18nContent;}}
      document.getElementById('page-icon')?.setAttribute('href',absolute('assets/icon.svg'));
      await script('fluid.js?v=quality-5');
      await script('app.js?v=quality-7');
    }
    await script('palette-controls.js?v=modes-8');
    await script('language.js?v=2');
    document.documentElement.dataset.pageReady='true';delete document.documentElement.dataset.booting;
  }
  start().catch(error=>{
    delete document.documentElement.dataset.booting;document.documentElement.dataset.pageReady='error';console.error('The selected view could not start.',error);
    const note=document.createElement('p');note.setAttribute('role','alert');note.style.cssText='position:fixed;z-index:99;bottom:20px;left:20px;right:20px;padding:16px;background:#f5f0e7;color:#18372e;border:1px solid #a98248;font:14px/1.5 Arial,sans-serif';
    note.textContent='This view could not finish loading. Please reload to try again.';document.body.append(note);
  });
})();
