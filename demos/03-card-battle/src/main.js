import { mountPerfHud } from '../../../shared/perf-hud.js';
import { sound } from '../../../shared/sound.js';
import { buildStarterDeck } from './cards.js';

mountPerfHud({ engineLabel: 'Canvas 2D VFX · CSS 3D' });

const BOSS_INTENTS = [
  { label: '⚔️ 攻击 9', type: 'attack', dmg: 9 },
  { label: '🛡️ 护盾 8', type: 'shield', shield: 8 },
  { label: '☠️ 暗影连击 6×2', type: 'multi', dmg: 6, hits: 2 },
];

const vfxCanvas = document.getElementById('vfx-canvas');
const vfxCtx = vfxCanvas.getContext('2d');
const playerBox = document.getElementById('player-box');
const bossBox = document.getElementById('boss-box');
const handRowEl = document.getElementById('hand-row');
const logEl = document.getElementById('combat-log');
const turnBadgeEl = document.getElementById('turn-badge');
const playerHpFill = document.getElementById('player-hp-fill');
const playerHpText = document.getElementById('player-hp-text');
const playerShieldEl = document.getElementById('player-shield');
const energyPillEl = document.getElementById('energy-pill');
const bossHpFill = document.getElementById('boss-hp-fill');
const bossHpText = document.getElementById('boss-hp-text');
const bossShieldEl = document.getElementById('boss-shield');
const bossPoisonEl = document.getElementById('boss-poison');
const bossVulnEl = document.getElementById('boss-vuln');
const bossIntentEl = document.getElementById('boss-intent');
const drawCountEl = document.getElementById('draw-count');
const discardCountEl = document.getElementById('discard-count');
const allySelectEl = document.getElementById('ally-select');
const ultFillEl = document.getElementById('ult-fill');
const ultBtn = document.getElementById('btn-ult');
const endTurnBtn = document.getElementById('btn-end-turn');
const endModal = document.getElementById('end-modal');
const endKickerEl = document.getElementById('end-kicker');
const endTitleEl = document.getElementById('end-title');
const endDescEl = document.getElementById('end-desc');
const inviteModal = document.getElementById('invite-modal');
const inviteInput = document.getElementById('invite-url');
const toastEl = document.getElementById('toast');

let state = null;
const vfxParticles = [];
const vfxPopups = [];
const vfxBeams = [];
let toastTimer = 0;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function resizeVfxCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  vfxCanvas.width = window.innerWidth * dpr;
  vfxCanvas.height = window.innerHeight * dpr;
  vfxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeVfxCanvas);
resizeVfxCanvas();

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function spawnVfxBurst(x, y, color, count = 20) {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 2 + Math.random() * 5;
    vfxParticles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      r: 2.5 + Math.random() * 3.5,
      color,
      alpha: 1,
    });
  }
}

function spawnFloatingPopup(x, y, text, color) {
  vfxPopups.push({ x, y, text, color, vy: -1.4, alpha: 1 });
}

function spawnBeam(fromEl, toEl, color) {
  const a = centerOf(fromEl);
  const b = centerOf(toEl);
  vfxBeams.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, color, life: 1 });
}

function flashHit(el) {
  el.classList.add('hit-flash');
  setTimeout(() => el.classList.remove('hit-flash'), 160);
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawCards(count) {
  for (let i = 0; i < count; i += 1) {
    if (state.hand.length >= 7) break;
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.discardPile);
      state.discardPile = [];
    }
    const card = state.drawPile.pop();
    if (card) state.hand.push(card);
  }
}

function initBattle() {
  state = {
    turn: 1,
    over: false,
    busy: false,
    player: { hp: 35, maxHp: 35, shield: 0, energy: 3, maxEnergy: 3 },
    boss: { hp: 45, maxHp: 45, shield: 0, poison: 0, vuln: 0, intentIndex: 0 },
    ultCharge: 25,
    drawPile: shuffle(buildStarterDeck()),
    hand: [],
    discardPile: [],
    log: '牌局开启！你拥有 3 点能量，点击手牌出招。',
  };
  drawCards(5);
  endModal.classList.add('hidden');
  renderUI();
}

function applyDamageToBoss(rawDmg) {
  const mult = state.boss.vuln > 0 ? 1.5 : 1;
  let dmg = Math.round(rawDmg * mult);
  const absorbed = Math.min(state.boss.shield, dmg);
  state.boss.shield -= absorbed;
  dmg -= absorbed;
  state.boss.hp = Math.max(0, state.boss.hp - dmg);
  const pos = centerOf(bossBox);
  spawnVfxBurst(pos.x, pos.y, '#FB7185', 22);
  spawnFloatingPopup(pos.x, pos.y - 24, `-${dmg}${absorbed ? ` (格挡${absorbed})` : ''}`, '#FB7185');
  flashHit(bossBox);
}

function applyDamageToPlayer(rawDmg) {
  let dmg = rawDmg;
  const absorbed = Math.min(state.player.shield, dmg);
  state.player.shield -= absorbed;
  dmg -= absorbed;
  state.player.hp = Math.max(0, state.player.hp - dmg);
  const pos = centerOf(playerBox);
  spawnVfxBurst(pos.x, pos.y, '#F59E0B', 18);
  spawnFloatingPopup(pos.x, pos.y - 24, dmg > 0 ? `-${dmg}` : '格挡!', dmg > 0 ? '#FDA4AF' : '#67E8F9');
  if (dmg > 0) flashHit(playerBox);
}

function checkOutcome() {
  if (state.boss.hp <= 0) {
    state.over = true;
    endKickerEl.textContent = 'VICTORY';
    endTitleEl.textContent = '击败红桃女爵 · 胜利！';
    endDescEl.textContent = `你在第 ${state.turn} 回合终结了维多利亚，验证了卡牌策略与实时特效流畅度。`;
    endModal.classList.remove('hidden');
    sound.playWin();
    return true;
  }
  if (state.player.hp <= 0) {
    state.over = true;
    endKickerEl.textContent = 'DEFEAT';
    endTitleEl.textContent = '遗憾落败 · 再接再厉';
    endDescEl.textContent = '红桃女爵攻破了防线，调整出牌节奏再试一次！';
    endModal.classList.remove('hidden');
    sound.playFail();
    return true;
  }
  return false;
}

function playCard(uid) {
  if (state.over || state.busy) return;
  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return;
  const card = state.hand[idx];
  if (card.cost > state.player.energy) {
    showToast('能量不足！可点击「结束回合」回复能量');
    return;
  }

  state.player.energy -= card.cost;
  state.hand.splice(idx, 1);
  state.discardPile.push(card);
  state.ultCharge = Math.min(100, state.ultCharge + 25);

  const ef = card.effect;
  const pPos = centerOf(playerBox);
  const bPos = centerOf(bossBox);

  if (ef.damage) {
    spawnBeam(playerBox, bossBox, card.vfx === 'poison' ? '#10B981' : '#FB7185');
    applyDamageToBoss(ef.damage);
    sound.playHit();
  }
  if (ef.shield) {
    state.player.shield += ef.shield;
    spawnVfxBurst(pPos.x, pPos.y, '#06B6D4', 18);
    spawnFloatingPopup(pPos.x, pPos.y - 24, `+${ef.shield} 护盾`, '#67E8F9');
    sound.playShield();
  }
  if (ef.poison) {
    state.boss.poison += ef.poison;
    spawnVfxBurst(bPos.x, bPos.y, '#10B981', 16);
    spawnFloatingPopup(bPos.x + 28, bPos.y - 10, `+${ef.poison} 中毒`, '#6EE7B7');
  }
  if (ef.heal) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + ef.heal);
    spawnFloatingPopup(pPos.x, pPos.y - 40, `+${ef.heal} 生命`, '#34D399');
  }
  if (ef.vuln) {
    state.boss.vuln += ef.vuln;
  }
  if (ef.energy) {
    state.player.energy += ef.energy;
    sound.playCoin();
  }
  if (ef.draw) {
    drawCards(ef.draw);
  }

  state.log = `你打出了「${card.name}」：${card.desc}`;
  checkOutcome();
  renderUI();
}

function triggerUlt() {
  if (state.over || state.busy || state.ultCharge < 100) return;
  state.ultCharge = 0;
  const ally = allySelectEl.value;
  const pPos = centerOf(playerBox);
  if (ally === 'hacker') {
    spawnBeam(playerBox, bossBox, '#06B6D4');
    applyDamageToBoss(12);
    state.player.shield += 8;
    spawnFloatingPopup(pPos.x, pPos.y - 24, '+8 护盾', '#67E8F9');
    state.log = '协战大招「量子破译」：造成 12 伤并获得 8 护盾！';
  } else {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
    spawnVfxBurst(pPos.x, pPos.y, '#F59E0B', 24);
    applyDamageToBoss(8);
    state.log = '协战大招「黄金特调」：恢复 10 生命并造成 8 伤！';
  }
  sound.playWin();
  checkOutcome();
  renderUI();
}

function endTurn() {
  if (state.over || state.busy) return;
  state.busy = true;
  endTurnBtn.disabled = true;

  // Discard remaining hand
  while (state.hand.length) {
    state.discardPile.push(state.hand.pop());
  }

  // Boss poison tick
  if (state.boss.poison > 0) {
    const pDmg = state.boss.poison;
    state.boss.hp = Math.max(0, state.boss.hp - pDmg);
    state.boss.poison = Math.max(0, state.boss.poison - 1);
    const bPos = centerOf(bossBox);
    spawnVfxBurst(bPos.x, bPos.y, '#10B981', 16);
    spawnFloatingPopup(bPos.x, bPos.y - 28, `☠️ -${pDmg}`, '#6EE7B7');
  }

  if (checkOutcome()) {
    state.busy = false;
    renderUI();
    return;
  }

  setTimeout(() => {
    const intent = BOSS_INTENTS[state.boss.intentIndex];
    if (intent.type === 'attack') {
      spawnBeam(bossBox, playerBox, '#E11D48');
      applyDamageToPlayer(intent.dmg);
      sound.playHit();
      state.log = `红桃女爵发动攻击，造成 ${intent.dmg} 点伤害！`;
    } else if (intent.type === 'shield') {
      state.boss.shield += intent.shield;
      const bPos = centerOf(bossBox);
      spawnVfxBurst(bPos.x, bPos.y, '#06B6D4', 16);
      sound.playShield();
      state.log = `红桃女爵筑起玫瑰护盾，获得 ${intent.shield} 点护盾。`;
    } else if (intent.type === 'multi') {
      spawnBeam(bossBox, playerBox, '#E11D48');
      applyDamageToPlayer(intent.dmg);
      applyDamageToPlayer(intent.dmg);
      sound.playHit();
      state.log = `红桃女爵发动暗影连击，攻击 ${intent.dmg}×2！`;
    }

    if (state.boss.vuln > 0) state.boss.vuln -= 1;

    if (!checkOutcome()) {
      // Next player turn + ally passive
      state.turn += 1;
      state.player.energy = state.player.maxEnergy;
      state.player.shield = 0;
      const ally = allySelectEl.value;
      if (ally === 'hacker') {
        state.player.shield += 2;
      } else {
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 2);
      }
      state.boss.intentIndex = (state.boss.intentIndex + 1) % BOSS_INTENTS.length;
      drawCards(5);
    }

    state.busy = false;
    endTurnBtn.disabled = false;
    renderUI();
  }, 360);
}

function renderUI() {
  turnBadgeEl.textContent = `第 ${state.turn} 回合`;
  playerHpFill.style.width = `${(state.player.hp / state.player.maxHp) * 100}%`;
  playerHpText.textContent = `${state.player.hp} / ${state.player.maxHp} HP`;
  playerShieldEl.textContent = `🛡️ 护盾 ${state.player.shield}`;
  energyPillEl.textContent = `⚡ 能量 ${state.player.energy} / ${state.player.maxEnergy}`;

  bossHpFill.style.width = `${(state.boss.hp / state.boss.maxHp) * 100}%`;
  bossHpText.textContent = `${state.boss.hp} / ${state.boss.maxHp} HP`;
  bossShieldEl.textContent = `🛡️ 护盾 ${state.boss.shield}`;
  bossPoisonEl.textContent = `☠️ 中毒 ${state.boss.poison}`;
  bossVulnEl.textContent = `💥 脆弱 ${state.boss.vuln}`;
  bossIntentEl.textContent = `下回合意图：${BOSS_INTENTS[state.boss.intentIndex].label}`;

  ultFillEl.style.width = `${state.ultCharge}%`;
  ultBtn.disabled = state.ultCharge < 100 || state.over;
  ultBtn.textContent = state.ultCharge >= 100 ? '⚡ 释放协战大招!' : `协战充能 (${state.ultCharge}%)`;

  logEl.textContent = state.log;
  drawCountEl.textContent = String(state.drawPile.length);
  discardCountEl.textContent = String(state.discardPile.length);

  handRowEl.innerHTML = state.hand
    .map(
      (c) => `
    <button class="foil-card" data-uid="${c.uid}" ${c.cost > state.player.energy || state.over ? 'disabled' : ''}>
      <div class="card-head">
        <span class="card-cost">${c.cost}</span>
        <span class="card-type">${c.type}</span>
      </div>
      <div class="card-art">${c.art}</div>
      <div>
        <div class="card-name">${c.name}</div>
        <div class="card-desc">${c.desc}</div>
      </div>
    </button>
  `,
    )
    .join('');

  // Bind 3D tilt hover effect to cards
  handRowEl.querySelectorAll('.foil-card').forEach((cardEl) => {
    cardEl.addEventListener('pointermove', (e) => {
      const r = cardEl.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 14;
      const ry = (px - 0.5) * 16;
      cardEl.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      cardEl.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      cardEl.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      cardEl.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    });
    cardEl.addEventListener('pointerleave', () => {
      cardEl.style.setProperty('--rx', '0deg');
      cardEl.style.setProperty('--ry', '0deg');
    });
    cardEl.addEventListener('click', () => playCard(cardEl.dataset.uid));
  });
}

function renderVfxLoop() {
  vfxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (let i = vfxBeams.length - 1; i >= 0; i -= 1) {
    const b = vfxBeams[i];
    b.life -= 0.08;
    if (b.life <= 0) {
      vfxBeams.splice(i, 1);
      continue;
    }
    vfxCtx.save();
    vfxCtx.globalAlpha = b.life;
    vfxCtx.strokeStyle = b.color;
    vfxCtx.lineWidth = 6 * b.life;
    vfxCtx.beginPath();
    vfxCtx.moveTo(b.ax, b.ay);
    const cx = (b.ax + b.bx) / 2;
    const cy = Math.min(b.ay, b.by) - 70;
    vfxCtx.quadraticCurveTo(cx, cy, b.bx, b.by);
    vfxCtx.stroke();
    vfxCtx.restore();
  }

  for (let i = vfxParticles.length - 1; i >= 0; i -= 1) {
    const p = vfxParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.032;
    if (p.alpha <= 0) {
      vfxParticles.splice(i, 1);
      continue;
    }
    vfxCtx.save();
    vfxCtx.globalAlpha = p.alpha;
    vfxCtx.fillStyle = p.color;
    vfxCtx.beginPath();
    vfxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    vfxCtx.fill();
    vfxCtx.restore();
  }

  for (let i = vfxPopups.length - 1; i >= 0; i -= 1) {
    const pop = vfxPopups[i];
    pop.y += pop.vy;
    pop.alpha -= 0.02;
    if (pop.alpha <= 0) {
      vfxPopups.splice(i, 1);
      continue;
    }
    vfxCtx.save();
    vfxCtx.globalAlpha = pop.alpha;
    vfxCtx.font = 'bold 18px sans-serif';
    vfxCtx.textAlign = 'center';
    vfxCtx.fillStyle = pop.color;
    vfxCtx.fillText(pop.text, pop.x, pop.y);
    vfxCtx.restore();
  }

  requestAnimationFrame(renderVfxLoop);
}

function openInviteModal() {
  inviteInput.value = `${window.location.origin}${window.location.pathname}?room=DUEL-802`;
  inviteModal.classList.remove('hidden');
  sound.playClick();
}

endTurnBtn.addEventListener('click', endTurn);
ultBtn.addEventListener('click', triggerUlt);
document.getElementById('btn-reset').addEventListener('click', () => {
  sound.playClick();
  initBattle();
});
document.getElementById('btn-play-again').addEventListener('click', () => {
  sound.playClick();
  initBattle();
});
document.getElementById('btn-invite').addEventListener('click', openInviteModal);
document.getElementById('btn-end-invite').addEventListener('click', openInviteModal);
document.getElementById('btn-close-invite').addEventListener('click', () => inviteModal.classList.add('hidden'));
document.getElementById('btn-copy-invite').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(inviteInput.value);
  } catch {
    inviteInput.select();
  }
  sound.playCoin();
  showToast('约战房间链接已复制，发给好友即可开黑！');
});

initBattle();
requestAnimationFrame(renderVfxLoop);
