(() => {
  'use strict';
  const stage=document.getElementById('experience'),status=document.getElementById('status');
  const tx=key=>window.vanchuanI18n?.(key)??({ 'sound.ariaOn':'Turn sound off','sound.ariaOff':'Turn sound on','sound.on':'Sound on','sound.off':'Sound off','status.flowRestored':'The creative current has been restored.','status.soundError':'Sound could not start. You can try again.','status.currentError':'The artwork is visible. Reload to restart the interactive surface.'}[key]||key);
  let canvas=document.getElementById('current-canvas'),engine=null,frame=0,last=0,drag=null,lastMove=0,disposed=false,frames=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),background=new Image();background.src='vanchuan-hook/assets/creative-current.png';
  const blank=document.createElement('canvas');blank.width=2;blank.height=2;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const modes={
    brand:{copy:'copy.brand',strength:.8,dx:-.008,dy:.006},
    design:{copy:'copy.design',strength:1,dx:.012,dy:-.003},
    music:{copy:'copy.music',strength:.7,dx:.003,dy:.013},
    technology:{copy:'copy.technology',strength:1.1,dx:-.01,dy:-.008}
  };
  let mode='brand',reducedUntil=0;
  const dialogs=[...document.querySelectorAll('dialog')],focusReturns=new WeakMap();
  function dimensions(){const width=stage.clientWidth||innerWidth,height=stage.clientHeight||innerHeight;return {width,height,dpr:Math.min(devicePixelRatio||1,2,4096/Math.max(width,height),Math.sqrt(8294400/(width*height)))};}
  function resize(){if(!engine)return;const d=dimensions();engine.resize(d.width,d.height,d.dpr);engine.draw();stage.dataset.backingWidth=String(canvas.width);stage.dataset.backingHeight=String(canvas.height);}
  function tick(now){
    frame=0;if(disposed||document.hidden||dialogs.some(dialog=>dialog.open))return;
    engine.step(clamp((now-(last||now-16.667))/1000,.001,.05));last=now;canvas.dataset.frames=String(++frames);
    if(!reduced.matches||now<reducedUntil)frame=requestAnimationFrame(tick);
  }
  function wake(){if(!engine||frame||disposed||document.hidden)return;last=0;frame=requestAnimationFrame(tick);}
  function point(event){const r=stage.getBoundingClientRect();return {x:clamp((event.clientX-r.left)/r.width),y:clamp((event.clientY-r.top)/r.height)};}
  function stir(p,dx=0,dy=0,soft=false){
    if(!engine)return;const strength=modes[mode].strength,segments=Math.max(1,Math.min(8,Math.ceil(Math.hypot(dx*stage.clientWidth,dy*stage.clientHeight)/18)));
    for(let i=1;i<=segments;i++)engine.touch(p.x-dx*(1-i/segments),p.y-dy*(1-i/segments),dx*strength/segments,dy*strength/segments,soft||reduced.matches);
    reducedUntil=performance.now()+450;canvas.dataset.impulses=String(Number(canvas.dataset.impulses||0)+1);wake();
  }
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('a,button,input,label,dialog'))return;
    const p=point(event);drag={...p,id:event.pointerId};lastMove=performance.now();stage.setPointerCapture?.(event.pointerId);stir(p);drop();
  });
  stage.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id||performance.now()-lastMove<16)return;
    const p=point(event),dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)<.0005)return;
    stir(p,dx,dy,true);drag={...p,id:event.pointerId};lastMove=performance.now();
  },{passive:true});
  function release(event){if(drag?.id!==event.pointerId)return;if(event.type==='pointerup'){const p=point(event),dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)>.0005)stir(p,dx,dy,true);}try{stage.releasePointerCapture?.(event.pointerId);}catch{}drag=null;}
  stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',()=>{drag=null;});
  const invitation=document.getElementById('flow-invitation');
  function invitationPoint(){const r=invitation.getBoundingClientRect();return point({clientX:r.left+r.width/2,clientY:r.top+r.height/2});}
  invitation.addEventListener('click',()=>{stir(invitationPoint());drop();});
  function syncDisciplineCopy(){document.getElementById('discipline-copy').textContent=tx(modes[mode].copy);}
  function reset(){if(!engine)return;drag=null;engine.reset();canvas.dataset.impulses='0';status.textContent=tx('status.flowRestored');wake();}
  document.getElementById('reset').addEventListener('click',reset);
  for(const button of document.querySelectorAll('[data-discipline]'))button.addEventListener('click',()=>{
    const next=button.dataset.discipline;if(next===mode||!Object.hasOwn(modes,next))return;mode=next;stage.dataset.discipline=mode;
    for(const option of document.querySelectorAll('[data-discipline]'))option.setAttribute('aria-pressed',String(option===button));
    syncDisciplineCopy();const selected=modes[mode];stir(invitationPoint(),selected.dx,selected.dy,true);
  });
  for(const trigger of document.querySelectorAll('[data-open]'))trigger.addEventListener('click',()=>{
    const dialog=document.getElementById(trigger.dataset.open);for(const other of dialogs)if(other.open)other.close();focusReturns.set(dialog,trigger);dialog.showModal();drag=null;
  });
  for(const dialog of dialogs){
    dialog.querySelector('.close-dialog').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{if(dialogs.some(other=>other.open))return;focusReturns.get(dialog)?.focus({preventScroll:true});focusReturns.delete(dialog);wake();});
  }
  document.addEventListener('keydown',event=>{
    if(event.target.closest('a,button,input,textarea,dialog')||dialogs.some(dialog=>dialog.open))return;
    if(event.key.toLowerCase()==='r')reset();if(event.code==='Space'){event.preventDefault();stir(invitationPoint());drop();}
  });

  const music=document.getElementById('ambient-audio'),water=document.getElementById('drop-audio'),sound=document.getElementById('sound');
  let soundOn=false,soundGeneration=0,fade=0,lastDrop=0;music.volume=0;
  function syncSound(){sound.setAttribute('aria-pressed',String(soundOn));sound.setAttribute('aria-label',tx(soundOn?'sound.ariaOn':'sound.ariaOff'));document.getElementById('sound-label').textContent=tx(soundOn?'sound.on':'sound.off');}
  window.addEventListener('vanchuan:languagechange',()=>{syncDisciplineCopy();syncSound();});
  function fadeTo(target,duration){cancelAnimationFrame(fade);const start=performance.now(),from=music.volume;function advance(now){const t=clamp((now-start)/duration);music.volume=from+(target-from)*t;if(t<1)fade=requestAnimationFrame(advance);else if(!soundOn)music.pause();}fade=requestAnimationFrame(advance);}
  sound.addEventListener('click',async()=>{
    soundOn=!soundOn;const generation=++soundGeneration;syncSound();
    if(!soundOn){fadeTo(0,350);sound.dataset.playback='muted';return;}
    try{await music.play();if(generation!==soundGeneration||!soundOn)return;fadeTo(.23,1200);water.load();sound.dataset.playback='playing';}
    catch{if(generation!==soundGeneration)return;soundOn=false;syncSound();status.textContent=tx('status.soundError');}
  });
  function drop(){if(!soundOn||performance.now()-lastDrop<200)return;lastDrop=performance.now();const note=water.cloneNode();note.volume=.17;note.playbackRate=.93+Math.random()*.1;note.play().catch(()=>{});}
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;drag=null;music.pause();}else{wake();if(soundOn)music.play().catch(()=>{soundOn=false;syncSound();});}});
  const observer=new ResizeObserver(resize);observer.observe(stage);window.addEventListener('resize',resize);reduced.addEventListener?.('change',wake);
  window.addEventListener('pagehide',event=>{cancelAnimationFrame(frame);frame=0;cancelAnimationFrame(fade);music.pause();if(!event.persisted){disposed=true;observer.disconnect();engine?.dispose();}});
  window.addEventListener('pageshow',event=>{if(event.persisted){disposed=false;wake();}});
  (background.decode?background.decode():new Promise((resolve,reject)=>{background.onload=resolve;background.onerror=reject;})).then(()=>{
    const {width,height,dpr}=dimensions();
    try{engine=new window.InkFluid(canvas,background,blank);engine.palette=1;engine.resize(width,height,dpr);}
    catch(error){console.warn('Using the compatible creative-current renderer.',error.message);try{engine?.dispose();}catch{}const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;engine=new window.InkFallback(canvas,background,blank);engine.palette=1;engine.resize(width,height,dpr);}
    stage.dataset.engine=canvas.dataset.engine;stage.dataset.ready='true';stage.dataset.discipline=mode;resize();wake();
  }).catch(error=>{console.error('The creative current could not start.',error);stage.dataset.ready='error';status.textContent=tx('status.currentError');});
})();
