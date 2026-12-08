// Neon Harbor Pinball — the renderer: the neon harbor table, the ball
// with its trail, the flippers, the lamps, the side scoreboard, the
// banners and the title / pause / game-over screens. Everything is
// drawn with canvas paths; there are no image assets.
import { VIEW_W, VIEW_H, COLORS, PLUNGER, FLIPPER, TABLE } from './config.js';
import { flipperTip } from './physics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowText(ctx, text, x, y, font, color, align = 'center') {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(time) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#0a1128');
    g.addColorStop(0.55, '#070d1d');
    g.addColorStop(1, '#050914');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Drifting stars over the harbor sky.
    ctx.save();
    for (let i = 0; i < 40; i++) {
      const x = (i * 173) % VIEW_W;
      const y = (i * 97) % 260;
      const tw = 0.35 + 0.3 * Math.sin(time * 1.3 + i * 2.1);
      ctx.globalAlpha = Math.max(0.05, tw);
      ctx.fillStyle = '#bfe9ff';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
  }

  function drawPlayfield(time) {
    // Table body.
    const g = ctx.createRadialGradient(520, 380, 60, 520, 400, 620);
    g.addColorStop(0, '#10315c');
    g.addColorStop(0.6, '#0a1e3d');
    g.addColorStop(1, '#071426');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(1000, 120);
    ctx.lineTo(960, 70);
    ctx.lineTo(900, 45);
    ctx.lineTo(760, 35);
    ctx.lineTo(640, 30);
    ctx.lineTo(520, 28);
    ctx.lineTo(400, 30);
    ctx.lineTo(280, 45);
    ctx.lineTo(170, 75);
    ctx.lineTo(110, 105);
    ctx.lineTo(40, 140);
    ctx.lineTo(40, 770);
    ctx.lineTo(495, 792);
    ctx.lineTo(545, 792);
    ctx.lineTo(1000, 770);
    ctx.lineTo(1000, 120);
    ctx.closePath();
    ctx.fill();

    // Faint harbor waves across the lower table.
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 226, 255, 0.07)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let x = 60; x <= 920; x += 12) {
        const y = 640 + r * 22 + Math.sin(x / 55 + r * 1.7) * 7;
        if (x === 60) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Neon frame around the table.
    ctx.save();
    ctx.strokeStyle = COLORS.wall;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(1000, 120);
    ctx.lineTo(960, 70);
    ctx.lineTo(900, 45);
    ctx.lineTo(760, 35);
    ctx.lineTo(640, 30);
    ctx.lineTo(520, 28);
    ctx.lineTo(400, 30);
    ctx.lineTo(280, 45);
    ctx.lineTo(170, 75);
    ctx.lineTo(110, 105);
    ctx.lineTo(40, 140);
    ctx.lineTo(40, 770);
    ctx.lineTo(495, 792);
    ctx.moveTo(545, 792);
    ctx.lineTo(1000, 770);
    ctx.lineTo(1000, 120);
    ctx.stroke();
    ctx.restore();

    // Plunger lane divider.
    ctx.save();
    ctx.strokeStyle = COLORS.wallDim;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(930, 140);
    ctx.lineTo(930, 600);
    ctx.stroke();
    ctx.restore();

    // Table name under the arch.
    glowText(ctx, 'NEON HARBOR', 520, 72, 'bold 26px system-ui, sans-serif', 'rgba(45,226,255,0.85)');
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('· PINBALL ·', 520, 96);
    ctx.restore();
  }

  function drawRamp(time) {
    // The ramp channel: purple neon rails up the left side.
    const rails = [
      [[180, 560], [168, 470], [160, 380], [156, 290], [158, 210], [160, 170]],
      [[250, 560], [240, 470], [234, 380], [232, 300], [230, 250]],
    ];
    ctx.save();
    ctx.strokeStyle = COLORS.ramp;
    ctx.lineWidth = 4;
    ctx.shadowColor = COLORS.ramp;
    ctx.shadowBlur = 10;
    for (const rail of rails) {
      ctx.beginPath();
      ctx.moveTo(rail[0][0], rail[0][1]);
      for (let i = 1; i < rail.length; i++) ctx.lineTo(rail[i][0], rail[i][1]);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(160, 170);
    ctx.lineTo(230, 170);
    ctx.stroke();
    ctx.restore();
    glowText(ctx, 'RAMP', 205, 250, 'bold 13px system-ui, sans-serif', 'rgba(124,92,255,0.9)');
  }

  function drawBumpers(table, time) {
    for (const b of table.bumpers) {
      const flash = b.flash;
      ctx.save();
      // Glow ring.
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
      ctx.fillStyle = flash > 0 ? 'rgba(255,46,136,0.45)' : 'rgba(255,46,136,0.12)';
      ctx.fill();
      // Body.
      const g = ctx.createRadialGradient(b.x - 10, b.y - 12, 4, b.x, b.y, b.r);
      g.addColorStop(0, '#ffd7ea');
      g.addColorStop(0.45, COLORS.bumper);
      g.addColorStop(1, '#8f0f4d');
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.bumperRing;
      ctx.shadowColor = COLORS.bumper;
      ctx.shadowBlur = flash > 0 ? 22 : 8;
      ctx.stroke();
      // Cap.
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = flash > 0 ? '#ffffff' : '#ffd7ea';
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ff9ec4';
      ctx.fillText('100', b.x, b.y + b.r + 14);
      ctx.restore();
    }
  }

  function drawSlings(table) {
    for (const s of table.slings) {
      const p = s.points;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      ctx.lineTo(p[1][0], p[1][1]);
      ctx.lineTo(p[2][0], p[2][1]);
      ctx.closePath();
      ctx.fillStyle = s.flash > 0 ? '#ffe9b0' : '#3a2a08';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.sling;
      ctx.shadowColor = COLORS.sling;
      ctx.shadowBlur = s.flash > 0 ? 18 : 7;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTargets(table) {
    for (const t of table.targets) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(t.x - 22, t.y - 6, 44, 12);
      ctx.fillStyle = t.lit ? '#fff3a0' : '#4d3d05';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.target;
      ctx.shadowColor = COLORS.target;
      ctx.shadowBlur = t.lit ? 16 : 5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('TARGETS · ALL THREE = 1000', 520, 428);
    ctx.restore();
  }

  function drawRollovers(table, time) {
    for (const r of table.rollovers) {
      const pulse = r.lit ? 0.75 + 0.25 * Math.sin(time * 6) : 0.12;
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r + 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(45,226,255,${pulse * 0.5})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.fillStyle = r.lit ? '#0d3a4d' : '#081826';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = r.lit ? COLORS.cyan : '#2a5a75';
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = r.lit ? 14 : 4;
      ctx.stroke();
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = r.lit ? '#aef4ff' : '#4d7a94';
      ctx.fillText(r.letter, r.x, r.y + 1);
      ctx.restore();
    }
    for (const r of table.inlanes) {
      const pulse = r.lit ? 0.75 + 0.25 * Math.sin(time * 6) : 0.12;
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r + 4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,176,32,${pulse * 0.5})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.fillStyle = r.lit ? '#4d3205' : '#14100a';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = r.lit ? COLORS.amber : '#6b5320';
      ctx.shadowColor = COLORS.amber;
      ctx.shadowBlur = r.lit ? 14 : 4;
      ctx.stroke();
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = r.lit ? '#ffe1a0' : '#8a6d33';
      ctx.fillText(r.letter, r.x, r.y + 1);
      ctx.restore();
    }
  }

  function drawFlippers(flippers, tilted) {
    for (const f of flippers) {
      const tip = flipperTip(f);
      const angle = Math.atan2(tip.y - f.py, tip.x - f.px);
      ctx.save();
      ctx.translate(f.px, f.py);
      ctx.rotate(angle);
      // The capsule always runs along local +x: `angle` already points
      // at the tip, so no mirroring is needed (or wanted) here.
      ctx.beginPath();
      ctx.roundRect(0, -FLIPPER.radius, FLIPPER.length, FLIPPER.radius * 2, FLIPPER.radius);
      ctx.fillStyle = tilted ? '#5a6478' : '#f5f7ff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = tilted ? '#3a4356' : COLORS.cyan;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = tilted ? 0 : 10;
      ctx.stroke();
      // Rubber tip.
      ctx.beginPath();
      ctx.arc(FLIPPER.length, 0, FLIPPER.radius * 0.82, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.bumper;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBall(ball) {
    // Motion trail.
    for (let i = 0; i < ball.trail.length; i++) {
      const p = ball.trail[i];
      ctx.save();
      ctx.globalAlpha = (i / ball.trail.length) * 0.25;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ball.r * (0.5 + (i / ball.trail.length) * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = '#9fd8ff';
      ctx.fill();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(
      ball.x - 4, ball.y - 5, 1, ball.x, ball.y, ball.r + 1,
    );
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, COLORS.ball);
    g.addColorStop(1, COLORS.ballShade);
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#dfe9ff';
    ctx.shadowColor = '#bfe9ff';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }

  function drawPlunger(state) {
    const { x, restY } = { x: PLUNGER.ballX, restY: PLUNGER.restY };
    // Spring at the lane's foot.
    ctx.save();
    ctx.strokeStyle = '#8fa8c9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const coils = 5;
    for (let i = 0; i <= coils * 2; i++) {
      const yy = 772 - i * 2.2;
      const xx = x + (i % 2 === 0 ? -7 : 7);
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();
    // Charge meter.
    if (state.plunger.charging) {
      const h = 120 * state.plunger.charge;
      ctx.save();
      ctx.beginPath();
      ctx.rect(1012, 700 - h, 10, h);
      ctx.fillStyle = state.plunger.charge > 0.85 ? COLORS.red : COLORS.green;
      ctx.shadowColor = COLORS.green;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('HOLD SPACE', 965, 700);
    ctx.fillText('TO LAUNCH', 965, 716);
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBanner(rules) {
    if (!rules.banner) return;
    const a = Math.min(1, rules.bannerTimer * 2);
    ctx.save();
    ctx.globalAlpha = a;
    const scale = 1 + (1 - Math.min(1, rules.bannerTimer)) * 0.08;
    ctx.translate(520, 330);
    ctx.scale(scale, scale);
    glowText(ctx, rules.banner.text, 0, 0, 'bold 54px system-ui, sans-serif', COLORS.amber);
    if (rules.banner.sub) {
      glowText(ctx, rules.banner.sub, 0, 44, 'bold 20px system-ui, sans-serif', COLORS.cyan);
    }
    ctx.restore();
  }

  function lampRow(y, label, lit, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(1064, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = lit ? color : '#16283f';
    ctx.shadowColor = color;
    ctx.shadowBlur = lit ? 12 : 0;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = lit ? color : '#2a4a68';
    ctx.stroke();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? COLORS.text : COLORS.dimText;
    ctx.fillText(label, 1082, y);
    ctx.restore();
  }

  function drawSidePanel(state) {
    const { rules, best, ballsLeft, muted } = state;
    ctx.save();
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(1018, 0, 262, VIEW_H);
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1018, 0);
    ctx.lineTo(1018, VIEW_H);
    ctx.stroke();

    // Lighthouse mark.
    ctx.save();
    ctx.translate(1149, 78);
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath();
    ctx.moveTo(-14, 26);
    ctx.lineTo(-7, -18);
    ctx.lineTo(7, -18);
    ctx.lineTo(14, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.bumper;
    ctx.fillRect(-7, -18, 14, 8);
    ctx.fillRect(-9, -30, 18, 10);
    ctx.beginPath();
    ctx.moveTo(-9, -30);
    ctx.lineTo(0, -44);
    ctx.lineTo(9, -30);
    ctx.closePath();
    ctx.fillStyle = COLORS.bumper;
    ctx.fill();
    const beam = 0.5 + 0.3 * Math.sin(state.time * 2);
    ctx.globalAlpha = beam;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(-46, -38);
    ctx.lineTo(-46, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(46, -38);
    ctx.lineTo(46, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    glowText(ctx, 'NEON HARBOR', 1149, 148, 'bold 22px system-ui, sans-serif', COLORS.cyan);
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('P I N B A L L', 1149, 170);
    ctx.restore();

    // Score.
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('SCORE', 1040, 205);
    ctx.restore();
    glowText(ctx, String(rules.score).padStart(7, '0'), 1149, 238, 'bold 34px ui-monospace, monospace', '#ffffff');
    ctx.save();
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText(`HIGH  ${String(best).padStart(7, '0')}`, 1040, 266);
    ctx.restore();

    // Multiplier + combo.
    ctx.save();
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = rules.multiplier > 1 ? COLORS.amber : COLORS.dimText;
    ctx.fillText(`MULTIPLIER  x${rules.multiplier}`, 1040, 302);
    ctx.restore();
    if (rules.combo > 1) {
      ctx.save();
      ctx.fillStyle = '#1c3358';
      ctx.fillRect(1040, 314, 218, 8);
      ctx.fillStyle = COLORS.cyan;
      ctx.fillRect(1040, 314, 218 * Math.min(1, rules.comboTimer / 2.5), 8);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = COLORS.dimText;
      ctx.fillText(`COMBO ${rules.combo} hits — keep hitting!`, 1040, 340);
      ctx.restore();
    }

    // Balls left.
    ctx.save();
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('BALLS', 1040, 378);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(1062 + i * 30, 400, 10, 0, Math.PI * 2);
      ctx.fillStyle = i < ballsLeft ? COLORS.ball : '#22344f';
      ctx.shadowColor = '#bfe9ff';
      ctx.shadowBlur = i < ballsLeft ? 8 : 0;
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText(ballsLeft === 1 ? 'last ball' : `${ballsLeft} balls left`, 1160, 400);
    ctx.restore();

    // Lamps.
    lampRow(440, 'BALL SAVE', rules.ballSaveTimer > 0, COLORS.green);
    lampRow(466, 'MULTIBALL READY', rules.multiballReady, COLORS.magenta);
    lampRow(492, rules.multiballActive ? 'MULTIBALL!' : 'MULTIBALL', rules.multiballActive, COLORS.magenta);
    lampRow(518, rules.tilted ? 'TILT!' : 'TILT', rules.tilted, COLORS.red);

    // Recent events.
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('LAST EVENTS', 1040, 556);
    ctx.restore();
    rules.feed.forEach((item, i) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0.35, 1 - item.t / 6);
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.text;
      ctx.fillText(item.text, 1040, 578 + i * 20);
      ctx.restore();
    });

    // Controls.
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dimText;
    const lines = [
      '← / Z  left flipper',
      '→ / M  right flipper',
      'SPACE  hold to launch',
      'N  nudge (3 = tilt)',
      'P  pause · U  sound',
      'R  restart · click flips too',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 1040, 676 + i * 18));
    ctx.restore();

    if (muted) {
      ctx.save();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.amber;
      ctx.fillText('SOUND OFF (U)', 1040, 800 - 14);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawOverlay(title, lines, accent) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 18, 0.86)';
    ctx.fillRect(40, 20, 960, 760);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 16;
    ctx.strokeRect(150, 190, 740, 380);
    ctx.restore();
    glowText(ctx, title, 520, 268, 'bold 52px system-ui, sans-serif', accent);
    lines.forEach((line, i) => {
      glowText(ctx, line.text, 520, 330 + i * 34, line.font ?? '20px system-ui, sans-serif', line.color ?? COLORS.text);
    });
  }

  function draw(state, screen, best) {
    const { table, balls, flippers, rules, time } = state;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    drawBackground(time);
    drawPlayfield(time);
    drawRamp(time);
    drawBumpers(table, time);
    drawSlings(table);
    drawTargets(table);
    drawRollovers(table, time);
    drawPlunger(state);
    drawFlippers(flippers, rules.tilted);
    for (const ball of balls) {
      if (ball.state === 'play') drawBall(ball);
      else if (ball.state === 'lane') {
        // The waiting ball sits on the plunger spring.
        ctx.save();
        ctx.beginPath();
        ctx.arc(PLUNGER.ballX, PLUNGER.restY, 11, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.ball;
        ctx.fill();
        ctx.restore();
      }
    }
    drawParticles(state.particles);
    drawBanner(rules);
    drawSidePanel({ ...state, best });

    if (screen === SCREEN_TITLE) {
      drawOverlay('NEON HARBOR', [
        { text: 'PINBALL', font: 'bold 26px system-ui, sans-serif', color: COLORS.cyan },
        { text: 'Light N-E-O, then hit the ramp for the JACKPOT', font: '18px system-ui, sans-serif' },
        { text: 'and a two-ball MULTIBALL.', font: '18px system-ui, sans-serif' },
        { text: '3 balls · bumpers 100 · ramp 500 · combos raise the multiplier', font: '16px system-ui, sans-serif', color: COLORS.dimText },
        { text: 'Press ENTER or click to play', font: 'bold 20px system-ui, sans-serif', color: COLORS.amber },
      ], COLORS.cyan);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('PAUSED', [
        { text: 'Press P to keep playing', font: '20px system-ui, sans-serif' },
      ], COLORS.amber);
    } else if (screen === SCREEN_OVER) {
      const isBest = state.score >= best && state.score > 0;
      drawOverlay('GAME OVER', [
        { text: `FINAL SCORE  ${state.score.toLocaleString('en-US')}`, font: 'bold 30px ui-monospace, monospace', color: COLORS.amber },
        { text: isBest ? '★ NEW HIGH SCORE! ★' : `HIGH SCORE  ${best.toLocaleString('en-US')}`, font: '20px system-ui, sans-serif', color: isBest ? COLORS.green : COLORS.text },
        { text: 'Press ENTER or click to play again', font: '20px system-ui, sans-serif', color: COLORS.dimText },
      ], COLORS.magenta);
    }
  }

  return { draw };
}
