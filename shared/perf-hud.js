import { sound } from './sound.js';
import { h5api } from './platform-sdk.js';

/**
 * Initializes h5api bridge and, when opened standalone outside the platform iframe,
 * renders a clean minimal floating control pill (back link + sound toggle only).
 */
export function mountPerfHud({
  engineLabel = 'Three.js PBR',
  backHref = '../../index.html',
  position = 'top-right',
} = {}) {
  h5api.init({ engineLabel });

  const existing = document.getElementById('games-demo-perf-hud');
  if (existing) existing.remove();

  const embedded = h5api.isEmbedded();
  let hud = null;
  let muteBtn = null;

  if (!embedded) {
    hud = document.createElement('div');
    hud.id = 'games-demo-perf-hud';

    const isTopLeft = position === 'top-left';
    Object.assign(hud.style, {
      position: 'fixed',
      top: 'calc(8px + env(safe-area-inset-top))',
      [isTopLeft ? 'left' : 'right']: '12px',
      zIndex: '9999',
      display: 'flex',
      alignItems: 'center',
      gap: '2px',
      padding: '0 8px',
      minHeight: '36px',
      borderRadius: '999px',
      background: 'rgba(10, 14, 24, 0.72)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(255, 255, 255, 0.16)',
      color: '#F1F5F9',
      fontFamily: '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
      fontSize: '12px',
      lineHeight: '1',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
      userSelect: 'none',
    });

    const inDemo = window.location.pathname.includes('/demos/');

    if (inDemo) {
      const backLink = document.createElement('a');
      backLink.href = backHref;
      backLink.textContent = '← 返回大厅';
      Object.assign(backLink.style, {
        display: 'inline-flex',
        alignItems: 'center',
        minHeight: '36px',
        color: '#F8FAFC',
        textDecoration: 'none',
        fontWeight: '700',
        padding: '0 10px 0 4px',
        borderRight: '1px solid rgba(255, 255, 255, 0.16)',
      });
      backLink.addEventListener('mouseenter', () => {
        backLink.style.color = '#00D9C5';
      });
      backLink.addEventListener('mouseleave', () => {
        backLink.style.color = '#F8FAFC';
      });
      hud.appendChild(backLink);
    }

    muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.title = '切换音效';
    muteBtn.textContent = sound.isMuted() ? '🔇' : '🔊';
    Object.assign(muteBtn.style, {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: '36px',
      minHeight: '36px',
      background: 'transparent',
      border: 'none',
      color: '#F8FAFC',
      cursor: 'pointer',
      fontSize: '14px',
      padding: '0 4px',
      lineHeight: '1',
    });
    muteBtn.addEventListener('click', () => {
      sound.setMuted(!sound.isMuted());
      muteBtn.textContent = sound.isMuted() ? '🔇' : '🔊';
      if (!sound.isMuted()) sound.playClick();
    });
    hud.appendChild(muteBtn);

    document.body.appendChild(hud);
  }

  h5api.onMuteChange = (muted) => {
    if (muteBtn) muteBtn.textContent = muted ? '🔇' : '🔊';
  };

  return () => {
    if (hud) hud.remove();
  };
}
