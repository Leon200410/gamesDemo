import { sound } from './sound.js';

/**
 * Mounts a compact floating telemetry HUD displaying live FPS, frame time,
 * rendering engine tag, audio mute toggle, and conditional back-to-hub link.
 */
export function mountPerfHud({
  engineLabel = 'Canvas 2D',
  backHref = '../../index.html',
  position = 'top-right',
} = {}) {
  const existing = document.getElementById('games-demo-perf-hud');
  if (existing) existing.remove();

  const hud = document.createElement('div');
  hud.id = 'games-demo-perf-hud';

  const isTopLeft = position === 'top-left';
  Object.assign(hud.style, {
    position: 'fixed',
    top: '12px',
    [isTopLeft ? 'left' : 'right']: '12px',
    zIndex: '9999',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 10px',
    borderRadius: '999px',
    background: 'rgba(12, 16, 26, 0.78)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    color: '#E5E7EB',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontSize: '12px',
    lineHeight: '1',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)',
    userSelect: 'none',
  });

  const inDemo = window.location.pathname.includes('/demos/');

  if (inDemo) {
    const backLink = document.createElement('a');
    backLink.href = backHref;
    backLink.textContent = '← 返回大厅';
    Object.assign(backLink.style, {
      color: '#93C5FD',
      textDecoration: 'none',
      fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif',
      fontWeight: '600',
      paddingRight: '8px',
      borderRight: '1px solid rgba(255,255,255,0.16)',
    });
    backLink.addEventListener('mouseenter', () => {
      backLink.style.color = '#DBEAFE';
    });
    backLink.addEventListener('mouseleave', () => {
      backLink.style.color = '#93C5FD';
    });
    hud.appendChild(backLink);
  }

  const fpsBadge = document.createElement('span');
  fpsBadge.textContent = '60 FPS · 16.7ms';
  fpsBadge.style.color = '#34D399';
  fpsBadge.style.fontWeight = '700';
  hud.appendChild(fpsBadge);

  const engineTag = document.createElement('span');
  engineTag.textContent = engineLabel;
  Object.assign(engineTag.style, {
    color: '#CBD5E1',
    paddingLeft: '8px',
    borderLeft: '1px solid rgba(255,255,255,0.16)',
  });
  hud.appendChild(engineTag);

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.title = '切换音效';
  muteBtn.textContent = sound.isMuted() ? '🔇' : '🔊';
  Object.assign(muteBtn.style, {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.14)',
    borderRadius: '999px',
    color: '#F8FAFC',
    cursor: 'pointer',
    fontSize: '12px',
    padding: '3px 7px',
    lineHeight: '1.1',
  });
  muteBtn.addEventListener('click', () => {
    sound.setMuted(!sound.isMuted());
    muteBtn.textContent = sound.isMuted() ? '🔇' : '🔊';
    if (!sound.isMuted()) sound.playClick();
  });
  hud.appendChild(muteBtn);

  document.body.appendChild(hud);

  let frameCount = 0;
  let lastReport = performance.now();
  let lastFrame = lastReport;
  let avgFrameMs = 16.67;
  let rafId = 0;

  function tick(now) {
    const dt = now - lastFrame;
    lastFrame = now;
    if (dt > 0 && dt < 200) {
      avgFrameMs = avgFrameMs * 0.9 + dt * 0.1;
    }
    frameCount += 1;
    const elapsed = now - lastReport;
    if (elapsed >= 400) {
      const fps = Math.round((frameCount * 1000) / elapsed);
      fpsBadge.textContent = `${fps} FPS · ${avgFrameMs.toFixed(1)}ms`;
      fpsBadge.style.color = fps >= 50 ? '#34D399' : fps >= 30 ? '#FBBF24' : '#F87171';
      frameCount = 0;
      lastReport = now;
    }
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    hud.remove();
  };
}
