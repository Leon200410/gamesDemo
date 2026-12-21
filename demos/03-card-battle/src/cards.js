import artAttack from '../../../shared/art/card-attack.webp';
import artDefense from '../../../shared/art/card-defense.webp';
import artPoison from '../../../shared/art/card-poison.webp';
import artArcane from '../../../shared/art/card-arcane.webp';

export const CARD_POOL = [
  {
    id: 'crimson_slash',
    name: '绯红斩击',
    cost: 1,
    type: '攻击',
    artUrl: artAttack,
    vfx: 'slash',
    desc: '造成 7 点伤害。',
    effect: { damage: 7 },
  },
  {
    id: 'crystal_wall',
    name: '晶盾壁垒',
    cost: 1,
    type: '防御',
    artUrl: artDefense,
    vfx: 'shield',
    desc: '获得 7 点护盾。',
    effect: { shield: 7 },
  },
  {
    id: 'venom_mist',
    name: '剧毒魅影',
    cost: 1,
    type: '诡计',
    artUrl: artPoison,
    vfx: 'poison',
    desc: '造成 4 伤并施加 3 中毒。',
    effect: { damage: 4, poison: 3 },
  },
  {
    id: 'blood_pact',
    name: '嗜血契约',
    cost: 2,
    type: '攻击',
    artUrl: artAttack,
    vfx: 'slash',
    desc: '造成 10 伤并回 4 血。',
    effect: { damage: 10, heal: 4 },
  },
  {
    id: 'insight',
    name: '灵感洞察',
    cost: 1,
    type: '策略',
    artUrl: artArcane,
    vfx: 'buff',
    desc: '抽 2 张牌并 +1 能量。',
    effect: { draw: 2, energy: 1 },
  },
  {
    id: 'breaker',
    name: '破甲重击',
    cost: 2,
    type: '重击',
    artUrl: artAttack,
    vfx: 'slash',
    desc: '造成 14 点高额伤害。',
    effect: { damage: 14 },
  },
  {
    id: 'parry',
    name: '战术格挡',
    cost: 0,
    type: '防御',
    artUrl: artDefense,
    vfx: 'shield',
    desc: '0 费获得 4 点护盾。',
    effect: { shield: 4 },
  },
  {
    id: 'neon_storm',
    name: '霓虹风暴',
    cost: 2,
    type: '控场',
    artUrl: artArcane,
    vfx: 'slash',
    desc: '8 伤并使敌脆弱 2 回合。',
    effect: { damage: 8, vuln: 2 },
  },
];

export function buildStarterDeck() {
  const recipe = [
    'crimson_slash',
    'crimson_slash',
    'crimson_slash',
    'crystal_wall',
    'crystal_wall',
    'venom_mist',
    'venom_mist',
    'blood_pact',
    'insight',
    'breaker',
    'parry',
    'neon_storm',
  ];
  return recipe.map((id, idx) => {
    const base = CARD_POOL.find((c) => c.id === id);
    return { ...base, uid: `${id}_${idx}` };
  });
}
