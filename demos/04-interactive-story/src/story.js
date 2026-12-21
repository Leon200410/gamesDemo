import suwanUrl from '../../../shared/art/story-suwan.webp';
import luchenUrl from '../../../shared/art/story-luchen.webp';
import informantUrl from '../../../shared/art/story-informant.webp';

const PORTRAITS = {
  suwan: suwanUrl,
  luchen: luchenUrl,
  informant: informantUrl,
};

const keyedPortraitCache = new Map();

function keyPortraitIntoImg(url, imgEl) {
  if (keyedPortraitCache.has(url)) {
    imgEl.src = keyedPortraitCache.get(url);
    return;
  }
  const srcImg = new Image();
  srcImg.crossOrigin = 'anonymous';
  srcImg.onload = () => {
    const w = srcImg.naturalWidth || 512;
    const h = srcImg.naturalHeight || 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(srcImg, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const cx = w * 0.5;
    const cy = h * 0.45;
    for (let y = 0; y < h; y += 1) {
      const ny = (y - cy) / (h * 0.5);
      for (let x = 0; x < w; x += 1) {
        const idx = (y * w + x) * 4;
        const nx = (x - cx) / (w * 0.48);
        const radial = Math.hypot(nx, ny);
        const edgeFade = radial <= 0.56 ? 1 : radial >= 0.96 ? 0 : 1 - (radial - 0.56) / 0.4;
        const lum = d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
        // Key out pitch-black portrait studio backdrop while preserving dark coats inside silhouette
        const darkAlpha = lum < 20 ? Math.max(0, (lum - 5) / 15) : 1;
        const bottomFade = y > h * 0.85 ? Math.max(0, 1 - (y - h * 0.85) / (h * 0.15)) : 1;
        d[idx + 3] = Math.round(d[idx + 3] * edgeFade * darkAlpha * bottomFade);
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const outUrl = c.toDataURL('image/png');
    keyedPortraitCache.set(url, outUrl);
    if (imgEl.isConnected) imgEl.src = outUrl;
  };
  srcImg.src = url;
}

export function renderPortraitSVG(speakerId) {
  if (!speakerId || speakerId === 'narrator' || !PORTRAITS[speakerId]) return '';
  const url = PORTRAITS[speakerId];
  const cached = keyedPortraitCache.get(url);
  if (cached) {
    return `<img class="character-portrait" src="${cached}" alt="${speakerId}" />`;
  }
  const id = `portrait_${speakerId}_${Math.random().toString(36).slice(2, 7)}`;
  setTimeout(() => {
    const el = document.getElementById(id);
    if (el) keyPortraitIntoImg(url, el);
  }, 0);
  return `<img id="${id}" class="character-portrait" src="${url}" alt="${speakerId}" />`;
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
