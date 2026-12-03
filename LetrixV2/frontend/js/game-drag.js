/**
 * LETRIX – Lógica do Jogo Letrix Arrastar (Labirinto de Coordenação)
 * 
 * Este arquivo gerencia a movimentação do foguete pelo caminho, detecção de colisões
 * com as paredes, progressão de fases e envio de métricas para o Dashboard.
 */

// --------------------------------------------------
// CONFIGURAÇÃO DOS NÍVEIS DO LABIRINTO
// --------------------------------------------------
const LEVELS = [
  {
    // Nível 1 (⭐): caminho reto horizontal simples (para introdução da mecânica)
    name: '⭐ Fácil',
    stars: 1,
    gap: 70,          // Largura em pixels do corredor (tolerância da coordenação)
    timeSec: 60,      // Tempo limite do cronômetro
    points: [
      {x:40,  y:180},
      {x:448, y:180}
    ]
  },
  {
    // Nível 2 (⭐⭐): caminho em formato "U" invertido (adiciona mudança de direção)
    name: '⭐⭐ Médio',
    stars: 2,
    gap: 55,
    timeSec: 50,
    points: [
      {x:44,  y:290},
      {x:44,  y:90},
      {x:444, y:90},
      {x:444, y:270}
    ]
  },
  {
    // Nível 3 (⭐⭐⭐): caminho em ziguezague (exige alta precisão motora)
    name: '⭐⭐⭐ Difícil',
    stars: 3,
    gap: 45,
    timeSec: 45,
    points: [
      {x:44,  y:300},
      {x:44,  y:90},
      {x:200, y:90},
      {x:200, y:270},
      {x:360, y:270},
      {x:360, y:90},
      {x:444, y:90}
    ]
  },
  {
    // Nível 4 (⭐⭐⭐⭐): serpente horizontal em 4 andares
    name: '⭐⭐⭐⭐ Avançado',
    stars: 4,
    gap: 38,
    timeSec: 45,
    points: [
      {x:42,  y:52},
      {x:444, y:52},
      {x:444, y:140},
      {x:120, y:140},
      {x:120, y:228},
      {x:444, y:228},
      {x:444, y:314},
      {x:48,  y:314}
    ]
  },
  {
    // Nível 5 (⭐⭐⭐⭐⭐): labirinto em espiral fechada
    name: '⭐⭐⭐⭐⭐ Expert',
    stars: 5,
    gap: 33,
    timeSec: 40,
    points: [
      {x:42,  y:310},
      {x:42,  y:50},
      {x:444, y:50},
      {x:444, y:310},
      {x:135, y:310},
      {x:135, y:135},
      {x:355, y:135},
      {x:355, y:225},
      {x:235, y:225}
    ]
  },
  {
    // Nível 6 (⭐⭐⭐⭐⭐⭐): percurso de mestre com colunas estreitas e diagonais
    name: '⭐⭐⭐⭐⭐⭐ Mestre',
    stars: 6,
    gap: 28,
    timeSec: 40,
    points: [
      {x:42,  y:305},
      {x:42,  y:58},
      {x:138, y:58},
      {x:138, y:305},
      {x:236, y:305},
      {x:236, y:58},
      {x:334, y:180},
      {x:444, y:58},
      {x:444, y:305}
    ]
  }
];

// --------------------------------------------------
// VARIÁVEIS DE ESTADO E REFERÊNCIAS DO JOGO
// --------------------------------------------------
let currentLevel = 0;  // Índice do nível selecionado (0 = Fácil, 1 = Médio, 2 = Difícil)
let lives       = 3;   // Corações de vidas do foguete
let timerSec    = 60;  // Segundos restantes
let timerHandle = null;// Referência do intervalo do cronômetro
let isDragging  = false;// Rastreia se o foguete está sendo arrastado no momento
let gameActive  = false;// Define se o jogo está ativo e aceita interação
let dragOffX    = 0, dragOffY = 0; // Deslocamento de pixels (offset) entre o ponteiro e o centro do foguete
let lastCx = 0, lastCy = 0; // Último centro válido do foguete (para checar o trajeto entre dois movimentos)
let hitCooldown = false; // Evita penalidades duplicadas enquanto o foguete volta à largada
let levelWallHits = 0; // Rastreia a quantidade de colisões com as paredes roxas para estatísticas pedagógicas

// Referências diretas dos Elementos do DOM (HTML)
const arena      = document.getElementById('arena');
const pathSVG    = document.getElementById('path-svg');
const overlay    = document.getElementById('overlay');
const livesEl    = document.getElementById('lives-val');
const levelEl    = document.getElementById('level-val');
const timerEl    = document.getElementById('timer-val');
const ovEmoji    = document.getElementById('ov-emoji');
const ovTitle    = document.getElementById('ov-title');
const ovSub      = document.getElementById('ov-sub');
const ovStatus   = document.getElementById('ov-status');
const btnRestart = document.getElementById('btn-restart');

// --------------------------------------------------
// CONSTRUÇÃO DO CAMINHO SVG
// Desenha o polígono que representa o corredor navegável
// --------------------------------------------------
function buildPath(points, gap) {
  const svgNS = 'http://www.w3.org/2000/svg';
  pathSVG.innerHTML = ''; // Limpa elementos antigos do SVG

  // Fundo do SVG: representa as "paredes" roxas (colisão ao sair do corredor)
  const bg = document.createElementNS(svgNS, 'rect');
  bg.setAttribute('x', 0); bg.setAttribute('y', 0);
  bg.setAttribute('width', 488); bg.setAttribute('height', 360);
  bg.setAttribute('fill', '#EDE7F6'); // Cor suave roxa
  pathSVG.appendChild(bg);

  // Constrói o corredor: desenha retângulos rotacionados e arredondados entre cada ponto do nível
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i], p2 = points[i + 1];
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const len = Math.sqrt(dx*dx + dy*dy); // Calcula a distância entre os dois pontos
    const angle = Math.atan2(dy, dx) * 180 / Math.PI; // Obtém o ângulo de rotação em graus
    const cx = (p1.x + p2.x) / 2, cy = (p1.y + p2.y) / 2; // Ponto médio do segmento

    const seg = document.createElementNS(svgNS, 'rect');
    seg.setAttribute('x', cx - len/2);
    seg.setAttribute('y', cy - gap/2);
    seg.setAttribute('width', len);
    seg.setAttribute('height', gap);
    seg.setAttribute('rx', gap/2); // Arredonda as pontas para visual lúdico fluido
    seg.setAttribute('fill', '#E8F4FD'); // Cor azul do caminho
    seg.setAttribute('stroke', '#74B9FF'); // Borda azul escuro
    seg.setAttribute('stroke-width', '3');
    seg.setAttribute('transform', `rotate(${angle},${cx},${cy})`);
    pathSVG.appendChild(seg);

    // Junção circular nos cantos para suavizar dobras e evitar glitches de colisão
    if (i > 0) {
      const junc = document.createElementNS(svgNS, 'circle');
      junc.setAttribute('cx', p1.x); junc.setAttribute('cy', p1.y);
      junc.setAttribute('r', gap/2 + 1);
      junc.setAttribute('fill', '#E8F4FD');
      junc.setAttribute('stroke', '#74B9FF');
      junc.setAttribute('stroke-width', '3');
      pathSVG.appendChild(junc);
    }
  }

  // Linha tracejada indicativa no meio do caminho para ajudar a criança na orientação
  const arrowPath = points.map((p,i) => (i===0?'M':'L')+p.x+' '+p.y).join(' ');
  const arrow = document.createElementNS(svgNS, 'path');
  arrow.setAttribute('d', arrowPath);
  arrow.setAttribute('fill', 'none');
  arrow.setAttribute('stroke', '#74B9FF');
  arrow.setAttribute('stroke-width', '1.5');
  arrow.setAttribute('stroke-dasharray', '10 8'); // Efeito de tracejado
  arrow.setAttribute('opacity', '0.5');
  pathSVG.appendChild(arrow);
}

// --------------------------------------------------
// POSICIONAMENTO E SCALING
// Converte coordenadas do SVG (viewBox) para pixels físicos do HTML
// --------------------------------------------------
function vbToPx(vbX, vbY) {
  const rect = arena.getBoundingClientRect();
  const scaleX = rect.width  / 488;
  const scaleY = rect.height / 360;
  return { x: vbX * scaleX, y: vbY * scaleY };
}

/**
 * Cria as bandeiras de Início, Fim e o Foguete nas posições correspondentes do labirinto
 */
function placeZones(points) {
  if (!arena) return;

  // Limpa elementos de zonas anteriores
  document.querySelectorAll('.zone, #draggable').forEach(e => e.remove());

  const start = points[0];
  const end   = points[points.length - 1];

  // Zona inicial (Bandeira 🏁)
  const zStart = document.createElement('div');
  zStart.className = 'zone zone-start';
  zStart.textContent = '🏁';
  const ps = vbToPx(start.x, start.y);
  zStart.style.left = (ps.x - 27) + 'px';
  zStart.style.top  = (ps.y - 27) + 'px';
  arena.appendChild(zStart);

  // Zona final (Estrela ⭐)
  const zEnd = document.createElement('div');
  zEnd.className = 'zone zone-end';
  zEnd.id = 'zone-end';
  zEnd.textContent = '⭐';
  const pe = vbToPx(end.x, end.y);
  zEnd.style.left = (pe.x - 27) + 'px';
  zEnd.style.top  = (pe.y - 27) + 'px';
  arena.appendChild(zEnd);

  // Foguete Arrastável (🚀)
  const drag = document.createElement('div');
  drag.id = 'draggable';
  drag.setAttribute('draggable', 'true');
  drag.textContent = '🚀';
  drag.style.left = (ps.x - 22) + 'px';
  drag.style.top  = (ps.y - 22) + 'px';
  drag.style.cursor = 'grab';
  arena.appendChild(drag);

  // Evita interrupções do drag-and-drop nativo do navegador
  drag.addEventListener('dragstart', (e) => e.preventDefault());

  // Associa eventos de arrastar para mouse, toques de tela e ponteiros (mobile e desktop)
  drag.addEventListener('mousedown', onDragStart);
  drag.addEventListener('touchstart', onDragStart, { passive: false });
  drag.addEventListener('pointerdown', onDragStart);
}

// --------------------------------------------------
// CÁLCULO DE DETECÇÃO DE COLISÃO
// Verifica se o centro do foguete está dentro das bordas do caminho
// --------------------------------------------------
function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const apx = px - ax, apy = py - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) return Math.sqrt(apx * apx + apy * apy);

  // Calcula a projeção do ponto no segmento
  const t = Math.max(0, Math.min(1, (apx*abx + apy*aby) / lenSq));
  const dx = px - (ax + t*abx);
  const dy = py - (ay + t*aby);
  return Math.sqrt(dx*dx + dy*dy); // Distância real
}

/**
 * Retorna true se a coordenada do foguete está no corredor navegável do nível
 */
function isInsidePath(cx, cy) {
  if (!arena) return false;
  const rect = arena.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return true;

  // Converte pixel do DOM de volta para o sistema de coordenadas do SVG viewBox (488x360)
  const scaleX = 488 / rect.width;
  const scaleY = 360 / rect.height;
  const vx = cx * scaleX;
  const vy = cy * scaleY;

  const lv  = LEVELS[currentLevel] || LEVELS[0];
  const pts = lv.points;
  const halfGap = (lv.gap / 2) + 3; // Margem de tolerância suave para precisão e fluidez no toque/mouse

  // Verifica se o ponto está a uma distância menor do que a metade da largura do caminho em qualquer segmento
  for (let i = 0; i < pts.length - 1; i++) {
    const d = pointToSegmentDist(vx, vy, pts[i].x, pts[i].y, pts[i+1].x, pts[i+1].y);
    if (!isNaN(d) && d <= halfGap) return true;
  }
  return false; // Fora do caminho (colidiu)
}

/**
 * Retorna true se o foguete alcançou a estrela final
 */
function isAtEnd(cx, cy) {
  const lv  = LEVELS[currentLevel] || LEVELS[0];
  const end = lv.points[lv.points.length - 1];
  const pe  = vbToPx(end.x, end.y);
  const dx  = cx - pe.x, dy = cy - pe.y;
  return Math.sqrt(dx*dx + dy*dy) < 30; // Tolerância de aproximação
}

// --------------------------------------------------
// FLUXO DE EVENTOS DO ARRASTO (DRAG)
// --------------------------------------------------

/**
 * Acionado ao clicar/tocar no foguete
 */
function onDragStart(e) {
  if (!gameActive || hitCooldown || isDragging) return;
  if (e && e.cancelable) e.preventDefault();

  const drag = document.getElementById('draggable');
  if (!drag) return;

  isDragging = true;
  drag.classList.add('dragging'); // Escala levemente o foguete
  drag.style.cursor = 'grabbing';

  // Coordenada absoluta de clique/toque/pointer
  const clientX = (e.touches && e.touches.length > 0) ? e.touches[0].clientX : (e.clientX !== undefined ? e.clientX : 0);
  const clientY = (e.touches && e.touches.length > 0) ? e.touches[0].clientY : (e.clientY !== undefined ? e.clientY : 0);
  const rect = drag.getBoundingClientRect();
  
  // Offset exato em relação à borda superior/esquerda do elemento para evitar saltos indevidos
  dragOffX = clientX - rect.left;
  dragOffY = clientY - rect.top;

  // Guarda o centro atual do foguete (coordenadas relativas à arena)
  const arenaRect0 = arena.getBoundingClientRect();
  lastCx = rect.left + rect.width / 2 - arenaRect0.left;
  lastCy = rect.top + rect.height / 2 - arenaRect0.top;

  // Escuta movimentos em nível de janela (document) para evitar perda de foco rápido
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup',   onDragEnd);
  document.addEventListener('touchmove', onDragMove, { passive: false });
  document.addEventListener('touchend',  onDragEnd);
  document.addEventListener('pointermove', onDragMove);
  document.addEventListener('pointerup',   onDragEnd);
  document.addEventListener('pointercancel', onDragEnd);
  document.addEventListener('touchcancel', onDragEnd);
  window.addEventListener('blur', onDragEnd);
  document.documentElement.addEventListener('mouseleave', onPointerLeavePage);
}

/**
 * Se o ponteiro sai da página durante o arrasto, o foguete saiu dos limites: conta como erro
 */
function onPointerLeavePage() {
  if (isDragging && gameActive) onHitWall();
}

/**
 * Verifica se todo o trajeto entre dois centros permanece dentro do caminho.
 * Amostra pontos a cada poucos pixels para que movimentos rápidos não "atravessem" as paredes.
 */
function isTrajectoryInside(x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 4));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!isInsidePath(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
  }
  return true;
}

/**
 * Atualiza a posição do foguete e valida colisões
 */
function onDragMove(e) {
  if (!isDragging) return;
  if (e && e.cancelable) e.preventDefault();

  const drag = document.getElementById('draggable');
  if (!drag || !arena) return;

  const arenaRect = arena.getBoundingClientRect();
  const clientX = (e.touches && e.touches.length > 0) ? e.touches[0].clientX : (e.clientX !== undefined ? e.clientX : 0);
  const clientY = (e.touches && e.touches.length > 0) ? e.touches[0].clientY : (e.clientY !== undefined ? e.clientY : 0);

  // Novas posições baseadas na arena e no offset exato de clique
  const newLeft = clientX - arenaRect.left - dragOffX;
  const newTop  = clientY - arenaRect.top  - dragOffY;

  // Centro do foguete (coordenadas relativas à arena)
  const cx = newLeft + 22, cy = newTop + 22;

  // Sair dos limites da arena é uma falha (antes o foguete era apenas "preso" na borda)
  if (cx < 0 || cy < 0 || cx > arenaRect.width || cy > arenaRect.height) {
    onHitWall();
    return;
  }

  drag.style.left = newLeft + 'px';
  drag.style.top  = newTop  + 'px';

  // Valida colisão com as paredes em todas as fases, incluindo o trajeto desde o último movimento
  if (!isTrajectoryInside(lastCx, lastCy, cx, cy)) {
    onHitWall();
    return;
  }
  lastCx = cx; lastCy = cy;

  // Checa se alcançou o alvo durante a movimentação
  if (isAtEnd(cx, cy)) {
    onWin();
  }
}

/**
 * Solta o arrasto e limpa os listeners temporários da tela com validação da Drop Zone na Fase 3
 */
function stopDrag() {
  if (!isDragging) return false;
  isDragging = false;
  const drag = document.getElementById('draggable');
  if (drag) {
    drag.classList.remove('dragging');
    drag.style.cursor = 'grab';
  }
  document.removeEventListener('mousemove', onDragMove);
  document.removeEventListener('mouseup',   onDragEnd);
  document.removeEventListener('touchmove', onDragMove);
  document.removeEventListener('touchend',  onDragEnd);
  document.removeEventListener('pointermove', onDragMove);
  document.removeEventListener('pointerup',   onDragEnd);
  document.removeEventListener('pointercancel', onDragEnd);
  document.removeEventListener('touchcancel', onDragEnd);
  window.removeEventListener('blur', onDragEnd);
  document.documentElement.removeEventListener('mouseleave', onPointerLeavePage);
  return true;
}

/**
 * Acionado quando o jogador solta o foguete
 */
function onDragEnd(e) {
  if (!stopDrag()) return;
  const drag = document.getElementById('draggable');

  // Validação ao Soltar (Drop Zone) para fases avançadas (3 a 6 estrelas)
  if (gameActive && currentLevel >= 2 && drag) {
    const dragRect = drag.getBoundingClientRect();
    const dragCenter = {
      x: dragRect.left + dragRect.width / 2,
      y: dragRect.top  + dragRect.height / 2
    };

    const zEnd = document.getElementById('zone-end');
    let isTarget = false;

    if (zEnd) {
      const endRect = zEnd.getBoundingClientRect();
      if (
        dragCenter.x >= endRect.left &&
        dragCenter.x <= endRect.right &&
        dragCenter.y >= endRect.top &&
        dragCenter.y <= endRect.bottom
      ) {
        isTarget = true;
      } else {
        const elemAtPoint = document.elementFromPoint(dragCenter.x, dragCenter.y);
        if (elemAtPoint && (elemAtPoint.id === 'zone-end' || elemAtPoint.closest('#zone-end'))) {
          isTarget = true;
        }
      }
    }

    const arenaRect = arena.getBoundingClientRect();
    const cx = dragRect.left + 22 - arenaRect.left;
    const cy = dragRect.top  + 22 - arenaRect.top;

    if (isTarget || isAtEnd(cx, cy)) {
      onWin();
    } else {
      // Soltou fora do alvo na Fase 3: aplica penalidade e retorna à largada
      onHitWall();
    }
  }
}

// --------------------------------------------------
// CONSEQUÊNCIAS DE COLISÃO E VITÓRIA
// --------------------------------------------------

/**
 * Função de encerramento da partida (registra dados do paciente e pontuação)
 */
function finalizarPartida(nome_paciente, pontuacao, duracao_segundos) {
  const patientName = nome_paciente || (localStorage.getItem('letrix_user') || 'Convidado');
  const score = pontuacao !== undefined ? pontuacao : 100;
  const duration = duracao_segundos !== undefined ? duracao_segundos : (LEVELS[currentLevel].timeSec - timerSec);

  if (typeof trackDragAttempt === 'function') {
    trackDragAttempt(true, levelWallHits, duration);
  }

  if (typeof salvarPartida === 'function') {
    salvarPartida({
      user: patientName,
      jogo: 'Letrix Arrastar',
      resultado: 'Vitória',
      pontos: score,
      tempo: duration,
      acertos: 1,
      erros: levelWallHits,
      dicas: 0,
      detalhes: `Dificuldade: ${LEVELS[currentLevel].name} | Batidas na parede: ${levelWallHits}`
    });
  } else if (typeof salvarResultadoAPI === 'function') {
    salvarResultadoAPI(patientName, 'Letrix Arrastar', score, duration);
  }
}

/**
 * Acionado ao colidir com as paredes roxas
 */
function onHitWall() {
  if (!gameActive || hitCooldown) return;
  hitCooldown = true;
  stopDrag(); // Cancela o arrasto imediatamente (sem validar a soltura)

  lives--; // Desconta vida
  levelWallHits++; // Incrementa contador de colisões para métricas
  livesEl.textContent = lives;

  const drag = document.getElementById('draggable');
  if (drag) drag.classList.add('error'); // Vibração e piscar vermelho por CSS

  // Aciona vibração nativa do celular (se compatível)
  if (navigator.vibrate) navigator.vibrate(200);

  setTimeout(() => {
    if (drag) drag.classList.remove('error');
    resetDraggable(); // Retorna o foguete para a largada
    hitCooldown = false;

    if (lives <= 0) {
      gameOver(); // Se ficar sem vidas, fim de jogo
    }
  }, 600);
}

/**
 * Acionado ao guiar o foguete com sucesso até o fim
 */
function onWin() {
  if (!gameActive) return;
  gameActive = false;
  clearInterval(timerHandle); // Pausa cronômetro
  stopDrag();

  const drag = document.getElementById('draggable');
  if (drag) drag.classList.add('win'); // Efeito CSS de giro e sucesso verde

  const timeTaken = LEVELS[currentLevel].timeSec - timerSec;
  const patientName = localStorage.getItem('letrix_user') || 'Convidado';
  const finalScore = Math.max(100 - (levelWallHits * 10), 10);

  // Registra e finaliza a partida com os dados do paciente e a pontuação
  finalizarPartida(patientName, finalScore, timeTaken);

  setTimeout(() => {
    launchConfetti(); // Confetes
    showOverlay(true); // Exibe overlay de avanço
  }, 600);
}

/**
 * Acionado sob derrota (sem vidas ou sem tempo)
 */
function gameOver() {
  gameActive = false;
  clearInterval(timerHandle);

  // Registra a derrota no Dashboard do Portal Pedagógico
  if (typeof trackDragAttempt === 'function') {
    const timeTaken = LEVELS[currentLevel].timeSec - timerSec;
    trackDragAttempt(false, levelWallHits, timeTaken);
  }

  // Registra a partida jogada com derrota no banco de dados IndexedDB
  if (typeof salvarPartida === 'function') {
    const timeTaken = LEVELS[currentLevel].timeSec - timerSec;
    salvarPartida({
      jogo: 'Letrix Arrastar',
      resultado: 'Derrota',
      tempo: timeTaken,
      acertos: 0,
      erros: Math.max(1, levelWallHits),
      dicas: 0,
      detalhes: `Dificuldade: ${LEVELS[currentLevel].name} | Batidas na parede: ${levelWallHits} | Vidas ou tempo esgotado`
    });
  }

  showOverlay(false);
}

// --------------------------------------------------
// INTERFAZ DO MODAL OVERLAY
// --------------------------------------------------
function showOverlay(win) {
  ovEmoji.textContent = win ? '🎉' : '😢';
  ovTitle.textContent = win ? 'Arrasou!'   : 'Que pena!';
  
  if (win) {
    if (currentLevel < LEVELS.length - 1) {
      // Avanço Progressivo de Fase
      ovSub.textContent = `Você concluiu a fase ${LEVELS[currentLevel].name}! Excelente coordenação! 🚀`;
      ovStatus.textContent = `Fase ${currentLevel + 1} de ${LEVELS.length} Concluída!`;
      ovStatus.className = 'ov-status ok';
      btnRestart.className = 'btn-restart ok';
      btnRestart.textContent = '🚀 Próxima Fase ➜';
      btnRestart.onclick = () => {
        currentLevel++; // Avança nível
        // Atualiza a seleção visual dos chips de dificuldade
        document.querySelectorAll('.lv-chip').forEach((c, idx) => {
          if (idx === currentLevel) c.classList.add('active');
          else c.classList.remove('active');
        });
        initGame();
      };
    } else {
      // Concluiu todos os níveis
      ovSub.textContent = 'Parabéns! Você concluiu todos os caminhos do Letrix Arrastar!';
      ovStatus.textContent = 'Vitória Total! ⭐';
      ovStatus.className = 'ov-status ok';
      btnRestart.className = 'btn-restart ok';
      btnRestart.textContent = '🔄 Jogar de Novo';
      btnRestart.onclick = () => {
        currentLevel = 0; // Reinicia no fácil
        document.querySelectorAll('.lv-chip').forEach((c, idx) => {
          if (idx === 0) c.classList.add('active');
          else c.classList.remove('active');
        });
        initGame();
      };
    }
  } else {
    // Derrota
    ovSub.textContent = 'Suas vidas acabaram. Tente de novo!';
    ovStatus.textContent = 'Fim de jogo';
    ovStatus.className = 'ov-status fail';
    btnRestart.className = 'btn-restart fail';
    btnRestart.textContent = '🔄 Tentar de novo';
    btnRestart.onclick = () => {
      initGame();
    };
  }
  overlay.classList.add('show');
}

/**
 * Retorna o foguete para a posição inicial de largada
 */
function resetDraggable() {
  const drag = document.getElementById('draggable');
  if (!drag) return;
  const lv = LEVELS[currentLevel] || LEVELS[0];
  const start = lv.points[0];
  const ps = vbToPx(start.x, start.y);
  drag.style.left = (ps.x - 22) + 'px';
  drag.style.top  = (ps.y - 22) + 'px';
}

// --------------------------------------------------
// INICIALIZAÇÃO DA PARTIDA
// --------------------------------------------------
function initGame() {
  overlay.classList.remove('show');
  const lv = LEVELS[currentLevel] || LEVELS[0];

  lives    = 3; // Inicializa corações
  levelWallHits = 0; // Reseta colisões do nível
  timerSec = lv.timeSec; // Ajusta cronômetro da dificuldade
  gameActive = true;
  stopDrag();
  hitCooldown = false;

  livesEl.textContent = lives;
  levelEl.textContent = currentLevel + 1;
  timerEl.textContent = timerSec;
  timerEl.style.color = '';

  // Reconstrói a pista SVG
  buildPath(lv.points, lv.gap);

  // Posiciona as zonas imediatamente e recalcula após animação do DOM
  placeZones(lv.points);
  requestAnimationFrame(() => {
    placeZones(lv.points);
  });

  // Timer
  clearInterval(timerHandle);
  timerHandle = setInterval(() => {
    timerSec--;
    timerEl.textContent = timerSec;
    if (timerSec <= 10) timerEl.style.color = '#e17055'; // Fica vermelho sob urgência
    if (timerSec <= 0) {
      clearInterval(timerHandle);
      lives = 0;
      livesEl.textContent = 0;
      gameOver();
    }
  }, 1000);
}

// --------------------------------------------------
// CONFETES RITMADOS
// --------------------------------------------------
function launchConfetti() {
  const wrap = document.getElementById('conf-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  wrap.classList.add('show');
  const cols = ['#FF6B6B','#55EFC4','#FDCB6E','#A29BFE','#74B9FF','#FD79A8'];
  for (let i = 0; i < 55; i++) {
    const c = document.createElement('div');
    c.className = 'conf';
    c.style.left = Math.random() * 100 + '%';
    c.style.top  = '-20px';
    c.style.background = cols[Math.floor(Math.random() * cols.length)];
    const s = 6 + Math.random() * 9;
    c.style.width  = s + 'px';
    c.style.height = s + 'px';
    c.style.animationDelay    = (Math.random() * 0.8) + 's';
    c.style.animationDuration = (0.9 + Math.random() * 0.7) + 's';
    wrap.appendChild(c);
  }
  setTimeout(() => wrap.classList.remove('show'), 2500);
}

// --------------------------------------------------
// CONFIGURAÇÃO DOS EVENTOS DOM E REDIMENSIONAMENTO
// --------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // Configura seletores de chips de dificuldade
  document.querySelectorAll('.lv-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.lv-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentLevel = parseInt(chip.dataset.lv);
      initGame();
    });
  });

  // Redesenha e recalcula posições caso a janela mude de tamanho (essencial para compatibilidade de ecrã)
  window.addEventListener('resize', () => {
    const lv = LEVELS[currentLevel];
    buildPath(lv.points, lv.gap);
    requestAnimationFrame(() => placeZones(lv.points));
  });

  // Inicializa o jogo de arrastar
  initGame();
});
