(() => {
  'use strict';
  const KEY = 'comic-workshop-v1';
  const $ = id => document.getElementById(id);
  const blank = () => ({raw:'', draft:'', confirmed:false, stale:false});
  let state = {version:1, active:'character', character:blank(), story:blank()};
  let storageOK = true;
  let restored = false;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const data = JSON.parse(saved);
      if (data.version !== 1 || !['character','story'].includes(data.active)) throw Error('invalid');
      for (const key of ['character','story']) {
        const part = data[key];
        if (!part || typeof part.raw !== 'string' || typeof part.draft !== 'string' || part.raw.length > 2000 || part.draft.length > 6000 || typeof part.confirmed !== 'boolean' || typeof part.stale !== 'boolean') throw Error('invalid');
        if (!part.raw.trim() || !part.draft.trim() || part.stale) part.confirmed = false;
      }
      state = data;
      if (!state.character.confirmed) {state.active='character';state.story.confirmed=false;}
      restored=true;
    }
  } catch {storageOK=false;}
  const config = {
    character:{title:'先认识你的漫画主角',guide:'它可以是动物、机器人，也可以是从没出现过的奇妙伙伴。',label:'你的主角是什么样的？',placeholder:'比如：一只怕黑的小恐龙，戴着星星帽子，想成为夜空守护者……',confirm:'就用这个人物'},
    story:{title:'让主角开始一场冒险',guide:'它去了哪里？遇到了什么？你希望故事怎么结束？不用一次想完整。',label:'讲讲你心里的故事',placeholder:'比如：它发现月亮不见了，决定带着手电筒出发，沿路遇到了一群萤火虫……',confirm:'就用这个故事'}
  };
  function save() {
    try {localStorage.setItem(KEY, JSON.stringify(state)); storageOK=true; $('save-status').textContent='✓ 已自动保存到本机';}
    catch {storageOK=false; $('save-status').textContent='暂时无法保存，请下载备份，避免刷新丢失。';}
  }
  function invalidate(key, rawChange=false) {
    state[key].confirmed=false;
    if(rawChange && state[key].draft) state[key].stale=true;
    if(key==='character' && state.story.draft) {state.story.confirmed=false;state.story.stale=true;}
  }
  function status(key) {const p=state[key];return p.confirmed?'已确认 ✓':p.stale?'内容有变化 · 待核对':p.draft?'整理完成 · 待确认':p.raw?'灵感已保存':'等待你的灵感';}
  function refresh() {
    for(const key of ['character','story']) { $('nav-'+key).classList.toggle('active',key===state.active); $('nav-'+key).setAttribute('aria-current',key===state.active?'step':'false'); $('status-'+key).textContent=status(key); }
    $('nav-story').disabled=!state.character.confirmed;
    if(!state.character.confirmed) $('status-story').textContent='先确认你的主角';
    const p=state[state.active];
    $('count').textContent=p.raw.length+' / 2000';
    $('result').hidden=!p.draft;
    $('generate').disabled=!p.raw.trim();
    $('generate').textContent=p.draft?'✦ 重新整理（模拟 AI）':'✦ 帮我整理（模拟 AI）';
    $('confirm').disabled=!p.draft.trim() || !p.raw.trim() || p.confirmed;
    $('complete').hidden=!p.confirmed;
    $('complete').textContent=state.active==='character'?'✓ 主角准备好了！现在可以带它去冒险。':'✓ 两关创作完成！你的人物和故事已确认。可以下载备份，也可以随时回来修改。';
    $('next').hidden=state.active!=='character'||!p.confirmed;
    $('phase-raw').classList.toggle('current',!p.draft);
    $('phase-edit').classList.toggle('current',!!p.draft&&!p.confirmed);
    $('phase-confirm').classList.toggle('current',p.confirmed);
    if(p.stale) $('message').textContent='原始想法或人物有变化。旧稿已保留，请修改后重新确认，或重新整理。';
  }
  function render() {
    const key=state.active,c=config[key],p=state[key];
    $('chapter').textContent=key==='character'?'第一关 / 人物自由创作':'第二关 / 故事自由创作';
    $('title').textContent=c.title;$('guide').textContent=c.guide;$('raw-label').textContent=c.label;
    $('raw').placeholder=c.placeholder;$('raw').value=p.raw;$('draft').value=p.draft;$('confirm').textContent=c.confirm;
    $('character-context').hidden=key!=='story';$('character-context').textContent='本次故事的主角\n'+state.character.draft;
    $('message').textContent='';refresh();
  }
  function navigate(key) {if(key==='story'&&!state.character.confirmed)return; stop();state.active=key;save();render();}
  $('nav-character').onclick=()=>navigate('character');$('nav-story').onclick=()=>navigate('story');$('next').onclick=()=>{navigate('story');$('title').scrollIntoView({block:'start',behavior:'smooth'});};
  $('raw').oninput=e=>{state[state.active].raw=e.target.value;invalidate(state.active,true);$('message').textContent='';save();refresh();};
  $('draft').oninput=e=>{state[state.active].draft=e.target.value;invalidate(state.active);save();refresh();};
  $('generate').onclick=()=>{
    const p=state[state.active];if(!p.raw.trim())return;
    if(p.draft&&!window.confirm('重新整理会替换下面的创作稿。原始想法会保留，继续吗？'))return;
    invalidate(state.active);
    p.draft=state.active==='character'?`【人物创作提示词 · 模拟整理】\n\n我的原始设定：\n${p.raw.trim()}\n\n画面建议（可以修改）：\n以这个虚构人物为主角，清楚展现原始设定中的外形、服装和特别之处。使用明亮的儿童漫画风格，背景简洁。\n\n还想补充什么？\n可以写下它的性格、喜欢的东西或一个小愿望。未提到的特征由你决定。`:`【故事创作稿 · 模拟整理】\n\n我的故事想法：\n${p.raw.trim()}\n\n下面是帮助你继续写的提纲，不是 AI 已理解或自动写好的故事。请把问题改成你自己的故事：\n\n开始：主角在哪里，想做什么？\n\n遇到问题：发生了哪件意外的事情？\n\n想办法：主角做了什么，谁帮助了它？\n\n结果：最后怎么样了？主角有什么新的发现？`;
    p.stale=false;save();render();$('message').textContent='模拟整理完成：保留了你的原话，并加入可修改的写作建议。';$('draft').focus();
  };
  $('confirm').onclick=()=>{const p=state[state.active];if(!p.raw.trim()||!p.draft.trim())return;p.confirmed=true;p.stale=false;save();$('message').textContent='';refresh();};
  $('voice').onclick=()=>{$('voice-help').hidden=!$('voice-help').hidden;};
  function stop(){if('speechSynthesis' in window)window.speechSynthesis.cancel();}
  function speak(text){stop();if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){$('message').textContent='这个浏览器暂不支持朗读，可以阅读文字或试试系统朗读。';return;}const utterance=new SpeechSynthesisUtterance(text);utterance.lang='zh-CN';utterance.rate=.85;utterance.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))$('message').textContent='朗读未能播放，请检查设备音量及中文语音支持。';};window.speechSynthesis.speak(utterance);}
  $('read-guide').onclick=()=>speak(config[state.active].title+'。'+config[state.active].guide);
  $('read-draft').onclick=()=>speak(state[state.active].draft);$('stop').onclick=stop;
  window.addEventListener('pagehide',stop);
  $('export').onclick=()=>{const text=['AI 漫画工坊 · 本机创作备份','模拟 AI 体验版',...['character','story'].flatMap(k=>['\n'+(k==='character'?'人物':'故事')+' · '+status(k),'原始想法：',state[k].raw,'创作稿：',state[k].draft])].join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='我的漫画创作备份.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  $('clear').onclick=()=>{if(!window.confirm('清除当前浏览器中的人物、故事和进度？建议先下载备份。'))return;stop();try{localStorage.removeItem(KEY);}catch{}state={version:1,active:'character',character:blank(),story:blank()};save();render();};
  render();$('save-status').textContent=!storageOK?'无法读取草稿或草稿格式异常；新输入保存后会覆盖旧草稿。可先下载现有备份。':restored?'✓ 已恢复上次的创作与进度':'输入后会自动保存在当前浏览器';
})();
