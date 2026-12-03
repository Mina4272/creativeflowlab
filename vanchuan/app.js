(() => {
  'use strict';
  const stage=document.getElementById('stage'),density=document.getElementById('ink-amount');
  let canvas=document.getElementById('ink-canvas'),engine=null,frame=0,lastFrame=0,drag=null,lastDragTime=0,frameCount=0,disposed=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const textCanvas=document.createElement('canvas');
  const paletteImages={warm:new Image(),iridescent:new Image(),latte:new Image()};
  paletteImages.warm.src='assets/ink-background.png';paletteImages.iridescent.src='assets/iridescent-portrait-hd.png';paletteImages.latte.src='assets/latte-art-portrait.png';
  const iridescentDesktop=new Image();iridescentDesktop.src='assets/iridescent-desktop-hd.png';let desktopImageReady=false;
  const latteDesktop=new Image();latteDesktop.src='assets/latte-art-desktop.png';let latteDesktopReady=false;
  const paletteButtons=[...document.querySelectorAll('.palette-switch button')];
  const parameters=new URLSearchParams(location.search);
  let savedPalette='warm';try{savedPalette=localStorage.getItem('ink-water-palette')||'warm';}catch{}
  let paletteName=parameters.get('palette')||(parameters.has('light')?'warm':savedPalette);
  if(!Object.hasOwn(paletteImages,paletteName))paletteName='warm';
  const status=document.getElementById('interaction-status');
  const tx=key=>window.vanchuanI18n?.(key)??({ 'title.warm':'Ink / Water — Create Daily','title.iridescent':'Ink / Water — Iridescent','title.latte':'Coffee / Milk — Latte Art','sound.ariaOn':'Turn sound off','sound.ariaOff':'Turn sound on','sound.onUpper':'SOUND ON','sound.offUpper':'SOUND OFF','status.audioError':'Audio could not start. You can try the sound button again.','status.inkRestored':'The original ink composition has been restored.','status.warmSelected':'Warm black-ink palette selected.','status.iridescentSelected':'Iridescent oil-film palette selected.','status.latteSelected':'Latte Art palette selected.','status.paletteError':'One palette could not load. The available palette is shown.','status.imageError':'The image is still visible, but the interactive renderer could not start.'}[key]||key);
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

  const music=document.getElementById('ambient-audio'),waterDrop=document.getElementById('drop-audio');
  music.preload='none';music.loop=true;music.volume=0;waterDrop.preload='none';
  const soundButton=document.getElementById('sound'),soundLabel=document.getElementById('sound-label');
  let soundEnabled=false,fadeId=0,soundGeneration=0;
  function fadeTo(target,duration){
    cancelAnimationFrame(fadeId);const from=music.volume,start=performance.now();
    const advance=now=>{const t=clamp((now-start)/duration);music.volume=from+(target-from)*t;if(t<1)fadeId=requestAnimationFrame(advance);else if(!soundEnabled)music.pause();};
    fadeId=requestAnimationFrame(advance);
  }
  function syncSound(){soundButton.setAttribute('aria-pressed',String(soundEnabled));soundButton.setAttribute('aria-label',tx(soundEnabled?'sound.ariaOn':'sound.ariaOff'));soundLabel.textContent=tx(soundEnabled?'sound.onUpper':'sound.offUpper');}
  soundButton.addEventListener('click',async()=>{
    soundEnabled=!soundEnabled;const generation=++soundGeneration;syncSound();
    if(!soundEnabled){fadeTo(0,350);soundButton.dataset.playback='muted';return;}
    try{await music.play();if(generation!==soundGeneration||!soundEnabled)return;fadeTo(.35,1200);waterDrop.load();soundButton.dataset.playback='playing';}
    catch{if(generation!==soundGeneration)return;soundEnabled=false;music.pause();syncSound();soundButton.dataset.playback='unavailable';status.textContent=tx('status.audioError');}
  });
  let lastDrop=0;
  function dropSound(){if(!soundEnabled||performance.now()-lastDrop<180)return;lastDrop=performance.now();const drop=waterDrop.cloneNode();drop.volume=.28;drop.playbackRate=.9+Math.random()*.18;drop.play().catch(()=>{});}

  function letterLine(context,word,x,y,size,horizontalScale){
    context.save();context.translate(x,y);context.scale(horizontalScale,1);context.font=`${size}px InkDisplay`;context.fillStyle=['iridescent','latte'].includes(paletteName)?'#fff5e8':'#070b08';context.textBaseline='alphabetic';
    if(['iridescent','latte'].includes(paletteName)){context.shadowColor='rgba(0,0,0,.65)';context.shadowBlur=5;context.shadowOffsetY=1;}
    let offset=0;for(const letter of word){context.fillText(letter,offset,0);offset+=context.measureText(letter).width-size*.03;}context.restore();
  }
  function paintType(width,height,dpr){
    textCanvas.width=Math.round(width*dpr);textCanvas.height=Math.round(height*dpr);const context=textCanvas.getContext('2d');context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,width,height);
    const compact=width<=600,size=compact?width*.43:Math.min(width*.281,height*.3885);
    const firstY=compact?height*.29+size*.75:height*.468;
    const secondY=compact?height*.48+size*1.04*.75:height*.815;
    const chinese=document.documentElement.lang==='zh-Hant';
    letterLine(context,chinese?'創作':'CREATE',width*(compact ? .04 : .057),firstY,size,chinese ? .88 : .55);
    letterLine(context,chinese?'日常':'DAILY',width*(compact ? .13 : .152),secondY,size*1.04,chinese ? .88 : .55);
  }
  function dimensions(){
    const width=stage.clientWidth||innerWidth,height=stage.clientHeight||innerHeight;
    const dpr=Math.min(devicePixelRatio||1,2,4096/Math.max(width,height),Math.sqrt(8294400/(width*height)));
    return {width,height,dpr};
  }
  function selectedImage(){const {width,height}=dimensions();if(width/height>=1.15){if(paletteName==='iridescent'&&desktopImageReady)return iridescentDesktop;if(paletteName==='latte'&&latteDesktopReady)return latteDesktop;}return paletteImages[paletteName];}
  function resize(){
    if(!engine)return;const {width,height,dpr}=dimensions();paintType(width,height,dpr);
    const image=selectedImage();if(engine.image!==image)engine.setPalette(image,paletteName==='iridescent'?1:0);
    engine.resize(width,height,dpr);engine.ink=Number(density.value)/100;engine.draw();
    stage.dataset.renderWidth=String(width);stage.dataset.renderHeight=String(height);
    stage.dataset.backingWidth=String(Math.round(width*dpr));stage.dataset.backingHeight=String(Math.round(height*dpr));
    stage.dataset.sourceWidth=String(image.naturalWidth);stage.dataset.sourceHeight=String(image.naturalHeight);
  }
  let reducedEnd=0;
  function tick(now){
    frame=0;if(disposed||document.hidden||document.querySelector('dialog[open]'))return;
    const dt=Math.max(.001,Math.min(.05,(now-(lastFrame||now-16.667))/1000));lastFrame=now;engine.step(dt);frameCount++;
    canvas.dataset.frames=String(frameCount);
    const active=engine.flowing||drag||engine.activity>.003||engine.waveLife>0||engine.waves?.length>0;
    if(active&&(!reduced.matches||now<reducedEnd))frame=requestAnimationFrame(tick);
  }
  function wake(){if(!engine||frame||document.hidden)return;lastFrame=0;frame=requestAnimationFrame(tick);}
  function syncPalette(){
    document.body.dataset.palette=paletteName;stage.dataset.palette=paletteName;
    for(const button of paletteButtons)button.setAttribute('aria-pressed',String(button.dataset.palette===paletteName));
    document.querySelector('meta[name="theme-color"]').setAttribute('content',paletteName==='iridescent'?'#020307':paletteName==='latte'?'#28150f':'#dce6df');
    document.title=tx(paletteName==='iridescent'?'title.iridescent':paletteName==='latte'?'title.latte':'title.warm');
  }
  function selectPalette(name){
    if(!Object.hasOwn(paletteImages,name)||name===paletteName)return;
    paletteName=name;syncPalette();drag=null;
    if(engine){const {width,height,dpr}=dimensions();paintType(width,height,dpr);engine.setPalette(selectedImage(),name==='iridescent'?1:0);engine.updateText();engine.draw();canvas.dataset.impulses='0';resize();wake();}
    try{localStorage.setItem('ink-water-palette',name);}catch{}
    const url=new URL(location.href);url.searchParams.set('palette',name);history.replaceState(null,'',url);
    status.textContent=tx(name==='iridescent'?'status.iridescentSelected':name==='latte'?'status.latteSelected':'status.warmSelected');
  }
  for(const button of paletteButtons)button.addEventListener('click',()=>selectPalette(button.dataset.palette));
  syncPalette();
  window.addEventListener('vanchuan:languagechange',()=>{
    syncSound();
    if(!engine)return;
    const {width,height,dpr}=dimensions();paintType(width,height,dpr);engine.updateText();engine.draw();
    density.setAttribute('aria-valuetext',document.documentElement.lang==='zh-Hant'?`${density.value}% 墨色`:`${density.value} percent ink`);
  });
  function localPoint(event){const rect=stage.getBoundingClientRect();return {x:clamp((event.clientX-rect.left)/rect.width),y:clamp((event.clientY-rect.top)/rect.height)};}
  function interact(point,dx=0,dy=0,soft=false){
    if(!engine)return;
    const segments=Math.max(1,Math.min(8,Math.ceil(Math.hypot(dx*stage.clientWidth,dy*stage.clientHeight)/18)));
    for(let i=1;i<=segments;i++)engine.touch(point.x-dx*(1-i/segments),point.y-dy*(1-i/segments),dx/segments,dy/segments,soft||reduced.matches);
    reducedEnd=performance.now()+450;wake();
    const count=Number(canvas.dataset.impulses||0)+1;canvas.dataset.impulses=String(count);
  }
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button,input,label,a'))return;
    const point=localPoint(event);drag={...point,id:event.pointerId};lastDragTime=performance.now();stage.setPointerCapture?.(event.pointerId);interact(point);dropSound();
  });
  stage.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId||performance.now()-lastDragTime<16)return;const point=localPoint(event);const dx=point.x-drag.x,dy=point.y-drag.y;
    if(Math.hypot(dx,dy)<.0005)return;interact(point,dx,dy,true);drag={...point,id:event.pointerId};lastDragTime=performance.now();
  },{passive:true});
  function release(event){if(drag?.id!==event.pointerId)return;if(event.type==='pointerup'){const point=localPoint(event),dx=point.x-drag.x,dy=point.y-drag.y;if(Math.hypot(dx,dy)>.0005)interact(point,dx,dy,true);}try{stage.releasePointerCapture?.(event.pointerId);}catch{}drag=null;}
  stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',()=>{drag=null;});
  density.addEventListener('input',()=>{if(!engine)return;engine.ink=Number(density.value)/100;engine.draw();density.setAttribute('aria-valuetext',document.documentElement.lang==='zh-Hant'?`${density.value}% 墨色`:`${density.value} percent ink`);});
  function reset(){if(!engine)return;drag=null;density.value='50';density.setAttribute('aria-valuetext',document.documentElement.lang==='zh-Hant'?'50% 墨色':'50 percent ink');engine.ink=.5;engine.reset();status.textContent=tx('status.inkRestored');canvas.dataset.impulses='0';wake();}
  document.getElementById('reset').addEventListener('click',reset);

  const menu=document.getElementById('menu-dialog'),about=document.getElementById('about-dialog');let returnFocus=null;
  function closeDialog(dialog){dialog.close();}
  function openDialog(dialog,trigger){
    for(const other of [menu,about])if(other.open)other.close();returnFocus=trigger;dialog.showModal();
    document.getElementById(dialog===menu?'menu':'about').setAttribute('aria-expanded','true');
  }
  for(const dialog of [menu,about]){
    dialog.querySelector('.close-dialog').addEventListener('click',()=>closeDialog(dialog));
    dialog.addEventListener('close',()=>{document.getElementById(dialog===menu?'menu':'about').setAttribute('aria-expanded','false');const target=returnFocus;returnFocus=null;target?.focus({preventScroll:true});wake();});
  }
  document.getElementById('menu').addEventListener('click',event=>openDialog(menu,event.currentTarget));
  document.getElementById('about').addEventListener('click',event=>openDialog(about,event.currentTarget));
  document.getElementById('menu-resume').addEventListener('click',()=>menu.close());
  document.getElementById('menu-reset').addEventListener('click',()=>{menu.close();reset();});
  document.getElementById('menu-about').addEventListener('click',()=>openDialog(about,document.getElementById('menu')));
  document.addEventListener('keydown',event=>{
    if(event.target.closest('button,input,textarea,a')||document.querySelector('dialog[open]'))return;
    if(event.key.toLowerCase()==='r')reset();
    if(event.code==='Space'){event.preventDefault();interact({x:.74,y:.39});dropSound();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;music.pause();}else{wake();if(soundEnabled)music.play().catch(()=>{soundEnabled=false;syncSound();});}});
  const observer=new ResizeObserver(resize);observer.observe(stage);
  reduced.addEventListener?.('change',wake);
  document.fonts?.addEventListener?.('loadingdone',resize);
  window.addEventListener('pagehide',event=>{cancelAnimationFrame(frame);cancelAnimationFrame(fadeId);music.pause();if(!event.persisted){disposed=true;observer.disconnect();engine?.dispose();}},{once:true});
  window.addEventListener('pageshow',event=>{if(event.persisted){disposed=false;wake();}});
  const imageLoads=Object.entries(paletteImages).map(async([name,image])=>{
    try{await(image.decode?image.decode():new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;}));return name;}
    catch{const button=paletteButtons.find(button=>button.dataset.palette===name);if(button)button.disabled=true;return null;}
  });
  Promise.all([
    Promise.all(imageLoads),
    document.fonts?.load('200px InkDisplay')||Promise.resolve(),
    (iridescentDesktop.decode?iridescentDesktop.decode():new Promise((resolve,reject)=>{iridescentDesktop.onload=resolve;iridescentDesktop.onerror=reject;})).then(()=>{desktopImageReady=true;},()=>{}),
    (latteDesktop.decode?latteDesktop.decode():new Promise((resolve,reject)=>{latteDesktop.onload=resolve;latteDesktop.onerror=reject;})).then(()=>{latteDesktopReady=true;},()=>{})
  ]).then(([available])=>{
    if(!available.includes(paletteName)){paletteName=available.find(Boolean);if(!paletteName)throw Error('No palette images could load.');syncPalette();status.textContent=tx('status.paletteError');}
    const background=selectedImage();
    const {width,height,dpr}=dimensions();paintType(width,height,dpr);
    try{engine=new window.InkFluid(canvas,background,textCanvas);}
    catch(error){console.warn('Using the compatible water renderer.',error.message);const compatible=canvas.cloneNode();canvas.replaceWith(compatible);canvas=compatible;engine=new window.InkFallback(canvas,background,textCanvas);}
    engine.palette=paletteName==='iridescent'?1:0;engine.resize(width,height,dpr);stage.classList.add('gpu-type');stage.dataset.engine=canvas.dataset.engine;stage.dataset.ready='true';
    resize();stage.dataset.motion='continuous-current';stage.dataset.quality='native-source-hd';wake();
  }).catch(error=>{console.error('The ink artwork could not load.',error);stage.dataset.ready='error';status.textContent=tx('status.imageError');});
})();
