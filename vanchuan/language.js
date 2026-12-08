(() => {
  'use strict';
  const copy={
    en:{
      'meta.description':'Vanchuan Design 梵川設計. Design, music and technology, brought together with purpose. Think. Create. Flow.',
      'meta.inkDescription':'Ink suspended in water. Touch gently, watch the current unfold.',
      'title.classic':'Vanchuan Design 梵川設計 — Think. Create. Flow.',
      'title.warm':'Ink / Water — Create Daily',
      'title.iridescent':'Ink / Water — Iridescent',
      'title.latte':'Coffee / Milk — Latte Art',
      'language.aria':'Switch to Traditional Chinese',
      'skip':'Skip to introduction',
      'main.label':'Vanchuan Design interactive introduction',
      'brand.aria':'Vanchuan Design 梵川設計 home',
      'nav.aria':'Main navigation',
      'nav.work':'Selected work','nav.studio':'The studio','nav.talk':'Let’s talk',
      'mobileControls.buttonAria':'Open style and sound options','mobileControls.title':'Style & sound','mobileControls.menuAria':'Style and sound options',
      'hero.eyebrow':'FROM ESSENCE INTO FLOW','hero.think':'Think.','hero.create':'Create.','hero.flow':'Flow.',
      'hero.description':'Design, music and technology,<br>brought together with purpose.',
      'hero.chinese':'Let ideas take shape and creativity keep flowing.',
      'hero.explore':'Explore our work','hero.approach':'Our approach',
      'hero.invitation':'Set ideas<br><em>in motion.</em>','hero.invitationAria':'Set the creative current in motion',
      'hero.caption1':'ROOTED IN ESSENCE.','hero.caption2':'DRIVEN BY IMAGINATION.',
      'footer.disciplines':'Explore our creative disciplines','footer.disciplineGroup':'Creative discipline',
      'discipline.brand':'Brand','discipline.design':'Design','discipline.music':'Music','discipline.technology':'Technology',
      'copy.brand':'Look beyond the surface. Find the essence.',
      'copy.design':'Turn imagination into form, rhythm and emotion.',
      'copy.music':'Find the rhythm. Make the experience resonate.',
      'copy.technology':'Connect creativity with practical, working solutions.',
      'palette.group':'Page style','palette.classic':'Classic','palette.warm':'Warm Ink','palette.iridescent':'Iridescent','palette.latte':'Latte Art',
      'sound.ariaOff':'Turn sound on','sound.ariaOn':'Turn sound off','sound.off':'Sound off','sound.on':'Sound on','sound.offUpper':'SOUND OFF','sound.onUpper':'SOUND ON',
      'reset.aria':'Restore the original creative current','reset.label':'Reset flow',
      'status.flowRestored':'The creative current has been restored.',
      'status.soundError':'Sound could not start. You can try again.',
      'status.currentError':'The artwork is visible. Reload to restart the interactive surface.',
      'dialog.studioLabel':'Studio notes','dialog.projectLabel':'Project introduction','dialog.closeStudio':'Close studio notes','dialog.closeProject':'Close project introduction','dialog.close':'Close',
      'studio.eyebrow':'THE STUDIO / 梵川設計','studio.title':'One vision.<br><em>Many expressions.</em>',
      'studio.lead':'Vanchuan brings together design, music, and technology to help brands establish their identity, create digital experiences, and streamline everyday work.',
      'studio.service1':'Branding & Visual Design','studio.service2':'Websites & Interactive Experiences','studio.service3':'Custom Systems & Integrations','studio.service4':'Music & Sound','studio.service5':'Character & IP Design',
      'studio.processTitle':'A clear process,<br>from idea to delivery.','studio.step1':'Discovery','studio.step2':'Scope & Quote','studio.step3':'Design & Development','studio.step4':'Review & Handover','studio.explore':'Explore Vanchuan',
      'project.eyebrow':'LET’S MAKE SOMETHING MEANINGFUL','project.title':'Bring your idea<br><em>to life.</em>',
      'project.lead':'Tell us where you are now, what you want to achieve, and your expected timeline and budget. If you haven’t settled on an approach, start with the problem you’re trying to solve.',
      'project.prompt1':'Your starting point.','project.prompt2':'The change you want to make.','project.prompt3':'Your timeline and budget.','project.continue':'Continue to Vanchuan','project.footnote':'Continue to the studio’s existing website to explore the work and project information.',
      'ink.mainLabel':'Ink and water interactive artwork','ink.titleAria':'Create Daily','ink.resetAria':'Reset the ink and water','ink.toolbar':'Artwork controls','ink.edition':'INK / WATER','ink.menuAria':'Open menu','ink.density':'INK','ink.densityAria':'Ink intensity','ink.about':'ABOUT',
      'ink.menuDialog':'Artwork menu','ink.closeMenu':'Close menu','ink.menuNav':'Artwork menu','ink.resume':'Return to the water.','ink.begin':'Begin again.','ink.aboutExperience':'About the experience.',
      'ink.aboutDialog':'About the ink and water artwork','ink.closeAbout':'Close about','ink.aboutTitle':'A moment,<br>in motion.',
      'ink.about1':'Touch the surface lightly. A pressure pulse sends ripples outward, bending light and stirring the ink. Drag slowly to introduce a local current. Let go and watch it settle.',
      'ink.about2':'Choose Warm Ink for soft daylight and black ink, Iridescent for a dark surface with cyan, violet, pink and gold oil-film colors, or Latte Art for flowing espresso and milk foam. Each style responds to your touch.',
      'ink.about3':'Use the ink slider to change the density, the corner symbol to restore the current palette, and sound to add a quiet water ambience.',
      'ink.aboutDetail':'An interactive study based on your selected ink artwork. The motion is a real-time two-dimensional approximation of water and dye.',
      'status.inkRestored':'The original ink composition has been restored.','status.warmSelected':'Warm black-ink palette selected.','status.iridescentSelected':'Iridescent oil-film palette selected.',
      'status.latteSelected':'Latte Art palette selected.',
      'status.paletteError':'One palette could not load. The available palette is shown.','status.imageError':'The image is still visible, but the interactive renderer could not start.',
      'status.audioError':'Audio could not start. You can try the sound button again.'
    },
    zh:{
      'meta.description':'梵川設計結合品牌、設計、音樂與科技，讓想法成形，讓創意持續流動。',
      'meta.inkDescription':'墨色在水中流動。輕觸水面，感受漣漪與墨色展開。',
      'title.classic':'梵川設計 — 思考。創造。流動。','title.warm':'墨與水 — 創作日常','title.iridescent':'墨與水 — 虹彩油膜','title.latte':'咖啡與奶泡 — 拉花',
      'language.aria':'切換為英文','skip':'跳至頁面介紹','main.label':'梵川設計互動介紹','brand.aria':'梵川設計首頁','nav.aria':'主選單',
      'nav.work':'精選作品','nav.studio':'關於梵川','nav.talk':'洽談合作',
      'mobileControls.buttonAria':'開啟風格與聲音選單','mobileControls.title':'風格與聲音','mobileControls.menuAria':'風格與聲音選單',
      'hero.eyebrow':'由本質，走向流動','hero.think':'思考。','hero.create':'創造。','hero.flow':'流動。',
      'hero.description':'讓設計、音樂與科技，<br>匯聚成有意義的體驗。','hero.chinese':'讓想法成形，讓創意持續流動。',
      'hero.explore':'探索作品','hero.approach':'我們的理念','hero.invitation':'讓想法<br><em>開始流動。</em>','hero.invitationAria':'讓創意開始流動',
      'hero.caption1':'扎根於本質。','hero.caption2':'驅動於想像。',
      'footer.disciplines':'探索創意領域','footer.disciplineGroup':'創意領域',
      'discipline.brand':'品牌','discipline.design':'設計','discipline.music':'音樂','discipline.technology':'科技',
      'copy.brand':'看見表象之外，找到真正的核心。','copy.design':'將想像轉化為形式、節奏與情感。','copy.music':'尋找節奏，讓體驗留下共鳴。','copy.technology':'連結創意與實用、可行的解決方案。',
      'palette.group':'頁面風格','palette.classic':'經典','palette.warm':'暖墨','palette.iridescent':'虹彩','palette.latte':'咖啡拉花',
      'sound.ariaOff':'開啟聲音','sound.ariaOn':'關閉聲音','sound.off':'聲音關閉','sound.on':'聲音開啟','sound.offUpper':'聲音關閉','sound.onUpper':'聲音開啟',
      'reset.aria':'還原創意流動','reset.label':'重設流動','status.flowRestored':'已還原創意流動。','status.soundError':'聲音無法播放，請再試一次。','status.currentError':'畫面仍可顯示；重新載入即可重啟互動效果。',
      'dialog.studioLabel':'工作室介紹','dialog.projectLabel':'合作洽談介紹','dialog.closeStudio':'關閉工作室介紹','dialog.closeProject':'關閉合作洽談介紹','dialog.close':'關閉',
      'studio.eyebrow':'梵川設計 / 工作室','studio.title':'同一個願景，<br><em>多元的表達。</em>',
      'studio.lead':'梵川整合設計、音樂與科技，協助品牌建立識別、打造數位體驗，並讓日常工作流程更順暢。',
      'studio.service1':'品牌識別與視覺設計','studio.service2':'網站與互動體驗','studio.service3':'客製系統與整合','studio.service4':'音樂與聲音','studio.service5':'角色與 IP 設計',
      'studio.processTitle':'從想法到交付，<br>每一步都清晰。','studio.step1':'需求探索','studio.step2':'範圍與報價','studio.step3':'設計與開發','studio.step4':'檢視與交付','studio.explore':'探索梵川作品',
      'project.eyebrow':'一起創造有意義的事','project.title':'讓你的想法<br><em>成為真實。</em>',
      'project.lead':'告訴我們你目前的狀況、希望達成的目標，以及預計時程與預算。如果還沒有確定做法，可以先從你想解決的問題開始。',
      'project.prompt1':'目前的起點','project.prompt2':'期待帶來的改變','project.prompt3':'預計時程與預算','project.continue':'前往梵川洽談','project.footnote':'接著前往梵川工作室網站，了解作品與合作資訊。',
      'ink.mainLabel':'墨與水互動作品','ink.titleAria':'創作日常','ink.resetAria':'重設墨與水','ink.toolbar':'作品控制項','ink.edition':'墨 / 水','ink.menuAria':'開啟選單','ink.density':'墨水','ink.densityAria':'墨色濃度','ink.about':'關於',
      'ink.menuDialog':'作品選單','ink.closeMenu':'關閉選單','ink.menuNav':'作品選單','ink.resume':'回到水面。','ink.begin':'重新開始。','ink.aboutExperience':'關於這段體驗。',
      'ink.aboutDialog':'關於墨與水互動作品','ink.closeAbout':'關閉介紹','ink.aboutTitle':'讓一刻，<br>持續流動。',
      'ink.about1':'輕觸水面，壓力脈衝會向外擴散，折射光線並攪動墨色。緩慢拖曳可帶出局部水流；放開手後，靜看墨色逐漸平復。',
      'ink.about2':'暖墨呈現柔和日光與黑墨；虹彩以青、紫、粉紅與金色油膜流動於深色水面；咖啡拉花則呈現濃縮咖啡與奶泡交織的紋理。三種風格都能隨觸碰產生變化。',
      'ink.about3':'使用墨量滑桿調整墨色濃度，點擊角落圖示還原目前配色，開啟聲音則能聽見安靜的水聲氛圍。',
      'ink.aboutDetail':'這是依據所選油墨作品創作的互動體驗，以即時二維模擬呈現水與染料的流動。',
      'status.inkRestored':'已還原原始墨色構圖。','status.warmSelected':'已選擇暖墨配色。','status.iridescentSelected':'已選擇虹彩油膜配色。','status.latteSelected':'已選擇咖啡拉花風格。',
      'status.paletteError':'部分配色無法載入，目前顯示可用配色。','status.imageError':'背景仍可顯示，但互動效果無法啟動。','status.audioError':'聲音無法播放，請再試一次。'
    }
  };
  let language='en';
  const text=key=>copy[language][key]??copy.en[key]??key;
  window.vanchuanI18n=text;
  function pageTitle(){
    if(document.body.dataset.page==='ink')return text(document.body.dataset.palette==='iridescent'?'title.iridescent':document.body.dataset.palette==='latte'?'title.latte':'title.warm');
    return text('title.classic');
  }
  function apply(next,persist=true){
    language=next==='zh'?'zh':'en';
    document.documentElement.lang=language==='zh'?'zh-Hant':'en';
    document.documentElement.dataset.language=language;
    for(const element of document.querySelectorAll('[data-i18n]'))element.textContent=text(element.dataset.i18n);
    for(const element of document.querySelectorAll('[data-i18n-html]'))element.innerHTML=text(element.dataset.i18nHtml);
    for(const element of document.querySelectorAll('[data-i18n-aria]'))element.setAttribute('aria-label',text(element.dataset.i18nAria));
    for(const element of document.querySelectorAll('[data-i18n-content]'))element.setAttribute('content',text(element.dataset.i18nContent));
    const toggle=document.getElementById('language-toggle');
    if(toggle){toggle.textContent=language==='en'?'中文':'EN';toggle.setAttribute('aria-label',text('language.aria'));toggle.title=text('language.aria');}
    document.title=pageTitle();
    if(persist)try{localStorage.setItem('vanchuan-language',language);}catch{}
    if(persist){const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);}
    window.dispatchEvent(new CustomEvent('vanchuan:languagechange',{detail:{language}}));
  }
  let initial='zh';
  try{const saved=localStorage.getItem('vanchuan-language');if(saved==='en'||saved==='zh')initial=saved;}catch{}
  const queryLanguage=new URLSearchParams(location.search).get('lang');
  if(queryLanguage==='en'||queryLanguage==='zh')initial=queryLanguage;
  document.getElementById('language-toggle')?.addEventListener('click',()=>apply(language==='en'?'zh':'en'));
  apply(initial,queryLanguage==='en'||queryLanguage==='zh');
})();
