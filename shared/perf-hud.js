import { sound } from './sound.js';
import { h5api } from './platform-sdk.js';

/**
 * Mounts a sleek floating obsidian-gold telemetry pill displaying live FPS,
 * frame time, 3D rendering engine tag, audio mute toggle, and conditional back-to-hub link.
 * When embedded inside the 4399-style platform iframe, hides the duplicate DOM pill and
 * streams live FPS metrics up to the host toolbar via h5api.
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
  let fpsBadge = null;
  let muteBtn = null;

  if (!embedded) {
    hud = document.createElement('div');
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
      padding: '6px 12px',
      borderRadius: '999px',
      background: 'rgba(10, 14, 24, 0.72)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(251, 191, 36, 0.25)',
      color: '#F1F5F9',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      fontSize: '11px',
      lineHeight: '1',
      boxShadow: '0 8px 28px rgba(0, 0, 0, 0.42)',
      userSelect: 'none',
    });

    const inDemo = window.location.pathname.includes('/demos/');

    if (inDemo) {
      const backLink = document.createElement('a');
      backLink.href = backHref;
      backLink.textContent = '← 大厅';
      Object.assign(backLink.style, {
        color: '#FDE68A',
        textDecoration: 'none',
        fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif',
        fontWeight: '700',
        paddingRight: '8px',
        borderRight: '1px solid rgba(251, 191, 36, 0.22)',
      });
      backLink.addEventListener('mouseenter', () => {
        backLink.style.color = '#FFFBEB';
      });
      backLink.addEventListener('mouseleave', () => {
        backLink.style.color = '#FDE68A';
      });
      hud.appendChild(backLink);
    }

    fpsBadge = document.createElement('span');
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

    muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.title = '切换音效';
    muteBtn.textContent = sound.isMuted() ? '🔇' : '🔊';
    Object.assign(muteBtn.style, {
      background: 'rgba(255,255,255,0.08)',
      border: '1px solid rgba(255,255,255,0.14)',
      borderRadius: '999px',
      color: '#F8FAFC',
      cursor: 'pointer',
      fontSize: '11px',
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
  }

  h5api.onMuteChange = (muted) => {
    if (muteBtn) muteBtn.textContent = muted ? '🔇' : '🔊';
  };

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
    if (elapsed >= 500) {
      const fps = Math.round((frameCount * 1000) / elapsed);
      if (fpsBadge) {
        fpsBadge.textContent = `${fps} FPS · ${avgFrameMs.toFixed(1)}ms`;
        fpsBadge.style.color = fps >= 50 ? '#34D399' : fps >= 30 ? '#FBBF24' : '#F87171';
      }
      if (embedded) {
        h5api.reportMetrics({ fps, frameMs: avgFrameMs, engineLabel });
      }
      frameCount = 0;
      lastReport = now;
    }
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    if (hud) hud.remove();
  };
}
