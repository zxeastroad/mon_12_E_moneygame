let gameState = null, unlockedPlayerId = null, autoCamera = true, isAnimating = false, holdingAppraisal = false;
let canvas, ctx, camAngle = 0, camPitch = 0.50, camZoom = 1.0, camPanX = 0, camPanY = 0;
let targetAngle = 0, targetPitch = 0.50, targetZoom = 1.0, targetPanX = 0, targetPanY = 0;
let activeAnim = null, curtainOpen = 0, gavelAngle = 0, scanProgress = 0, clock = 0;
let lift0 = 0, lift1 = 0, lift2 = 0, lift3 = 0;
let bubblePid = null, bubbleText = '', bubbleType = 'bid', bubbleAlpha = 0;
const dust = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, s: 0.2 + Math.random() * 0.4 }));

function initThree() {
  const container = document.getElementById('canvas-container');
  container.innerHTML = '';
  canvas = document.createElement('canvas');
  container.appendChild(canvas);
  ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
  window.addEventListener('resize', resize); resize();
  let dragging = false, lastX = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', e => { if (dragging) { targetAngle = camAngle += (e.clientX - lastX) * 0.007; lastX = e.clientX; } });
  canvas.addEventListener('wheel', e => { targetZoom = camZoom = Math.max(0.65, Math.min(1.85, camZoom - e.deltaY * 0.0008)); });
  requestAnimationFrame(renderLoop);
}

function proj(x, y, z) {
  const cos = Math.cos(camAngle), sin = Math.sin(camAngle);
  const rx = x * cos - z * sin, rz = x * sin + z * cos;
  const ry = y * Math.cos(camPitch) - rz * Math.sin(camPitch);
  const depth = y * Math.sin(camPitch) + rz * Math.cos(camPitch) + 9.5;
  const s = (470 * camZoom) / Math.max(2.5, depth);
  return { x: canvas.width / 2 + (rx - camPanX) * s, y: canvas.height / 2 - (ry - camPanY) * s + 40, s };
}

function drawTheaterCurtains(openRatio) {
  const topL = proj(-1.45, 1.75, 0.35), topR = proj(1.45, 1.75, 0.35), botL = proj(-1.45, 0.05, 0.35), botR = proj(1.45, 0.05, 0.35);
  const archW = topR.x - topL.x, archH = botL.y - topL.y;
  if (archW <= 10 || archH <= 10) return;
  const ease = 1 - Math.pow(1 - openRatio, 3);
  const halfW = (archW / 2) * (1 - ease * 0.78);
  const drawSide = (startX, dir) => {
    const grad = ctx.createLinearGradient(startX, topL.y, startX + dir * halfW, topL.y);
    grad.addColorStop(0, '#590812'); grad.addColorStop(0.25, '#a81327'); grad.addColorStop(0.5, '#6b0a17'); grad.addColorStop(0.75, '#b8162c'); grad.addColorStop(1, '#4a050e');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(startX, topL.y); ctx.lineTo(startX + dir * halfW, topL.y);
    ctx.quadraticCurveTo(startX + dir * halfW * 0.85, topL.y + archH * 0.55, startX + dir * halfW * 1.05, botL.y);
    ctx.lineTo(startX, botL.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(startX + dir * halfW, topL.y); ctx.quadraticCurveTo(startX + dir * halfW * 0.85, topL.y + archH * 0.55, startX + dir * halfW * 1.05, botL.y); ctx.stroke();
  };
  drawSide(topL.x, 1); drawSide(topR.x, -1);
  ctx.fillStyle = '#7a0c1b'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(topL.x - 10, topL.y - 16, archW + 20, 22, 8); ctx.fill(); ctx.stroke();
  if (openRatio < 0.45) {
    ctx.save(); ctx.globalAlpha = 1 - openRatio * 2.2;
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 16px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✨ 拍品即將揭幕 ✨', (topL.x + topR.x) / 2, topL.y + archH * 0.48); ctx.restore();
  }
}

function drawTreasureArt(cat, x, y, scale) {
  const r = Math.max(26, scale * 0.62);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 1.7);
  glow.addColorStop(0, 'rgba(255, 235, 150, 0.9)'); glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();

  if (cat === '珠寶') {
    ctx.fillStyle = '#8b1e24'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 0.85, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#48cae4'); g.addColorStop(1, '#023e8a');
    ctx.fillStyle = g; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r * 0.65, y + r * 0.35); ctx.lineTo(x - r * 0.8, y - r * 0.35); ctx.lineTo(x - r * 0.35, y);
    ctx.lineTo(x, y - r * 0.75); ctx.lineTo(x + r * 0.35, y); ctx.lineTo(x + r * 0.8, y - r * 0.35); ctx.lineTo(x + r * 0.65, y + r * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(x, y + r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (cat === '文物') {
    const g = ctx.createLinearGradient(x - r, y, x + r, y);
    g.addColorStop(0, '#1b4332'); g.addColorStop(0.45, '#52b788'); g.addColorStop(1, '#081c15');
    ctx.fillStyle = g; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r * 0.65, y - r * 0.35); ctx.bezierCurveTo(x - r * 0.75, y + r * 0.45, x + r * 0.75, y + r * 0.45, x + r * 0.65, y - r * 0.35); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * 0.65, y - r * 0.45, r * 0.2, Math.PI * 0.7, Math.PI * 2.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + r * 0.65, y - r * 0.45, r * 0.2, Math.PI * 0.9, Math.PI * 2.3); ctx.stroke();
    ctx.fillRect(x - r * 0.48, y + r * 0.25, r * 0.14, r * 0.52); ctx.fillRect(x + r * 0.34, y + r * 0.25, r * 0.14, r * 0.52);
  } else if (cat === '古董') {
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.15, 3, x, y, r * 0.9);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.65, '#caf0f8'); g.addColorStop(1, '#1d3557');
    ctx.fillStyle = g; ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r * 0.28, y - r * 0.85); ctx.lineTo(x + r * 0.28, y - r * 0.85);
    ctx.bezierCurveTo(x + r * 0.15, y - r * 0.45, x + r * 0.75, y - r * 0.25, x + r * 0.55, y + r * 0.45);
    ctx.lineTo(x + r * 0.35, y + r * 0.8); ctx.lineTo(x - r * 0.35, y + r * 0.8);
    ctx.lineTo(x - r * 0.55, y + r * 0.45); ctx.bezierCurveTo(x - r * 0.75, y - r * 0.25, x - r * 0.15, y - r * 0.45, x - r * 0.28, y - r * 0.85);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0077b6'; ctx.beginPath(); ctx.arc(x, y + r * 0.15, r * 0.22, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#d4af37'; ctx.strokeStyle = '#7a5905'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x - r * 0.88, y - r * 0.72, r * 1.76, r * 1.44, 6); ctx.fill(); ctx.stroke();
    const sky = ctx.createLinearGradient(x, y - r * 0.5, x, y + r * 0.5);
    sky.addColorStop(0, '#03045e'); sky.addColorStop(0.6, '#0077b6'); sky.addColorStop(1, '#f4a261');
    ctx.fillStyle = sky; ctx.fillRect(x - r * 0.68, y - r * 0.52, r * 1.36, r * 1.04);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + r * 0.32, y - r * 0.22, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b263b'; ctx.beginPath(); ctx.moveTo(x - r * 0.68, y + r * 0.52); ctx.lineTo(x - r * 0.2, y + r * 0.05); ctx.lineTo(x + r * 0.25, y + r * 0.35); ctx.lineTo(x + r * 0.68, y - r * 0.05); ctx.lineTo(x + r * 0.68, y + r * 0.52); ctx.closePath(); ctx.fill();
  }
}

function drawSpeechBubble(x, y, text, type, alpha) {
  if (!text || alpha <= 0.02) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = 'bold 16px "Microsoft JhengHei", sans-serif';
  const tw = ctx.measureText(text).width, bw = Math.max(106, tw + 30), bh = 38;
  const bx = x - bw / 2, by = y - bh - 12;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = type === 'pass' ? '#2b3445' : '#132a4e';
  ctx.strokeStyle = type === 'pass' ? '#94a3b8' : '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.beginPath(); ctx.moveTo(x - 8, by + bh - 1); ctx.lineTo(x + 8, by + bh - 1); ctx.lineTo(x, by + bh + 11); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 8, by + bh); ctx.lineTo(x, by + bh + 11); ctx.lineTo(x + 8, by + bh); ctx.stroke();
  ctx.fillStyle = type === 'pass' ? '#cbd5e1' : '#ffd166';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, by + bh / 2 + 1); ctx.restore();
}

function drawCharacter(i, sx, sz, suitCol, hairCol, lift) {
  const pObj = gameState ? gameState.players.at(i) : null;
  const isTurn = pObj && gameState && pObj.id === gameState.active_player_id, isRaising = lift > 0.05;
  const base = proj(sx, 0.1, sz), s = base.s;
  ctx.fillStyle = (isTurn || isRaising) ? 'rgba(255, 209, 102, 0.35)' : 'rgba(20, 42, 78, 0.65)';
  ctx.strokeStyle = (isTurn || isRaising) ? '#ffd166' : '#4a6fa5'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(base.x, base.y + 8, s * 0.55, s * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const bodyY = base.y - s * 0.28;
  ctx.fillStyle = suitCol;
  ctx.beginPath(); ctx.roundRect(base.x - s * 0.28, bodyY, s * 0.56, s * 0.38, [14, 14, 4, 4]); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(base.x - s * 0.08, bodyY); ctx.lineTo(base.x + s * 0.08, bodyY); ctx.lineTo(base.x, bodyY + s * 0.22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946'; ctx.fillRect(base.x - 2, bodyY + 4, 4, s * 0.16);

  const headY = bodyY - s * 0.18;
  ctx.fillStyle = '#ffcdb2'; ctx.beginPath(); ctx.arc(base.x, headY, s * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hairCol;
  ctx.beginPath(); ctx.arc(base.x, headY - s * 0.03, s * 0.18, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1d1e2c';
  ctx.beginPath(); ctx.arc(base.x - s * 0.06, headY, 2.2, 0, Math.PI * 2); ctx.arc(base.x + s * 0.06, headY, 2.2, 0, Math.PI * 2); ctx.fill();

  const armX = base.x + s * 0.32, armY = bodyY + s * 0.08 - lift * s * 0.55;
  ctx.strokeStyle = suitCol; ctx.lineWidth = Math.max(5, s * 0.11); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(base.x + s * 0.24, bodyY + s * 0.08); ctx.lineTo(armX, armY); ctx.stroke();
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(armX, armY + 12); ctx.lineTo(armX, armY - 18); ctx.stroke();
  ctx.fillStyle = (isTurn || isRaising) ? '#ffd166' : '#102442'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(armX - 18, armY - 40, 36, 24, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = (isTurn || isRaising) ? '#1a1205' : '#ffd166'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('#' + (i + 1), armX, armY - 23);

  ctx.fillStyle = (isTurn || isRaising) ? '#ffd166' : '#ffffff'; ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif';
  ctx.fillText(pObj ? pObj.name : ('玩家' + (i + 1)), base.x, headY - s * 0.26);
  if (pObj && pObj.id === bubblePid && bubbleAlpha > 0.02) drawSpeechBubble(base.x, headY - s * 0.35 - lift * 26, bubbleText, bubbleType, bubbleAlpha);
}


let appraisedThisRound = false, cheerPid = null, cheerPhase = 0;
const confetti = Array.from({ length: 55 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, c: ['#ffd166', '#ff4d6d', '#4cc9f0', '#7ae582'][Math.floor(Math.random() * 4)], life: 0 }));

function spawnConfetti(wx, wz) {
  const p = proj(wx, 0.9, wz);
  confetti.forEach(cf => {
    cf.x = p.x; cf.y = p.y - 20;
    cf.vx = (Math.random() - 0.5) * 9; cf.vy = -4 - Math.random() * 6;
    cf.life = 1.0;
  });
}

function showAppraisalModal(noteObj) {
  holdingAppraisal = true;
  let modal = document.getElementById('appraisal-reveal-modal');
  if (!modal) { modal = document.createElement('section'); modal.id = 'appraisal-reveal-modal'; modal.className = 'modal-backdrop'; document.body.appendChild(modal); }
  const isFake = noteObj.result.includes('贗品');
  modal.innerHTML = '<div class="modal-card" style="text-align:center;border:3px solid ' + (isFake ? '#e05a47' : '#4cc38a') + ';box-shadow:0 0 35px rgba(212,175,55,0.45);">' +
    '<div style="font-size:2.6rem;margin-bottom:6px;">🔍</div><h2 style="color:#ffd166;margin-bottom:8px;">私密鑑定報告書（僅限本人觀看）</h2>' +
    '<p style="color:#cfd8e3;margin-bottom:14px;">第 ' + noteObj.round + ' 回合拍品【' + noteObj.category + '】鑑定結果已同步寫入筆記：</p>' +
    '<div style="padding:16px;border-radius:10px;background:' + (isFake ? 'rgba(224,90,71,0.2)' : 'rgba(76,195,138,0.2)') + ';border:2px dashed ' + (isFake ? '#e05a47' : '#4cc38a') + ';font-size:1.35rem;font-weight:800;color:' + (isFake ? '#ff9c8e' : '#7ae582') + ';margin-bottom:18px;">' + noteObj.result + '</div>' +
    '<button id="btn-close-appraisal" class="btn-primary full-width">我已記住結果，交棒下一位</button></div>';
  modal.classList.remove('hidden');
  document.getElementById('btn-close-appraisal').onclick = () => {
    modal.classList.add('hidden'); holdingAppraisal = false;
    if (gameState.active_player_id !== unlockedPlayerId) unlockedPlayerId = null;
    checkHandoff();
  };
}

function focusOnBidder(pid, closeUp = false) {
  if (!autoCamera || !gameState) return;
  const idx = gameState.players.findIndex(p => p.id === pid);
  if (idx < 0) return;
  const seatsX = [-2.6, -0.95, 0.95, 2.6], seatsZ = [1.35, 2.2, 2.2, 1.35], angles = [0.42, 0.18, -0.18, -0.42];
  const sx = seatsX.at(idx), sz = seatsZ.at(idx), ang = angles.at(idx);
  const cos = Math.cos(ang), sin = Math.sin(ang);
  targetAngle = ang; targetPitch = closeUp ? 0.30 : 0.36; targetZoom = closeUp ? 1.92 : 1.65;
  targetPanX = sx * cos - sz * sin; targetPanY = 0.65 * Math.cos(targetPitch) - (sx * sin + sz * cos) * Math.sin(targetPitch) + 0.15;
}

function drawCheerCharacter(i, sx, sz, suitCol, hairCol, lift) {
  const pObj = gameState ? gameState.players.at(i) : null;
  const isCheering = pObj && pObj.id === cheerPid && cheerPhase > 0;
  if (!isCheering) return drawCharacter(i, sx, sz, suitCol, hairCol, lift);

  const jump = Math.abs(Math.sin(cheerPhase * Math.PI * 5)) * 0.22;
  const base = proj(sx, 0.1 + jump, sz), s = base.s;
  ctx.fillStyle = 'rgba(255, 209, 102, 0.45)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(base.x, base.y + 8 + jump * s, s * 0.62, s * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const bodyY = base.y - s * 0.28;
  ctx.fillStyle = suitCol; ctx.beginPath(); ctx.roundRect(base.x - s * 0.28, bodyY, s * 0.56, s * 0.38, [14, 14, 4, 4]); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(base.x - s * 0.08, bodyY); ctx.lineTo(base.x + s * 0.08, bodyY); ctx.lineTo(base.x, bodyY + s * 0.22); ctx.closePath(); ctx.fill();

  const headY = bodyY - s * 0.18;
  ctx.fillStyle = '#ffcdb2'; ctx.beginPath(); ctx.arc(base.x, headY, s * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hairCol; ctx.beginPath(); ctx.arc(base.x, headY - s * 0.03, s * 0.18, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#1d1e2c'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(base.x - s * 0.06, headY, 3, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(base.x + s * 0.06, headY, 3, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(base.x, headY + s * 0.06, s * 0.055, 0, Math.PI); ctx.fill();

  const wave = Math.sin(cheerPhase * Math.PI * 6) * 0.12;
  ctx.strokeStyle = suitCol; ctx.lineWidth = Math.max(5, s * 0.11); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(base.x - s * 0.24, bodyY + s * 0.08); ctx.lineTo(base.x - s * 0.42, headY - s * (0.28 + wave)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(base.x + s * 0.24, bodyY + s * 0.08); ctx.lineTo(base.x + s * 0.42, headY - s * (0.28 - wave)); ctx.stroke();

  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('👑 ' + (pObj ? pObj.name : ''), base.x, headY - s * 0.36);
  if (bubbleAlpha > 0.02) drawSpeechBubble(base.x, headY - s * 0.46, bubbleText, 'bid', bubbleAlpha);
}



function drawAuctioneer(gavelAngle, showCongrats) {
  const auc = proj(0, 1.0, -2.5), s = auc.s;
  ctx.fillStyle = '#1b263b'; ctx.beginPath(); ctx.roundRect(auc.x - s * 0.28, auc.y, s * 0.56, s * 0.38, 10); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(auc.x - s * 0.08, auc.y); ctx.lineTo(auc.x + s * 0.08, auc.y); ctx.lineTo(auc.x, auc.y + s * 0.2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d4af37'; ctx.fillRect(auc.x - 5, auc.y + 3, 10, 5);
  ctx.fillStyle = '#ffcdb2'; ctx.beginPath(); ctx.arc(auc.x, auc.y - s * 0.17, s * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5e5e5'; ctx.beginPath(); ctx.arc(auc.x, auc.y - s * 0.2, s * 0.16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#4a2c18'; ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(auc.x - s * 0.9, auc.y + s * 0.18, s * 1.8, s * 0.55, 8); ctx.fill(); ctx.stroke();

  const hx = auc.x + s * 0.45, hy = auc.y + s * 0.15;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.6 + gavelAngle);
  ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.28, -s * 0.28); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7a5905'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(-s * 0.36, -s * 0.36, s * 0.2, s * 0.12, 3); ctx.fill(); ctx.stroke();
  ctx.restore();

  if (showCongrats) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(hx - s * 0.25, hy + 4, 18 + Math.sin(clock * 8) * 6, 0, Math.PI * 2); ctx.stroke();
    drawSpeechBubble(auc.x, auc.y - s * 0.36, '🔨 恭喜得標！', 'bid', 1.0);
  }
}

function drawAuctionHallBackground() {
  const W = canvas.width, H = canvas.height;
  const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
  wallGrad.addColorStop(0, '#140c1c'); wallGrad.addColorStop(0.45, '#23172b'); wallGrad.addColorStop(1, '#0d0914');
  ctx.fillStyle = wallGrad; ctx.fillRect(0, 0, W, H);

  const bL = proj(-4.6, 2.8, -3.4), bR = proj(4.6, 2.8, -3.4), fL = proj(-4.6, 0, -3.4), fR = proj(4.6, 0, -3.4);
  const hallW = bR.x - bL.x, hallH = fL.y - bL.y;
  if (hallW > 20 && hallH > 20) {
    const backGrad = ctx.createLinearGradient(0, bL.y, 0, fL.y);
    backGrad.addColorStop(0, '#2c1824'); backGrad.addColorStop(1, '#180d14');
    ctx.fillStyle = backGrad; ctx.fillRect(bL.x, bL.y, hallW, hallH);

    ctx.fillStyle = '#3d1e2d'; ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2;
    ctx.fillRect(bL.x, bL.y + hallH * 0.28, hallW, hallH * 0.08);
    ctx.strokeRect(bL.x, bL.y + hallH * 0.28, hallW, hallH * 0.08);

    for (let k = 0; k < 5; k++) {
      const rx = bL.x + hallW * (0.1 + k * 0.2), rw = hallW * 0.12, rh = hallH * 0.22;
      ctx.fillStyle = '#140a12'; ctx.beginPath(); ctx.arc(rx, bL.y + hallH * 0.27, rw / 2, Math.PI, 0); ctx.fill(); ctx.stroke();
    }

    [-3.1, -1.65, 1.65, 3.1].forEach(px => {
      const pt = proj(px, 2.75, -3.3), pb = proj(px, 0, -3.3), cw = Math.max(12, pb.s * 0.32);
      const colGrad = ctx.createLinearGradient(pb.x - cw / 2, 0, pb.x + cw / 2, 0);
      colGrad.addColorStop(0, '#6e5836'); colGrad.addColorStop(0.4, '#f5ebd6'); colGrad.addColorStop(0.8, '#c9b48c'); colGrad.addColorStop(1, '#523f24');
      ctx.fillStyle = colGrad; ctx.fillRect(pb.x - cw / 2, pt.y, cw, pb.y - pt.y);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(pb.x - cw * 0.65, pt.y - 4, cw * 1.3, 10);
      ctx.fillRect(pb.x - cw * 0.65, pb.y - 8, cw * 1.3, 10);
    });

    [-2.38, 2.38].forEach(ax => {
      const ap = proj(ax, 1.35, -3.32), aw = ap.s * 0.72, ah = ap.s * 0.95;
      ctx.fillStyle = '#1b263b'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(ap.x - aw / 2, ap.y - ah / 2, aw, ah, [aw / 2, aw / 2, 4, 4]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e07a5f'; ctx.beginPath(); ctx.arc(ap.x, ap.y - ah * 0.1, aw * 0.18, 0, Math.PI * 2); ctx.fill();
    });
  }

  const ch = proj(0, 2.95, -0.8), cs = ch.s;
  const halo = ctx.createRadialGradient(ch.x, ch.y, 5, ch.x, ch.y, cs * 2.2);
  halo.addColorStop(0, 'rgba(255, 225, 130, 0.45)'); halo.addColorStop(1, 'rgba(255, 225, 130, 0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ch.x, ch.y, cs * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ch.x, 0); ctx.lineTo(ch.x, ch.y - cs * 0.25); ctx.stroke();
  [0.65, 0.42].forEach((rw, idx) => {
    const ry = ch.y - idx * cs * 0.18;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(ch.x, ry, cs * rw, cs * rw * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    for (let c = -3; c <= 3; c++) {
      const lx = ch.x + (c / 3) * cs * rw, ly = ry + Math.cos(c) * 4;
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(lx, ly - 5, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function renderLoop() {
  requestAnimationFrame(renderLoop);
  if (!ctx) return;
  clock += 0.03;
  camAngle += (targetAngle - camAngle) * 0.1; camPitch += (targetPitch - camPitch) * 0.1; camZoom += (targetZoom - camZoom) * 0.1;
  camPanX += (targetPanX - camPanX) * 0.1; camPanY += (targetPanY - camPanY) * 0.1;
  const W = canvas.width, H = canvas.height;
  const bg = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H * 0.5, W * 0.75);
  bg.addColorStop(0, '#1e355e'); bg.addColorStop(0.55, '#0d1b33'); bg.addColorStop(1, '#050b16');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawAuctionHallBackground();

  let showAucCongrats = false;
  if (activeAnim) {
    isAnimating = true; activeAnim.t += (activeAnim.type === 'HAMMER_SOLD' ? 0.011 : 0.016);
    const t = Math.min(1, activeAnim.t);
    if (activeAnim.type === 'REVEAL_ITEM') curtainOpen = t;
    else if (activeAnim.type === 'APPRAISE_DONE') scanProgress = t;
    else if (activeAnim.type === 'HAMMER_SOLD') {
      if (t < 0.45) {
        gavelAngle = Math.sin((t / 0.45) * Math.PI * 2) * 0.75;
        showAucCongrats = true;
      } else {
        if (!activeAnim.cheered) {
          activeAnim.cheered = true;
          cheerPid = activeAnim.pid; bubblePid = activeAnim.pid;
          bubbleText = '🎉 YES！' + activeAnim.amount + 'k 得標！'; bubbleType = 'bid'; bubbleAlpha = 2.0;
          focusOnBidder(activeAnim.pid, true);
          const wIdx = gameState ? gameState.players.findIndex(p => p.id === activeAnim.pid) : -1;
          const sx = [-2.6, -0.95, 0.95, 2.6], sz = [1.35, 2.2, 2.2, 1.35];
          if (wIdx >= 0) spawnConfetti(sx.at(wIdx), sz.at(wIdx));
        }
        cheerPhase = (t - 0.45) / 0.55;
      }
    } else {
      const idx = gameState ? gameState.players.findIndex(p => p.id === activeAnim.pid) : -1;
      const val = (activeAnim.type === 'BID_PASS') ? 0 : Math.sin(t * Math.PI) * 0.75;
      if (idx === 0) lift0 = val; else if (idx === 1) lift1 = val; else if (idx === 2) lift2 = val; else if (idx === 3) lift3 = val;
      if (activeAnim.type === 'HAMMER_UNSOLD') gavelAngle = Math.sin(t * Math.PI) * 0.85;
    }
    if (t >= 1) {
      const doneType = activeAnim.type, noteObj = activeAnim.noteObj;
      activeAnim = null; isAnimating = false; gavelAngle = 0; scanProgress = 0; cheerPhase = 0; cheerPid = null; lift0 = lift1 = lift2 = lift3 = 0;
      if ((doneType === 'BID_RAISE' || doneType === 'BID_PASS' || doneType === 'HAMMER_SOLD') && autoCamera) setCameraPreset('default');
      if (doneType === 'APPRAISE_DONE' && noteObj) { showAppraisalModal(noteObj); renderHUD(); }
      else { checkHandoff(); }
    }
  } else if (bubbleAlpha > 0) { bubbleAlpha = Math.max(0, bubbleAlpha - 0.005); }

  const fl = proj(0, 0, 0), fs = fl.s;
  const rug = ctx.createRadialGradient(fl.x, fl.y + 30, 20, fl.x, fl.y + 30, fs * 4.5);
  rug.addColorStop(0, '#1d3f7a'); rug.addColorStop(0.75, '#102447'); rug.addColorStop(1, '#3b2314');
  ctx.fillStyle = rug; ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(fl.x, fl.y + 30, fs * 4.6, fs * 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  drawAuctioneer(gavelAngle, showAucCongrats);

  const st = proj(0, 0.35, 0);
  const beam = ctx.createLinearGradient(st.x, 0, st.x, st.y + 30);
  beam.addColorStop(0, 'rgba(255, 235, 160, 0.25)'); beam.addColorStop(1, 'rgba(255, 235, 160, 0)');
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(st.x - 50, 0); ctx.lineTo(st.x + 50, 0); ctx.lineTo(st.x + 160, st.y + 20); ctx.lineTo(st.x - 160, st.y + 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5c1115'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(st.x, st.y + 12, st.s * 1.15, st.s * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (gameState && gameState.current_item && curtainOpen > 0.2) {
    const tp = proj(0, 0.88 + Math.sin(clock) * 0.06, 0);
    drawTreasureArt(gameState.current_item.category, tp.x, tp.y, tp.s);
    ctx.fillStyle = 'rgba(11, 22, 40, 0.88)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(tp.x - 54, tp.y - tp.s * 0.9 - 14, 108, 24, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('【' + gameState.current_item.category + '】', tp.x, tp.y - tp.s * 0.9 + 3);
  }
  drawTheaterCurtains(curtainOpen);

  if (scanProgress > 0.01) {
    const sp = proj(Math.sin(scanProgress * Math.PI * 2) * 0.4, 0.9, 0.2);
    ctx.strokeStyle = '#72efdd'; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(114, 239, 221, 0.2)';
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#72efdd'; ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔍 真偽掃描鑑定中...', sp.x, sp.y - 52);
  }

  const count = gameState ? gameState.players.length : 3;
  drawCheerCharacter(0, -2.6, 1.35, '#9e2a2b', '#2b2d42', lift0);
  drawCheerCharacter(1, -0.95, 2.2, '#1d6f63', '#3d2c2e', lift1);
  drawCheerCharacter(2, 0.95, 2.2, '#1d4e89', '#1b263b', lift2);
  if (count >= 4) drawCheerCharacter(3, 2.6, 1.35, '#bc6c25', '#4a2c18', lift3);

  confetti.forEach(cf => {
    if (cf.life <= 0) return;
    cf.x += cf.vx; cf.y += cf.vy; cf.vy += 0.25; cf.life -= 0.015;
    ctx.save(); ctx.globalAlpha = Math.max(0, cf.life); ctx.fillStyle = cf.c;
    ctx.fillRect(cf.x, cf.y, 7, 5); ctx.restore();
  });
  dust.forEach(d => { d.y -= d.s * 0.0015; if (d.y < 0) d.y = 1; ctx.fillStyle = 'rgba(255, 225, 130, 0.35)'; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2); ctx.fill(); });
}

function setCameraPreset(m) {
  targetPanX = 0; targetPanY = 0;
  if (m === 'default') { targetAngle = 0; targetPitch = 0.50; targetZoom = 1.0; }
  else if (m === 'top') { targetAngle = 0; targetPitch = 1.22; targetZoom = 0.95; }
  else { targetAngle = 0.06; targetPitch = 0.34; targetZoom = 1.48; targetPanY = 0.25; }
}
function finishAnim() { if (activeAnim) activeAnim.t = 1; }
function triggerEventAnimation(ev, noteObj = null) {
  if (noteObj) {
    if (autoCamera) setCameraPreset('stage');
    activeAnim = { type: 'APPRAISE_DONE', noteObj, t: 0 };
    isAnimating = true;
    return;
  }
  if (!ev) return;
  if (ev.type === 'REVEAL_ITEM') {
    curtainOpen = 0; bubbleAlpha = 0;
    if (autoCamera) setCameraPreset('stage');
    activeAnim = { type: 'REVEAL_ITEM', t: 0 }; isAnimating = true;
  } else if (ev.type === 'BID_RAISE') {
    bubblePid = ev.player_id; bubbleText = '💰 喊價 ' + ev.amount + 'k！'; bubbleType = 'bid'; bubbleAlpha = 1.8;
    focusOnBidder(ev.player_id, false); activeAnim = { type: 'BID_RAISE', pid: ev.player_id, t: 0 }; isAnimating = true;
  } else if (ev.type === 'BID_PASS') {
    bubblePid = ev.player_id; bubbleText = '👋 棄標退出'; bubbleType = 'pass'; bubbleAlpha = 1.5;
    focusOnBidder(ev.player_id, false); activeAnim = { type: 'BID_PASS', pid: ev.player_id, t: 0 }; isAnimating = true;
  } else if (ev.type === 'HAMMER_SOLD') {
    if (autoCamera) { targetAngle = 0; targetPitch = 0.35; targetZoom = 1.55; targetPanX = 0; targetPanY = 0.55; }
    activeAnim = { type: 'HAMMER_SOLD', pid: ev.winner_id, amount: ev.amount, cheered: false, t: 0 }; isAnimating = true;
  } else if (ev.type === 'HAMMER_UNSOLD') {
    if (autoCamera) setCameraPreset('default');
    activeAnim = { type: 'HAMMER_UNSOLD', pid: null, t: 0 }; isAnimating = true;
  }
}

async function apiNewGame(names) {
  const res = await fetch('/api/new_game', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ players: names }) });
  const data = await res.json(); if (!data.ok) return alert(data.error);
  gameState = data.state; unlockedPlayerId = null; holdingAppraisal = false;
  document.getElementById('setup-modal').classList.add('hidden'); document.getElementById('settlement-modal').classList.add('hidden');
  triggerEventAnimation(gameState.last_event); checkHandoff();
}

async function submitAction(payload) {
  if (isAnimating || holdingAppraisal) return;
  const actorId = unlockedPlayerId || payload.player_id;
  const res = await fetch('/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game_id: gameState.game_id, version: gameState.version, viewer_id: actorId, ...payload }) });
  const data = await res.json(); if (data.state) gameState = data.state;
  const errEl = document.getElementById('error-feedback');
  if (!data.ok) { errEl.textContent = data.error; errEl.classList.remove('hidden'); return renderHUD(); }
  errEl.classList.add('hidden');
  let latestNote = null;
  if (payload.action === 'APPRAISE' && payload.do_appraise) {
    const me = gameState.players.find(p => p.id === actorId);
    if (me && me.private_notes && me.private_notes.length) latestNote = me.private_notes.at(-1);
  }
  triggerEventAnimation(gameState.last_event, latestNote);
  if (gameState.active_player_id !== unlockedPlayerId) unlockedPlayerId = null;
  if (!isAnimating) checkHandoff(); else renderHUD();
}

function checkHandoff() {
  if (holdingAppraisal || isAnimating) return;
  if (gameState.phase === 'SETTLEMENT') { document.getElementById('handoff-modal').classList.add('hidden'); renderHUD(); showSettlement(); return; }
  const aid = gameState.active_player_id;
  if (aid && unlockedPlayerId !== aid) {
    const p = gameState.players.find(x => x.id === aid);
    document.getElementById('handoff-target-name').textContent = p ? p.name : '下一位';
    document.getElementById('handoff-modal').classList.remove('hidden');
  } else { document.getElementById('handoff-modal').classList.add('hidden'); }
  renderHUD();
}

function renderHUD() {
  if (!gameState) return;
  const pMap = { APPRAISAL: '鑑定階段', AUCTION: '拍賣競標', ROUND_RESULT: '本輪結算', SETTLEMENT: '終局結算' };
  document.getElementById('hud-round').textContent = '第 ' + Math.min(gameState.round, gameState.total_rounds) + ' / ' + gameState.total_rounds + ' 回合';
  document.getElementById('hud-phase').textContent = pMap[gameState.phase] || gameState.phase;
  const actP = gameState.players.find(p => p.id === gameState.active_player_id);
  document.getElementById('hud-actor').textContent = actP ? '輪到：' + actP.name : '回合結束';
  if (gameState.last_event) document.getElementById('event-banner').textContent = gameState.last_event.message;
  const list = document.getElementById('players-list'); list.innerHTML = '';
  gameState.players.forEach(p => {
    const d = document.createElement('div'); d.className = 'player-card ' + (p.id === gameState.active_player_id ? 'active-turn' : '');
    d.innerHTML = '<div class="player-card-header"><span>#' + p.seat + ' ' + p.name + '</span><span>💰 ' + p.money + 'k</span></div><div class="player-meta"><span>剩餘鑑定：' + p.appraisals_left + '次</span><span>得標：' + p.items_count + '件</span></div>';
    list.appendChild(d);
  });
  document.getElementById('current-item-name').textContent = gameState.current_item ? gameState.current_item.category : '無';
  document.getElementById('current-bid-info').textContent = '目前最高價：' + gameState.current_bid + 'k（' + (gameState.highest_bidder_name || '無') + '）';
  const hist = document.getElementById('bid-history-list'); hist.innerHTML = '';
  (gameState.bid_history || []).forEach(h => { const li = document.createElement('li'); li.textContent = h.player + '：' + h.action; hist.appendChild(li); });
  const notesEl = document.getElementById('private-notes-list');
  const me = gameState.players.find(p => p.id === unlockedPlayerId);
  notesEl.innerHTML = (me && me.private_notes && me.private_notes.length) ? me.private_notes.map(n => '<div>• 第' + n.round + '回合【' + n.category + '】→ <strong>' + n.result + '</strong></div>').join('') : '<p>尚無私密鑑定紀錄</p>';
  const box = document.getElementById('action-controls'); box.innerHTML = '';
  if (gameState.phase === 'APPRAISAL' && actP) {
    const b1 = document.createElement('button'); b1.className = 'btn-primary'; b1.textContent = '花費 10k 鑑定（剩 ' + actP.appraisals_left + ' 次）';
    b1.disabled = actP.appraisals_left <= 0 || actP.money < 10; b1.onclick = () => submitAction({ action: 'APPRAISE', player_id: actP.id, do_appraise: true });
    const b2 = document.createElement('button'); b2.className = 'btn-action'; b2.textContent = '跳過鑑定'; b2.onclick = () => submitAction({ action: 'APPRAISE', player_id: actP.id, do_appraise: false });
    box.append(b1, b2);
  } else if (gameState.phase === 'AUCTION' && actP) {
    const minB = gameState.current_bid + 10, qRow = document.createElement('div'); qRow.className = 'quick-bid-row';
    Array.of(10, 20, 30).forEach(inc => {
      const t = gameState.current_bid + inc, qb = document.createElement('button'); qb.className = 'btn-action'; qb.textContent = '喊 ' + t + 'k';
      qb.disabled = t > actP.money; qb.onclick = () => submitAction({ action: 'BID', player_id: actP.id, amount: t }); qRow.appendChild(qb);
    });
    const iRow = document.createElement('div'); iRow.className = 'bid-input-row';
    const inp = document.createElement('input'); inp.type = 'number'; inp.min = minB; inp.step = 10; inp.value = minB;
    const bb = document.createElement('button'); bb.className = 'btn-primary'; bb.textContent = '出價'; bb.onclick = () => submitAction({ action: 'BID', player_id: actP.id, amount: parseInt(inp.value, 10) });
    iRow.append(inp, bb);
    const pb = document.createElement('button'); pb.className = 'btn-danger'; pb.textContent = '棄標退出本輪'; pb.onclick = () => submitAction({ action: 'BID', player_id: actP.id, amount: 0 });
    box.append(qRow, iRow, pb);
  } else if (gameState.phase === 'ROUND_RESULT') {
    const nb = document.createElement('button'); nb.className = 'btn-primary'; nb.textContent = '進入下一階段'; nb.onclick = () => submitAction({ action: 'NEXT_ROUND' }); box.appendChild(nb);
  }
}

function showSettlement() {
  const m = gameState.market_event;
  if (m) document.getElementById('market-result-banner').textContent = '📢 市場波動：【' + m.category + '】價格變動【' + m.label + '】';
  const c = document.getElementById('ranking-container'); c.innerHTML = '';
  (gameState.ranking || []).forEach(r => {
    const pf = gameState.players.find(p => p.id === r.player_id);
    const div = document.createElement('div'); div.className = 'rank-row ' + (r.rank === 1 ? 'rank-1' : '');
    const items = (pf && pf.items && pf.items.length) ? pf.items.map(it => '<div class="rank-item-detail">• ' + it.category + '（' + (it.is_fake ? '贗品' : '真品') + '）｜得標價：' + it.paid + 'k｜原始價值：' + it.value + 'k｜最終價值：' + it.final_val + 'k（盈虧：' + (it.profit >= 0 ? '+' : '') + it.profit + 'k）</div>').join('') : '<div class="rank-item-detail">• 未得標商品</div>';
    div.innerHTML = '<div><strong>第 ' + r.rank + ' 名：' + r.name + '</strong> — 總資產 <strong>' + r.total_wealth + 'k</strong>（現金 ' + r.cash + 'k + 商品 ' + r.items_value + 'k）</div>' + items;
    c.appendChild(div);
  });
  document.getElementById('settlement-modal').classList.remove('hidden');
}

function setupUI() {
  initThree();
  const sel = document.getElementById('player-count'), inps = Array.from(document.querySelectorAll('.player-name-input'));
  sel.addEventListener('change', () => inps.forEach((el, i) => el.classList.toggle('hidden', i >= parseInt(sel.value, 10))));
  document.getElementById('btn-start-game').onclick = () => apiNewGame(inps.slice(0, parseInt(sel.value, 10)).map((el, idx) => el.value.trim() || ('玩家' + (idx + 1))));
  document.getElementById('btn-unlock-turn').onclick = async () => {
    unlockedPlayerId = gameState.active_player_id; document.getElementById('handoff-modal').classList.add('hidden');
    const res = await fetch('/api/state?game_id=' + gameState.game_id + '&viewer_id=' + unlockedPlayerId);
    const d = await res.json(); if (d.ok) { gameState = d.state; renderHUD(); }
  };
  document.getElementById('btn-restart-game').onclick = () => { document.getElementById('settlement-modal').classList.add('hidden'); document.getElementById('setup-modal').classList.remove('hidden'); };
  document.getElementById('btn-cam-default').onclick = () => setCameraPreset('default');
  document.getElementById('btn-cam-top').onclick = () => setCameraPreset('top');
  document.getElementById('btn-cam-stage').onclick = () => setCameraPreset('stage');
  document.getElementById('btn-auto-cam').onclick = (e) => { autoCamera = !autoCamera; e.target.textContent = '自動運鏡：' + (autoCamera ? '開' : '關'); };
  document.getElementById('btn-skip-anim').onclick = () => finishAnim();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupUI); else setupUI();

  const fl = proj(0, 0, 0), fs = fl.s;
  const rug = ctx.createRadialGradient(fl.x, fl.y + 30, 20, fl.x, fl.y + 30, fs * 4.5);
  rug.addColorStop(0, '#1d3f7a'); rug.addColorStop(0.75, '#102447'); rug.addColorStop(1, '#3b2314');
  ctx.fillStyle = rug; ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(fl.x, fl.y + 30, fs * 4.6, fs * 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const auc = proj(0, 1.0, -2.5);
  ctx.fillStyle = '#1b263b'; ctx.beginPath(); ctx.roundRect(auc.x - auc.s * 0.25, auc.y, auc.s * 0.5, auc.s * 0.35, 10); ctx.fill();
  ctx.fillStyle = '#ffcdb2'; ctx.beginPath(); ctx.arc(auc.x, auc.y - auc.s * 0.16, auc.s * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2c18'; ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(auc.x - auc.s * 0.85, auc.y + auc.s * 0.18, auc.s * 1.7, auc.s * 0.55, 8); ctx.fill(); ctx.stroke();

  const st = proj(0, 0.35, 0);
  const beam = ctx.createLinearGradient(st.x, 0, st.x, st.y + 30);
  beam.addColorStop(0, 'rgba(255, 235, 160, 0.25)'); beam.addColorStop(1, 'rgba(255, 235, 160, 0)');
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(st.x - 50, 0); ctx.lineTo(st.x + 50, 0); ctx.lineTo(st.x + 160, st.y + 20); ctx.lineTo(st.x - 160, st.y + 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5c1115'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(st.x, st.y + 12, st.s * 1.15, st.s * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (gameState && gameState.current_item && curtainOpen > 0.2) {
    const tp = proj(0, 0.88 + Math.sin(clock) * 0.06, 0);
    drawTreasureArt(gameState.current_item.category, tp.x, tp.y, tp.s);
    ctx.fillStyle = 'rgba(11, 22, 40, 0.88)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(tp.x - 54, tp.y - tp.s * 0.9 - 14, 108, 24, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('【' + gameState.current_item.category + '】', tp.x, tp.y - tp.s * 0.9 + 3);
  }
  drawTheaterCurtains(curtainOpen);

  if (scanProgress > 0.01) {
    const sp = proj(Math.sin(scanProgress * Math.PI * 2) * 0.4, 0.9, 0.2);
    ctx.strokeStyle = '#72efdd'; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(114, 239, 221, 0.2)';
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#72efdd'; ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔍 真偽掃描鑑定中...', sp.x, sp.y - 52);
  }

  const count = gameState ? gameState.players.length : 3;
  drawCharacter(0, -2.6, 1.35, '#9e2a2b', '#2b2d42', lift0); drawCharacter(1, -0.95, 2.2, '#1d6f63', '#3d2c2e', lift1); drawCharacter(2, 0.95, 2.2, '#1d4e89', '#1b263b', lift2);
  if (count >= 4) drawCharacter(3, 2.6, 1.35, '#bc6c25', '#4a2c18', lift3);
  dust.forEach(d => { d.y -= d.s * 0.0015; if (d.y < 0) d.y = 1; ctx.fillStyle = 'rgba(255, 225, 130, 0.35)'; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2); ctx.fill(); });
}

function setCameraPreset(m) {
  targetPanX = 0; targetPanY = 0;
  if (m === 'default') { targetAngle = 0; targetPitch = 0.50; targetZoom = 1.0; }
  else if (m === 'top') { targetAngle = 0; targetPitch = 1.22; targetZoom = 0.95; }
  else { targetAngle = 0.06; targetPitch = 0.34; targetZoom = 1.48; targetPanY = 0.25; }
}
function finishAnim() { if (activeAnim) activeAnim.t = 1; }
function triggerEventAnimation(ev, noteObj = null) {
  if (!ev) return;
  if (ev.type === 'REVEAL_ITEM') { curtainOpen = 0; bubbleAlpha = 0; if (autoCamera) setCameraPreset('stage'); activeAnim = { type: 'REVEAL_ITEM', t: 0 }; }
  else if (ev.type === 'BID_RAISE') { bubblePid = ev.player_id; bubbleText = '💰 喊價 ' + ev.amount + 'k！'; bubbleType = 'bid'; bubbleAlpha = 1.8; focusOnBidder(ev.player_id); activeAnim = { type: 'BID_RAISE', pid: ev.player_id, t: 0 }; }
  else if (ev.type === 'BID_PASS') { bubblePid = ev.player_id; bubbleText = '👋 棄標退出'; bubbleType = 'pass'; bubbleAlpha = 1.5; focusOnBidder(ev.player_id); activeAnim = { type: 'BID_PASS', pid: ev.player_id, t: 0 }; }
  else if (ev.type === 'HAMMER_SOLD') { bubblePid = ev.winner_id; bubbleText = '🔨 ' + ev.amount + 'k 成交！'; bubbleType = 'bid'; bubbleAlpha = 2.0; focusOnBidder(ev.winner_id); activeAnim = { type: 'HAMMER_SOLD', pid: ev.winner_id, t: 0 }; }
  else if (ev.type === 'HAMMER_UNSOLD') { if (autoCamera) setCameraPreset('default'); activeAnim = { type: 'HAMMER_UNSOLD', pid: null, t: 0 }; }
  else if (ev.type === 'APPRAISE_DONE') { if (noteObj) { if (autoCamera) setCameraPreset('stage'); activeAnim = { type: 'APPRAISE_DONE', noteObj, t: 0 }; } }
}
