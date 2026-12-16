export function renderPortraitSVG(speakerId, expression = 'neutral') {
  if (!speakerId || speakerId === 'narrator') return '';

  const themes = {
    suwan: { hair: '#2A183B', coat: '#7E1D47', accent: '#F59E0B', skin: '#FFE3D6' },
    luchen: { hair: '#1E293B', coat: '#1E3A5F', accent: '#38BDF8', skin: '#F5D6C6' },
    informant: { hair: '#0F172A', coat: '#27272A', accent: '#F43F5E', skin: '#D4D4D8' },
  };
  const t = themes[speakerId] || themes.suwan;
  const eyeY = expression === 'tense' ? 92 : 95;
  const mouthPath =
    expression === 'smile'
      ? 'M 90 120 Q 100 128 110 120'
      : expression === 'tense'
        ? 'M 92 124 L 108 122'
        : 'M 92 122 Q 100 124 108 122';

  return `
    <svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="coatGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${t.coat}"/>
          <stop offset="100%" stop-color="#0B1220"/>
        </linearGradient>
      </defs>
      <!-- Shoulders / Trenchcoat -->
      <path d="M 30 238 L 48 158 Q 100 142 152 158 L 170 238 Z" fill="url(#coatGrad)" stroke="${t.accent}" stroke-width="2"/>
      <path d="M 80 156 L 100 198 L 120 156" fill="none" stroke="${t.accent}" stroke-width="2.5"/>
      <!-- Back Hair -->
      <rect x="54" y="42" width="92" height="106" rx="38" fill="${t.hair}"/>
      <!-- Neck & Face -->
      <rect x="86" y="128" width="28" height="30" rx="10" fill="${t.skin}"/>
      <circle cx="100" cy="95" r="38" fill="${t.skin}"/>
      <!-- Hair Bangs -->
      <path d="M 60 88 Q 74 44 102 44 Q 132 44 140 88 Q 118 68 100 78 Q 82 68 60 88 Z" fill="${t.hair}"/>
      <!-- Eyes -->
      <circle cx="85" cy="${eyeY}" r="4.2" fill="#0F172A"/>
      <circle cx="115" cy="${eyeY}" r="4.2" fill="#0F172A"/>
      <circle cx="86.5" cy="${eyeY - 1.5}" r="1.4" fill="#FFFFFF"/>
      <circle cx="116.5" cy="${eyeY - 1.5}" r="1.4" fill="#FFFFFF"/>
      <!-- Mouth -->
      <path d="${mouthPath}" fill="none" stroke="#9F1239" stroke-width="2.4" stroke-linecap="round"/>
    </svg>
  `;
}

export const STORY_NODES = {
  start: {
    id: 'start',
    chapter: '序章 · 雨夜站台',
    speaker: '旁白',
    speakerId: 'narrator',
    mood: 'calm',
    text: '零点四十分，暴雨敲打着 404 次午夜列车的车窗。你手里只剩半张烫金车票，而对面座位上的红丝绒裙女人正用指尖轻叩高脚杯。',
    next: 'meet_suwan',
  },
  meet_suwan: {
    id: 'meet_suwan',
    chapter: '第一章 · 琥珀香水',
    speaker: '苏晚（神秘调香师）',
    speakerId: 'suwan',
    expression: 'smile',
    mood: 'mystery',
    text: '“别紧张，这趟列车只载有秘密的人。你身上有硝烟味，也有……我上周刚失窃的那瓶「夜莺」香精。”',
    choices: [
      {
        label: '坦诚相告：出示半张车票，试探她的来意',
        tag: '+10 心动',
        delta: { affection: 10, sanity: 5 },
        next: 'suwan_trust',
      },
      {
        label: '保持戒备：反问她为何知道车票编号',
        tag: '+10 理智',
        delta: { sanity: 10 },
        next: 'luchen_enter',
      },
    ],
  },
  suwan_trust: {
    id: 'suwan_trust',
    chapter: '第一章 · 暗香试探',
    speaker: '苏晚（神秘调香师）',
    speakerId: 'suwan',
    expression: 'neutral',
    mood: 'mystery',
    text: '她轻笑一声，往你掌心塞了一枚铜钥匙：“看来我们都在找同一个失踪的乘客。三分钟后乘务长会巡查，跟紧我。”',
    next: 'luchen_enter',
  },
  luchen_enter: {
    id: 'luchen_enter',
    chapter: '第二章 · 车厢盘查',
    speaker: '陆沉（列车调查官）',
    speakerId: 'luchen',
    expression: 'tense',
    mood: 'tension',
    text: '车门猛然滑开，风衣湿透的调查官站在走廊灯光下：“十分钟前，三号餐车发生了信号劫持。你们谁能解释这枚加密存储卡？”',
    next: 'timed_crisis',
  },
  timed_crisis: {
    id: 'timed_crisis',
    chapter: '第二章 · 10秒危局',
    speaker: '匿名线人「K」（无线电）',
    speakerId: 'informant',
    expression: 'tense',
    mood: 'tension',
    timedSeconds: 10,
    timeoutNext: 'hesitate_branch',
    text: '耳机里突然传来加密低语：“列车长室的保险柜即将在 10 秒后自毁！立刻决定站队，否则我们都会被困在迷雾里！”',
    choices: [
      {
        label: '拉住苏晚冲向尾部连接门',
        tag: '+15 心动 / -10 理智',
        delta: { affection: 15, sanity: -10 },
        next: 'corridor_escape',
      },
      {
        label: '与陆沉交换暗号，合力封锁餐车信号',
        tag: '+15 理智',
        delta: { sanity: 15 },
        next: 'vault_confront',
      },
      {
        label: '【隐藏线索】启用第四节车厢备用密码',
        tag: '需好友助力/隐藏线索',
        requiresClue: true,
        delta: { sanity: 10, affection: 10 },
        next: 'ending_hidden',
      },
    ],
  },
  hesitate_branch: {
    id: 'hesitate_branch',
    chapter: '分支 · 错失良机',
    speaker: '旁白',
    speakerId: 'narrator',
    mood: 'tension',
    text: '倒计时归零，刺耳的警报声吞没了车厢！信号彻底中断，列车驶入一条未标注在地图上的漆黑隧道。',
    next: 'ending_lost',
  },
  corridor_escape: {
    id: 'corridor_escape',
    chapter: '第三章 · 雨夜天台车厢',
    speaker: '苏晚（神秘调香师）',
    speakerId: 'suwan',
    expression: 'smile',
    mood: 'dawn',
    text: '“你居然敢把所有筹码押在一个刚见面的人身上。”暴雨打湿她的长发，她却笑着把另一半车票拼进你的掌心。',
    choices: [
      {
        label: '跳车跃入海岸线公路，放弃追查真相',
        tag: '浪漫结局',
        next: 'ending_romance',
      },
      {
        label: '拉下紧急制动阀，与她一起面对追兵',
        tag: '真相结局',
        next: 'vault_confront',
      },
    ],
  },
  vault_confront: {
    id: 'vault_confront',
    chapter: '终章 · 黎明前夕',
    speaker: '陆沉（列车调查官）',
    speakerId: 'luchen',
    expression: 'neutral',
    mood: 'dawn',
    text: '保险柜弹开，里面并不是失窃香精，而是五年前那场商业悬案的全部底片。雨停了，天边透出微弱的晨光。',
    next: 'ending_truth',
  },
  ending_truth: {
    id: 'ending_truth',
    isEnding: true,
    endingTitle: '结局一 · 真相破晓',
    chapter: '终章 · 黎明抵站',
    speaker: '旁白',
    speakerId: 'narrator',
    mood: 'dawn',
    text: '第一缕晨光照进 404 次列车。陆沉收起证物袋，苏晚在站台出口朝你举杯致意——所有迷雾在天亮时水落石出。',
  },
  ending_romance: {
    id: 'ending_romance',
    isEnding: true,
    endingTitle: '结局二 · 雾夜私奔',
    chapter: '终章 · 海岸公路',
    speaker: '苏晚（神秘调香师）',
    speakerId: 'suwan',
    expression: 'smile',
    mood: 'dawn',
    text: '你们在下一站钟声响起前跃下列车。海风吹散了硝烟味，只留下她袖口那抹淡淡的琥珀余香。',
  },
  ending_lost: {
    id: 'ending_lost',
    isEnding: true,
    endingTitle: '结局三 · 迷途失联',
    chapter: '终章 · 无尽隧道',
    speaker: '匿名线人「K」',
    speakerId: 'informant',
    expression: 'tense',
    mood: 'tension',
    text: '犹豫耗尽了最后十秒，列车表盘永远停在了 00:40。或许在下一次循环，你会做出更果断的选择。',
  },
  ending_hidden: {
    id: 'ending_hidden',
    isEnding: true,
    endingTitle: '隐藏结局 · 第四节车厢',
    chapter: '真结局 · 幕后执棋者',
    speaker: '苏晚 & 陆沉',
    speakerId: 'suwan',
    expression: 'smile',
    mood: 'dawn',
    text: '凭借好友助力解锁的隐藏密码，你打开了不存在于车票上的第四节车厢——原来调查官与调香师早已联手，而你才是整场行动的最终见证人。',
  },
};
