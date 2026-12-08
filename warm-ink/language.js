(() => {
  'use strict';
  const copy={
    en:{
      'meta.inkDescription':'Ink suspended in water. Touch gently, watch the current unfold.',
      'title.warm':'Ink / Water — Create Daily','language.aria':'Switch to Traditional Chinese',
      'ink.mainLabel':'Ink and water interactive artwork','ink.titleAria':'Create Daily','ink.resetAria':'Reset the ink and water','ink.toolbar':'Artwork controls','ink.edition':'INK / WATER','ink.menuAria':'Open menu','ink.density':'INK','ink.densityAria':'Ink intensity','ink.about':'ABOUT',
      'sound.ariaOff':'Turn sound on','sound.ariaOn':'Turn sound off','sound.offUpper':'SOUND OFF','sound.onUpper':'SOUND ON',
      'ink.menuDialog':'Artwork menu','ink.closeMenu':'Close menu','ink.menuNav':'Artwork menu','ink.resume':'Return to the water.','ink.begin':'Begin again.','ink.aboutExperience':'About the experience.',
      'dialog.close':'Close','ink.aboutDialog':'About the ink and water artwork','ink.closeAbout':'Close about','ink.aboutTitle':'A moment,<br>in motion.',
      'ink.about1':'Touch the surface lightly. A pressure pulse sends ripples outward, bending light and stirring the ink. Drag slowly to introduce a local current. Let go and watch it settle.',
      'ink.about2':'Warm Ink pairs soft daylight with deep black ink. Light bends across the moving surface as the ink responds to every touch.',
      'ink.about3':'Use the ink slider to change the density, the corner symbol to restore the composition, and sound to add a quiet water ambience.',
      'ink.aboutDetail':'An interactive study of water and dye, moving in real time.',
      'status.audioError':'Audio could not start. You can try the sound button again.','status.inkRestored':'The original ink composition has been restored.','status.imageError':'The image is still visible, but the interactive renderer could not start.'
    },
    zh:{
      'meta.inkDescription':'墨色在水中流動。輕觸水面，感受漣漪與墨色展開。',
      'title.warm':'墨與水 — 創作日常','language.aria':'切換為英文',
      'ink.mainLabel':'墨與水互動作品','ink.titleAria':'創作日常','ink.resetAria':'重設墨與水','ink.toolbar':'作品控制項','ink.edition':'墨 / 水','ink.menuAria':'開啟選單','ink.density':'墨水','ink.densityAria':'墨色濃度','ink.about':'關於',
      'sound.ariaOff':'開啟聲音','sound.ariaOn':'關閉聲音','sound.offUpper':'聲音關閉','sound.onUpper':'聲音開啟',
      'ink.menuDialog':'作品選單','ink.closeMenu':'關閉選單','ink.menuNav':'作品選單','ink.resume':'回到水面。','ink.begin':'重新開始。','ink.aboutExperience':'關於這段體驗。',
      'dialog.close':'關閉','ink.aboutDialog':'關於墨與水互動作品','ink.closeAbout':'關閉介紹','ink.aboutTitle':'讓一刻，<br>持續流動。',
      'ink.about1':'輕觸水面，壓力脈衝會向外擴散，折射光線並攪動墨色。緩慢拖曳可帶出局部水流；放開手後，靜看墨色逐漸平復。',
      'ink.about2':'暖墨以柔和日光與深色墨韻為主調，光線隨水面起伏折射，墨色在觸碰下緩緩流動。',
      'ink.about3':'使用墨量滑桿調整墨色濃度，點擊角落圖示還原構圖，開啟聲音則能聽見安靜的水聲氛圍。',
      'ink.aboutDetail':'以即時互動呈現水與染料的流動。',
      'status.audioError':'聲音無法播放，請再試一次。','status.inkRestored':'已還原原始墨色構圖。','status.imageError':'背景仍可顯示，但互動效果無法啟動。'
    }
  };
  let language='zh';
  const text=key=>copy[language][key]??copy.en[key]??key;
  window.warmInkI18n=text;
  function apply(next,persist=true){
    language=next==='en'?'en':'zh';
    document.documentElement.lang=language==='zh'?'zh-Hant':'en';
    document.documentElement.dataset.language=language;
    for(const element of document.querySelectorAll('[data-i18n]'))element.textContent=text(element.dataset.i18n);
    for(const element of document.querySelectorAll('[data-i18n-html]'))element.innerHTML=text(element.dataset.i18nHtml);
    for(const element of document.querySelectorAll('[data-i18n-aria]'))element.setAttribute('aria-label',text(element.dataset.i18nAria));
    for(const element of document.querySelectorAll('[data-i18n-content]'))element.setAttribute('content',text(element.dataset.i18nContent));
    const toggle=document.getElementById('language-toggle');
    if(toggle){toggle.textContent=language==='zh'?'EN':'中文';toggle.setAttribute('aria-label',text('language.aria'));toggle.title=text('language.aria');}
    document.title=text('title.warm');
    if(persist)try{localStorage.setItem('warm-ink-language',language);}catch{}
    if(persist){const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);}
    window.dispatchEvent(new CustomEvent('warm-ink:languagechange',{detail:{language}}));
  }
  let initial='zh';
  try{const saved=localStorage.getItem('warm-ink-language');if(saved==='en'||saved==='zh')initial=saved;}catch{}
  const requested=new URLSearchParams(location.search).get('lang');
  if(requested==='en'||requested==='zh')initial=requested;
  document.getElementById('language-toggle')?.addEventListener('click',()=>apply(language==='zh'?'en':'zh'));
  apply(initial,requested==='en'||requested==='zh');
})();
