/**
 * LETRIX – Módulo de Análise Clínica e Gráficos para a Área da Profissional
 *
 * Gera indicadores de nível de atenção, erros, acertos e gráficos SVG interativos
 * (100% offline, sem dependências externas) para apoiar a psicóloga na avaliação
 * comportamental/cognitiva e elaboração de laudos.
 */
(function () {
  'use strict';

  const GAME_KEYS = [
    'Letrix Palavras',
    'Letrix Arrastar',
    'Letrix Memória',
    'Letrix Sudoku',
    'Letrix Enigmas',
    'Letrix Velha'
  ];

  const GAME_META = {
    'Letrix Palavras': {
      short: 'Palavras',
      domain: 'Fonológico / Ortográfico',
      shortDomain: 'Fonológico',
      color: '#EA580C'
    },
    'Letrix Arrastar': {
      short: 'Arrastar',
      domain: 'Visuomotor / Controle Inibitório',
      shortDomain: 'Visuomotor',
      color: '#5B5CE6'
    },
    'Letrix Memória': {
      short: 'Memória',
      domain: 'Memória de Trabalho / Seletiva',
      shortDomain: 'Memória Trab.',
      color: '#0F9D7A'
    },
    'Letrix Sudoku': {
      short: 'Sudoku',
      domain: 'Atenção Concentrada / Lógica',
      shortDomain: 'Conc. / Lógica',
      color: '#7C3AED'
    },
    'Letrix Enigmas': {
      short: 'Enigmas',
      domain: 'Compreensão / Raciocínio Verbal',
      shortDomain: 'Raciocínio',
      color: '#D97706'
    },
    'Letrix Velha': {
      short: 'Velha',
      domain: 'Planejamento Executivo',
      shortDomain: 'Executivo',
      color: '#2563EB'
    }
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function isNum(v) {
    return typeof v === 'number' && !Number.isNaN(v);
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatShortDate(ts) {
    if (!ts) return '--';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '--';
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    return `${dia}/${mes}`;
  }

  function formatFullDate(ts) {
    if (!ts) return '--';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '--';
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano} ${h}:${m}`;
  }

  function classifyAttention(score) {
    if (score === null || score === undefined) {
      return {
        label: 'Sem dados suficientes',
        shortLabel: 'Sem dados',
        color: '#64748B',
        bg: '#F1F5F9'
      };
    }
    if (score >= 75) {
      return {
        label: 'Atenção Sustentada (Elevada)',
        shortLabel: 'Elevada',
        color: '#0F9D7A',
        bg: '#E6F7F2'
      };
    }
    if (score >= 50) {
      return {
        label: 'Atenção Moderada / Oscilante',
        shortLabel: 'Oscilante',
        color: '#D97706',
        bg: '#FEF6E7'
      };
    }
    return {
      label: 'Atenção Reduzida / Dispersão',
      shortLabel: 'Reduzida',
      color: '#DC4C64',
      bg: '#FDECEF'
    };
  }

  /**
   * Extrai acertos, erros, dicas e nível de atenção (0-100) de uma partida,
   * compatível tanto com registros novos estruturados quanto com registros legados.
   */
  function extractMatchMetrics(p) {
    const jogo = p && p.jogo ? p.jogo : 'Letrix';
    const det = String((p && p.detalhes) || '');
    const res = String((p && p.resultado) || '');
    const tempo = Math.max(0, Number(p && (p.tempo ?? p.tempoSec)) || 0);
    const isWin = res === 'Vitória';

    let acertos = 0;
    let erros = 0;
    let dicas = 0;
    let empates = 0;
    let atencao = 50;

    if (jogo === 'Letrix Palavras') {
      acertos = isNum(p.acertos) ? p.acertos : (isWin ? 1 : 0);
      dicas = isNum(p.dicas) ? p.dicas : (/Dica:\s*Sim/i.test(det) ? 1 : 0);
      erros = isNum(p.erros) ? p.erros : (isWin ? 0 : 1);
      const base = isWin ? 100 : (res === 'Pulou' ? 35 : 20);
      atencao = clamp(Math.round(base - erros * 15 - dicas * 12 - (tempo >= 25 ? 10 : 0)), 10, 100);
    } else if (jogo === 'Letrix Arrastar') {
      const wallMatch = det.match(/Batidas na parede:\s*(\d+)/i);
      const wallHits = isNum(p.erros) ? p.erros : (wallMatch ? parseInt(wallMatch[1], 10) : 0);
      acertos = isNum(p.acertos) ? p.acertos : (isWin ? 1 : 0);
      erros = isNum(p.erros) ? p.erros : (isWin ? wallHits : Math.max(1, wallHits));
      const base = isWin ? 100 : 35;
      atencao = clamp(Math.round(base - wallHits * 18), 10, 100);
    } else if (jogo === 'Letrix Memória') {
      const pairsMatch = det.match(/(\d+)\s*pares/i);
      const movesMatch = det.match(/Jogadas:\s*(\d+)/i);
      const pairs = pairsMatch ? parseInt(pairsMatch[1], 10) : 4;
      const moves = movesMatch ? parseInt(movesMatch[1], 10) : pairs;
      acertos = isNum(p.acertos) ? p.acertos : (isWin ? pairs : Math.max(0, Math.min(pairs - 1, Math.floor(moves / 2))));
      erros = isNum(p.erros) ? p.erros : (isWin ? Math.max(0, moves - pairs) : Math.max(1, moves - acertos));
      const eff = acertos / Math.max(1, acertos + erros);
      atencao = clamp(Math.round(isWin ? (45 + 55 * eff) : (20 + 35 * eff)), 10, 100);
    } else if (jogo === 'Letrix Sudoku') {
      const errMatch = det.match(/Erros:\s*(\d+)/i);
      const hintMatch = det.match(/Dicas usadas:\s*(\d+)/i);
      erros = isNum(p.erros) ? p.erros : (errMatch ? parseInt(errMatch[1], 10) : 0);
      dicas = isNum(p.dicas) ? p.dicas : (hintMatch ? parseInt(hintMatch[1], 10) : 0);
      const is6x6 = /6×6|6x6/i.test(det);
      acertos = isNum(p.acertos) ? p.acertos : (isWin ? (is6x6 ? 16 : 7) : 0);
      atencao = clamp(Math.round((isWin ? 100 : 40) - erros * 10 - dicas * 10), 15, 100);
    } else if (jogo === 'Letrix Enigmas') {
      const acMatch = det.match(/Acertos:\s*(\d+)\s*\/\s*(\d+)/i);
      const pisMatch = det.match(/Pistas:\s*(\d+)/i);
      const parsedOk = acMatch ? parseInt(acMatch[1], 10) : (isWin ? 5 : 0);
      const parsedTotal = acMatch ? parseInt(acMatch[2], 10) : 5;
      acertos = isNum(p.acertos) ? p.acertos : parsedOk;
      erros = isNum(p.erros) ? p.erros : (isWin ? 0 : Math.max(1, parsedTotal - acertos));
      dicas = isNum(p.dicas) ? p.dicas : (pisMatch ? parseInt(pisMatch[1], 10) : 0);
      const ratio = acertos / Math.max(1, acertos + erros);
      atencao = clamp(Math.round(ratio * 100 - dicas * 7 + (isWin && erros === 0 ? 5 : 0)), 10, 100);
    } else if (jogo === 'Letrix Velha') {
      const isDraw = res === 'Empate';
      const isP2 = res === 'Vitória Jogador 2';
      acertos = isNum(p.acertos) ? p.acertos : (isWin ? 1 : 0);
      erros = isNum(p.erros) ? p.erros : (res === 'Derrota' ? 1 : 0);
      empates = isNum(p.empates) ? p.empates : (isDraw ? 1 : 0);
      atencao = isWin ? (tempo > 0 && tempo <= 45 ? 95 : 90) : (isDraw ? 76 : (isP2 ? 65 : 38));
    }

    return {
      jogo,
      timestamp: Number(p && p.timestamp) || 0,
      tempo,
      resultado: res,
      acertos,
      erros,
      dicas,
      empates,
      atencao
    };
  }

  /**
   * Consolida todas as sessões e estatísticas do usuário em indicadores clínicos
   */
  function analyzeUserPerformance(user, stats) {
    const rawPartidas = Array.isArray(user && user.partidas) ? user.partidas : [];
    const sessions = rawPartidas
      .map(extractMatchMetrics)
      .sort((a, b) => a.timestamp - b.timestamp);

    const byGame = {};
    GAME_KEYS.forEach((g) => {
      byGame[g] = {
        jogo: g,
        meta: GAME_META[g],
        played: 0,
        acertos: 0,
        erros: 0,
        dicas: 0,
        empates: 0,
        totalTimeSec: 0,
        attentionSum: 0,
        avgAttention: null,
        accuracyPct: null,
        avgTimeSec: 0
      };
    });

    sessions.forEach((s) => {
      const bucket = byGame[s.jogo];
      if (!bucket) return;
      bucket.played += 1;
      bucket.acertos += s.acertos;
      bucket.erros += s.erros;
      bucket.dicas += s.dicas;
      bucket.empates += s.empates;
      bucket.totalTimeSec += s.tempo;
      bucket.attentionSum += s.atencao;
    });

    // Complementa com stats agregadas do localStorage caso existam partidas sem registro no IndexedDB
    if (stats) {
      reconcileFromStats(byGame, stats);
    }

    let activeGames = 0;
    let totalAcertos = 0;
    let totalErros = 0;
    let totalDicas = 0;
    let totalPlayed = 0;
    let totalTimeSec = 0;
    let gameAttentionSum = 0;

    GAME_KEYS.forEach((g) => {
      const b = byGame[g];
      if (b.played > 0) {
        activeGames += 1;
        if (b.avgAttention === null) {
          b.avgAttention = clamp(Math.round(b.attentionSum / b.played), 0, 100);
        }
        const denom = b.acertos + b.erros;
        b.accuracyPct = denom > 0 ? Math.round((b.acertos / denom) * 100) : (b.empates > 0 ? 50 : 0);
        b.avgTimeSec = Math.round(b.totalTimeSec / b.played);
        gameAttentionSum += b.avgAttention;
      }
      totalAcertos += b.acertos;
      totalErros += b.erros;
      totalDicas += b.dicas;
      totalPlayed += b.played;
      totalTimeSec += b.totalTimeSec;
    });

    let attentionIndex = null;
    if (sessions.length > 0) {
      const sum = sessions.reduce((acc, s) => acc + s.atencao, 0);
      attentionIndex = Math.round(sum / sessions.length);
    } else if (activeGames > 0) {
      attentionIndex = Math.round(gameAttentionSum / activeGames);
    }

    const totalAttempts = totalAcertos + totalErros;
    const accuracyPct = totalAttempts > 0 ? Math.round((totalAcertos / totalAttempts) * 100) : null;
    const avgTimeSec = totalPlayed > 0 ? Math.round(totalTimeSec / totalPlayed) : 0;

    let trendDelta = null;
    if (sessions.length >= 4) {
      const mid = Math.floor(sessions.length / 2);
      const firstHalf = sessions.slice(0, mid);
      const secondHalf = sessions.slice(mid);
      const avg1 = firstHalf.reduce((acc, s) => acc + s.atencao, 0) / firstHalf.length;
      const avg2 = secondHalf.reduce((acc, s) => acc + s.atencao, 0) / secondHalf.length;
      trendDelta = Math.round(avg2 - avg1);
    }

    const attClass = classifyAttention(attentionIndex);

    const analysis = {
      sessions,
      byGame,
      global: {
        attentionIndex,
        attentionClass: attClass,
        totalAcertos,
        totalErros,
        totalDicas,
        totalPlayed,
        accuracyPct,
        avgTimeSec,
        activeGames,
        trendDelta
      },
      synthesis: []
    };

    analysis.synthesis = buildClinicalSynthesis(analysis);
    return analysis;
  }

  function reconcileFromStats(byGame, stats) {
    const sp = stats.spelling || {};
    if ((sp.played || 0) > byGame['Letrix Palavras'].played) {
      const b = byGame['Letrix Palavras'];
      b.played = sp.played || 0;
      b.acertos = Math.max(b.acertos, sp.correct || 0);
      const fallbackErr = Math.max(0, (sp.played || 0) - (sp.correct || 0));
      b.erros = Math.max(b.erros, sp.errors || fallbackErr);
      b.dicas = Math.max(b.dicas, sp.hintsUsed || 0);
      b.totalTimeSec = Math.max(b.totalTimeSec, sp.totalTimeSec || 0);
      const firstTryRatio = b.played > 0 ? (sp.correctFirstTry || 0) / b.played : 0;
      const accRatio = b.played > 0 ? b.acertos / b.played : 0;
      b.avgAttention = clamp(Math.round(accRatio * 75 + firstTryRatio * 25), 10, 100);
    }

    const dg = stats.drag || {};
    if ((dg.played || 0) > byGame['Letrix Arrastar'].played) {
      const b = byGame['Letrix Arrastar'];
      b.played = dg.played || 0;
      b.acertos = Math.max(b.acertos, dg.wins || 0);
      b.erros = Math.max(b.erros, dg.wallHits || 0);
      b.totalTimeSec = Math.max(b.totalTimeSec, dg.totalTimeSec || 0);
      const avgHits = b.played > 0 ? b.erros / b.played : 0;
      const winRate = b.played > 0 ? b.acertos / b.played : 0;
      b.avgAttention = clamp(Math.round(winRate * 75 + Math.max(0, 25 - avgHits * 10)), 10, 100);
    }

    const me = stats.memory || {};
    if ((me.played || 0) > byGame['Letrix Memória'].played) {
      const b = byGame['Letrix Memória'];
      b.played = me.played || 0;
      const estMatches = me.matches || ((me.wins || 0) * 4);
      const estWrong = me.wrongPairs || Math.max(0, (me.totalMoves || 0) - estMatches);
      b.acertos = Math.max(b.acertos, estMatches);
      b.erros = Math.max(b.erros, estWrong);
      b.totalTimeSec = Math.max(b.totalTimeSec, me.totalTimeSec || 0);
      const eff = (b.acertos + b.erros) > 0 ? b.acertos / (b.acertos + b.erros) : 0.5;
      b.avgAttention = clamp(Math.round(35 + eff * 65), 10, 100);
    }

    const su = stats.sudoku || {};
    if ((su.played || 0) > byGame['Letrix Sudoku'].played) {
      const b = byGame['Letrix Sudoku'];
      b.played = su.played || 0;
      b.acertos = Math.max(b.acertos, (su.wins || 0) * 8);
      b.erros = Math.max(b.erros, su.mistakes || 0);
      b.dicas = Math.max(b.dicas, su.hintsUsed || 0);
      b.totalTimeSec = Math.max(b.totalTimeSec, su.totalTimeSec || 0);
      const avgErr = b.played > 0 ? b.erros / b.played : 0;
      b.avgAttention = clamp(Math.round(95 - avgErr * 10), 15, 100);
    }

    const en = stats.enigmas || {};
    if ((en.played || 0) > byGame['Letrix Enigmas'].played) {
      const b = byGame['Letrix Enigmas'];
      b.played = en.played || 0;
      b.acertos = Math.max(b.acertos, en.correctAnswers || 0);
      const estErr = en.wrongAnswers || Math.max(0, (en.played || 0) - (en.wins || 0));
      b.erros = Math.max(b.erros, estErr);
      b.dicas = Math.max(b.dicas, en.hintsUsed || 0);
      const ratio = (b.acertos + b.erros) > 0 ? b.acertos / (b.acertos + b.erros) : 0.5;
      b.avgAttention = clamp(Math.round(ratio * 100 - (b.dicas / Math.max(1, b.played)) * 5), 10, 100);
    }

    const ve = stats.velha || {};
    if ((ve.played || 0) > byGame['Letrix Velha'].played) {
      const b = byGame['Letrix Velha'];
      b.played = ve.played || 0;
      b.acertos = Math.max(b.acertos, ve.wins || 0);
      b.erros = Math.max(b.erros, ve.losses || 0);
      b.empates = Math.max(b.empates, ve.draws || 0);
      b.totalTimeSec = Math.max(b.totalTimeSec, ve.totalTimeSec || 0);
      const wScore = (b.acertos * 92 + b.empates * 76 + b.erros * 38) / Math.max(1, b.played);
      b.avgAttention = clamp(Math.round(wScore), 15, 100);
    }
  }

  /**
   * Gera síntese interpretativa objetiva para apoiar a psicóloga na construção de laudos
   */
  function buildClinicalSynthesis(analysis) {
    const { global, byGame, sessions } = analysis;
    const items = [];

    if (global.totalPlayed === 0 || global.attentionIndex === null) {
      items.push({
        icon: 'ℹ️',
        tone: 'neutral',
        title: 'Aguardando registros de atividade',
        text: 'Este usuário ainda não possui partidas registradas. Assim que realizar sessões nos jogos, os gráficos de atenção, erros e acertos serão preenchidos automaticamente.'
      });
      return items;
    }

    items.push({
      icon: '🎯',
      tone: global.attentionIndex >= 75 ? 'positive' : (global.attentionIndex >= 50 ? 'warning' : 'alert'),
      title: `Índice Geral de Atenção: ${global.attentionIndex}% (${global.attentionClass.shortLabel})`,
      text: `Considerando ${global.totalPlayed} atividade(s) em ${global.activeGames} domínio(s) cognitivo(s), observa-se ${global.attentionClass.label.toLowerCase()}, com taxa global de acerto de ${global.accuracyPct ?? '--'}% (${global.totalAcertos} acertos e ${global.totalErros} erros).`
    });

    if (global.trendDelta !== null) {
      if (global.trendDelta >= 8) {
        items.push({
          icon: '📈',
          tone: 'positive',
          title: `Evolução positiva ao longo das sessões (+${global.trendDelta}%)`,
          text: `Comparando a primeira metade das sessões com as mais recentes, houve melhora consistente no nível de atenção sustentada, sugerindo boa adaptação e curva de aprendizagem.`
        });
      } else if (global.trendDelta <= -8) {
        items.push({
          icon: '📉',
          tone: 'alert',
          title: `Queda atencional nas sessões recentes (${global.trendDelta}%)`,
          text: `Houve redução do nível de atenção da metade inicial para a final das partidas observadas, padrão compatível com fadiga cognitiva, dispersão ou aumento da dificuldade dos níveis.`
        });
      } else {
        items.push({
          icon: '📊',
          tone: 'neutral',
          title: `Estabilidade atencional (${global.trendDelta >= 0 ? '+' : ''}${global.trendDelta}%)`,
          text: `O desempenho atencional manteve-se estável entre o início e o final do histórico analisado (${sessions.length} sessões cronológicas).`
        });
      }
    }

    const evaluated = GAME_KEYS.map((k) => byGame[k]).filter((b) => b.played > 0);
    if (evaluated.length > 0) {
      const sortedByAtt = [...evaluated].sort((a, b) => (b.avgAttention || 0) - (a.avgAttention || 0));
      const best = sortedByAtt[0];
      const weakest = sortedByAtt[sortedByAtt.length - 1];

      items.push({
        icon: '💪',
        tone: 'positive',
        title: `Domínio com maior desempenho: ${best.meta.domain}`,
        text: `No ${best.jogo}, alcançou ${best.avgAttention}% de atenção média (${best.acertos} acerto(s) e ${best.erros} erro(s) em ${best.played} partida(s)).`
      });

      if (evaluated.length > 1 && weakest.jogo !== best.jogo && (weakest.avgAttention < 75 || weakest.erros > 0)) {
        let obsClinica = '';
        if (weakest.jogo === 'Letrix Arrastar') {
          obsClinica = 'Maior incidência de colisões pode indicar necessidade de trabalhar coordenação visuomotora fina e controle inibitório/impulsividade.';
        } else if (weakest.jogo === 'Letrix Sudoku') {
          obsClinica = 'Conflitos frequentes sugerem atenção oscilante na verificação simultânea de regras (linhas/colunas) ou resposta impulsiva.';
        } else if (weakest.jogo === 'Letrix Memória') {
          obsClinica = 'Pares incorretos recorrentes apontam oportunidade de estimulação da memória de trabalho e rastreamento visual.';
        } else if (weakest.jogo === 'Letrix Palavras') {
          obsClinica = 'Erros ou uso de dicas na grafia indicam foco importante em consciência fonológica e atenção ortográfica.';
        } else if (weakest.jogo === 'Letrix Enigmas') {
          obsClinica = 'Dificuldades em enunciados sugerem atenção à leitura detalhada de pistas e formulação de hipóteses antes de responder.';
        } else {
          obsClinica = 'Derrotas estratégicas sugerem estímulo ao planejamento antecipatório e monitoramento das jogadas do oponente.';
        }

        items.push({
          icon: '🔍',
          tone: weakest.avgAttention < 50 ? 'alert' : 'warning',
          title: `Ponto de atenção clínica: ${weakest.meta.domain}`,
          text: `No ${weakest.jogo}, registrou ${weakest.avgAttention}% de atenção média (${weakest.erros} erro(s) para ${weakest.acertos} acerto(s)). ${obsClinica}`
        });
      }
    }

    if (global.totalDicas > 0) {
      const hintRate = Math.round((global.totalDicas / Math.max(1, global.totalPlayed)) * 100) / 100;
      items.push({
        icon: '💡',
        tone: hintRate >= 1 ? 'warning' : 'neutral',
        title: `Dependência de mediação/dicas: ${global.totalDicas} solicitação(ões)`,
        text: hintRate >= 1
          ? `Média de ${hintRate} dica(s) por partida, indicando que o paciente se beneficia de suporte/mediação frequente para concluir tarefas.`
          : `Uso pontual de pistas (${hintRate} por partida), demonstrando boa autonomia na resolução dos desafios.`
      });
    }

    return items;
  }

  // --- TOOLTIP INTERATIVO COMPARTILHADO ---
  function ensureTooltip() {
    let tip = document.getElementById('prof-chart-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'prof-chart-tooltip';
      tip.className = 'prof-chart-tooltip';
      tip.hidden = true;
      document.body.appendChild(tip);
    }
    return tip;
  }

  function bindSvgTooltips(containerEl) {
    if (!containerEl) return;
    const tip = ensureTooltip();
    const targets = containerEl.querySelectorAll('[data-tip]');
    targets.forEach((el) => {
      el.style.cursor = 'pointer';
      const show = (ev) => {
        const html = el.getAttribute('data-tip');
        if (!html) return;
        tip.innerHTML = html;
        tip.hidden = false;
        positionTooltip(tip, ev);
      };
      const move = (ev) => positionTooltip(tip, ev);
      const hide = () => { tip.hidden = true; };

      el.addEventListener('mouseenter', show);
      el.addEventListener('mousemove', move);
      el.addEventListener('mouseleave', hide);
      el.addEventListener('focus', (ev) => {
        const rect = el.getBoundingClientRect();
        show({ clientX: rect.left + rect.width / 2, clientY: rect.top });
      });
      el.addEventListener('blur', hide);
    });
  }

  function positionTooltip(tip, ev) {
    if (!ev || typeof ev.clientX !== 'number') return;
    const pad = 14;
    const tipW = tip.offsetWidth || 200;
    const tipH = tip.offsetHeight || 70;
    let x = ev.clientX + pad;
    let y = ev.clientY - tipH - 10;
    if (x + tipW > window.innerWidth - 10) {
      x = Math.max(10, ev.clientX - tipW - pad);
    }
    if (y < 10) {
      y = ev.clientY + 18;
    }
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  // --- GRÁFICO 1: LINHA TEMPORAL DE ATENÇÃO ---
  function renderAttentionTimelineChart(containerId, sessions, gameFilter) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const filtered = (!gameFilter || gameFilter === 'Todos')
      ? sessions
      : sessions.filter((s) => s.jogo === gameFilter);

    const recent = filtered.slice(-20);

    if (recent.length === 0) {
      el.innerHTML = `<div class="prof-chart-empty">Nenhuma sessão cronológica registrada${gameFilter && gameFilter !== 'Todos' ? ` para ${escapeHtml(gameFilter)}` : ''} no histórico detalhado.</div>`;
      return;
    }

    const W = 680;
    const H = 250;
    const padL = 44;
    const padR = 22;
    const padT = 20;
    const padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const yFor = (pct) => padT + plotH - (clamp(pct, 0, 100) / 100) * plotH;
    const xFor = (idx) => recent.length === 1
      ? padL + plotW / 2
      : padL + (idx / (recent.length - 1)) * plotW;

    const y100 = yFor(100);
    const y75 = yFor(75);
    const y50 = yFor(50);
    const y0 = yFor(0);

    let pts = recent.map((s, idx) => ({
      x: xFor(idx),
      y: yFor(s.atencao),
      s
    }));

    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = pts.length > 1
      ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${y0.toFixed(1)} L${pts[0].x.toFixed(1)},${y0.toFixed(1)} Z`
      : '';

    const yTicks = [0, 25, 50, 75, 100].map((v) => {
      const y = yFor(v);
      const isThresh = v === 50 || v === 75;
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"
              stroke="${isThresh ? '#CBD5E1' : '#E2E8F0'}"
              stroke-width="1" ${isThresh ? 'stroke-dasharray="4 4"' : ''} />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#64748B">${v}%</text>
      `;
    }).join('');

    const stepX = recent.length > 10 ? 2 : 1;
    const xLabels = pts.map((p, i) => {
      if (i % stepX !== 0 && i !== pts.length - 1) return '';
      const lbl = p.s.timestamp ? formatShortDate(p.s.timestamp) : `#${i + 1}`;
      return `<text x="${p.x}" y="${H - 12}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10.5" font-weight="600" fill="#64748B">${lbl}</text>`;
    }).join('');

    const dots = pts.map((p, i) => {
      const cls = classifyAttention(p.s.atencao);
      const meta = GAME_META[p.s.jogo] || { short: p.s.jogo };
      const tipHtml = `<strong>${escapeHtml(p.s.jogo)}</strong><br>` +
        `Data: ${escapeHtml(formatFullDate(p.s.timestamp))}<br>` +
        `Nível de Atenção: <b>${p.s.atencao}%</b> (${cls.shortLabel})<br>` +
        `Acertos: <b>${p.s.acertos}</b> • Erros: <b>${p.s.erros}</b>` +
        (p.s.dicas ? ` • Dicas: <b>${p.s.dicas}</b>` : '') +
        ` • Tempo: ${p.s.tempo}s`;
      return `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.5"
                fill="${cls.color}" stroke="#ffffff" stroke-width="2.5"
                tabindex="0" data-tip="${escapeHtml(tipHtml)}" />
        <text x="${p.x.toFixed(1)}" y="${Math.max(padT + 10, p.y - 10).toFixed(1)}"
              text-anchor="middle" font-family="'Inter', sans-serif" font-size="10" font-weight="700" fill="#0F172A">${recent.length <= 12 ? p.s.atencao + '%' : ''}</text>
      `;
    }).join('');

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="prof-svg-chart" role="img" aria-label="Gráfico de evolução do nível de atenção ao longo das sessões">
        <defs>
          <linearGradient id="profAttGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#5B5CE6" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#5B5CE6" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <!-- Faixas clínicas de referência -->
        <rect x="${padL}" y="${y100}" width="${plotW}" height="${y75 - y100}" fill="rgba(15, 157, 122, 0.07)" />
        <rect x="${padL}" y="${y75}" width="${plotW}" height="${y50 - y75}" fill="rgba(217, 119, 6, 0.08)" />
        <rect x="${padL}" y="${y50}" width="${plotW}" height="${y0 - y50}" fill="rgba(220, 76, 100, 0.06)" />
        ${yTicks}
        ${areaPath ? `<path d="${areaPath}" fill="url(#profAttGrad)" />` : ''}
        ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#5B5CE6" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${xLabels}
        ${dots}
      </svg>
      <div class="prof-chart-legend">
        <span><i class="leg-dot" style="background:#0F9D7A"></i>75–100% Sustentada</span>
        <span><i class="leg-dot" style="background:#D97706"></i>50–74% Oscilante</span>
        <span><i class="leg-dot" style="background:#DC4C64"></i>0–49% Dispersão</span>
      </div>
    `;
    bindSvgTooltips(el);
  }

  // --- GRÁFICO 2: BARRAS AGRUPADAS ACERTOS VS ERROS POR JOGO ---
  function renderHitsErrorsBarChart(containerId, byGame) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const games = GAME_KEYS.map((k) => byGame[k]);
    const hasData = games.some((g) => g.acertos > 0 || g.erros > 0 || g.played > 0);
    if (!hasData) {
      el.innerHTML = '<div class="prof-chart-empty">Sem acertos ou erros registrados nos jogos para comparar.</div>';
      return;
    }

    const maxVal = Math.max(4, ...games.map((g) => Math.max(g.acertos, g.erros)));
    const niceMax = Math.ceil(maxVal / 4) * 4;

    const W = 640;
    const H = 250;
    const padL = 40;
    const padR = 16;
    const padT = 22;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const groupW = plotW / games.length;
    const barW = Math.min(24, groupW * 0.28);

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = Math.round(niceMax * t);
      const y = padT + plotH - t * plotH;
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E2E8F0" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#64748B">${val}</text>
      `;
    }).join('');

    const bars = games.map((g, i) => {
      const cx = padL + groupW * (i + 0.5);
      const hHit = (g.acertos / niceMax) * plotH;
      const hErr = (g.erros / niceMax) * plotH;
      const yHit = padT + plotH - hHit;
      const yErr = padT + plotH - hErr;
      const xHit = cx - barW - 3;
      const xErr = cx + 3;

      const tipHtml = `<strong>${escapeHtml(g.jogo)}</strong><br>` +
        `Domínio: ${escapeHtml(g.meta.domain)}<br>` +
        `Acertos: <b>${g.acertos}</b> • Erros: <b>${g.erros}</b><br>` +
        `Taxa de acerto: <b>${g.accuracyPct !== null ? g.accuracyPct + '%' : '--'}</b>` +
        (g.played ? ` (${g.played} partida(s))` : '');

      return `
        <g tabindex="0" data-tip="${escapeHtml(tipHtml)}">
          <rect x="${xHit.toFixed(1)}" y="${yHit.toFixed(1)}" width="${barW}" height="${Math.max(2, hHit).toFixed(1)}"
                rx="6" fill="#0F9D7A" opacity="${g.played ? 1 : 0.22}" />
          ${g.acertos > 0 ? `<text x="${(xHit + barW / 2).toFixed(1)}" y="${(yHit - 5).toFixed(1)}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#0F9D7A">${g.acertos}</text>` : ''}
          <rect x="${xErr.toFixed(1)}" y="${yErr.toFixed(1)}" width="${barW}" height="${Math.max(2, hErr).toFixed(1)}"
                rx="6" fill="#DC4C64" opacity="${g.played ? 1 : 0.22}" />
          ${g.erros > 0 ? `<text x="${(xErr + barW / 2).toFixed(1)}" y="${(yErr - 5).toFixed(1)}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#DC4C64">${g.erros}</text>` : ''}
          <text x="${cx.toFixed(1)}" y="${H - 22}" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="700" fill="#0F172A">${escapeHtml(g.meta.short)}</text>
          <text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10" font-weight="500" fill="#64748B">${g.accuracyPct !== null ? g.accuracyPct + '%' : 'sem dados'}</text>
        </g>
      `;
    }).join('');

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="prof-svg-chart" role="img" aria-label="Gráfico comparativo de acertos e erros por jogo">
        ${gridLines}
        ${bars}
      </svg>
      <div class="prof-chart-legend">
        <span><i class="leg-dot" style="background:#0F9D7A"></i>Acertos</span>
        <span><i class="leg-dot" style="background:#DC4C64"></i>Erros / Colisões / Conflitos</span>
      </div>
    `;
    bindSvgTooltips(el);
  }

  // --- GRÁFICO 3: RADAR COGNITIVO DE ATENÇÃO (6 DOMÍNIOS) ---
  function renderAttentionRadarChart(containerId, byGame) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const games = GAME_KEYS.map((k) => byGame[k]);
    const hasAny = games.some((g) => g.played > 0);
    if (!hasAny) {
      el.innerHTML = '<div class="prof-chart-empty">Jogue pelo menos uma partida em qualquer módulo para visualizar o perfil cognitivo.</div>';
      return;
    }

    const W = 320;
    const H = 260;
    const cx = W / 2;
    const cy = H / 2 + 4;
    const R = 82;
    const n = games.length;

    const angleAt = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

    const rings = [25, 50, 75, 100].map((pct) => {
      const r = (pct / 100) * R;
      const pts = games.map((_, i) => {
        const a = angleAt(i);
        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${pct === 50 ? '#CBD5E1' : '#E2E8F0'}" stroke-width="1" ${pct === 50 ? 'stroke-dasharray="3 3"' : ''} />`;
    }).join('');

    const axes = games.map((g, i) => {
      const a = angleAt(i);
      const x2 = cx + R * Math.cos(a);
      const y2 = cy + R * Math.sin(a);
      const lx = cx + (R + 22) * Math.cos(a);
      const ly = cy + (R + 18) * Math.sin(a);
      const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#E2E8F0" stroke-width="1" />
        <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}" font-family="'Inter', sans-serif" font-size="10.5" font-weight="600" fill="#475569">${escapeHtml(g.meta.shortDomain)}</text>
      `;
    }).join('');

    const polyPts = games.map((g, i) => {
      const val = g.avgAttention !== null ? g.avgAttention : 0;
      const r = (val / 100) * R;
      const a = angleAt(i);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    }).join(' ');

    const vertices = games.map((g, i) => {
      const val = g.avgAttention !== null ? g.avgAttention : 0;
      const r = (val / 100) * R;
      const a = angleAt(i);
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      const cls = classifyAttention(g.avgAttention);
      const tipHtml = `<strong>${escapeHtml(g.meta.domain)}</strong><br>` +
        `Jogo: ${escapeHtml(g.jogo)}<br>` +
        `Atenção média: <b>${g.avgAttention !== null ? g.avgAttention + '%' : 'Não avaliado'}</b><br>` +
        `Acertos: ${g.acertos} • Erros: ${g.erros}`;
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"
                fill="${g.avgAttention !== null ? cls.color : '#CBD5E1'}"
                stroke="#ffffff" stroke-width="2"
                tabindex="0" data-tip="${escapeHtml(tipHtml)}" />
      `;
    }).join('');

    const breakdownHtml = games.map((g) => {
      const pct = g.avgAttention;
      const cls = classifyAttention(pct);
      return `
        <div class="prof-domain-row">
          <div class="prof-domain-head">
            <span>${escapeHtml(g.meta.short)} <small>(${escapeHtml(g.meta.shortDomain)})</small></span>
            <strong style="color:${cls.color}">${pct !== null ? pct + '%' : 'Não avaliado'}</strong>
          </div>
          <div class="prof-domain-track">
            <div class="prof-domain-fill" style="width:${pct !== null ? pct : 0}%; background:${cls.color};"></div>
          </div>
        </div>
      `;
    }).join('');

    el.innerHTML = `
      <div class="prof-radar-layout">
        <svg viewBox="0 0 ${W} ${H}" class="prof-svg-radar" role="img" aria-label="Gráfico radar de atenção por domínio cognitivo">
          ${rings}
          ${axes}
          <polygon points="${polyPts}" fill="rgba(91, 92, 231, 0.20)" stroke="#5B5CE6" stroke-width="2.25" />
          ${vertices}
        </svg>
        <div class="prof-domain-bars">${breakdownHtml}</div>
      </div>
    `;
    bindSvgTooltips(el);
  }

  // --- GRÁFICO 4: DONUT PROPORÇÃO ACERTOS X ERROS X DICAS ---
  function renderBalanceDonutChart(containerId, global) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const hits = global.totalAcertos || 0;
    const errs = global.totalErros || 0;
    const hints = global.totalDicas || 0;
    const total = hits + errs + hints;

    if (total === 0) {
      el.innerHTML = '<div class="prof-chart-empty">Sem dados suficientes para calcular a proporção acertos × erros.</div>';
      return;
    }

    const slices = [
      { label: 'Acertos', value: hits, color: '#0F9D7A' },
      { label: 'Erros', value: errs, color: '#DC4C64' },
      { label: 'Dicas / Apoio', value: hints, color: '#D97706' }
    ].filter((s) => s.value > 0);

    const cx = 105;
    const cy = 105;
    const r = 74;
    const strokeW = 24;
    const C = 2 * Math.PI * r;
    let offset = 0;

    const arcs = slices.map((sl) => {
      const frac = sl.value / total;
      const len = frac * C;
      const pct = Math.round(frac * 100);
      const tipHtml = `<strong>${sl.label}</strong>: ${sl.value} (${pct}%)`;
      const circle = `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
                stroke="${sl.color}" stroke-width="${strokeW}"
                stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}"
                stroke-dashoffset="${(-offset).toFixed(2)}"
                transform="rotate(-90 ${cx} ${cy})"
                tabindex="0" data-tip="${escapeHtml(tipHtml)}" />
      `;
      offset += len;
      return circle;
    }).join('');

    const accDisplay = global.accuracyPct !== null ? `${global.accuracyPct}%` : '--';

    const legendRows = [
      { label: 'Acertos', value: hits, color: '#0F9D7A' },
      { label: 'Erros', value: errs, color: '#DC4C64' },
      { label: 'Dicas / Pistas', value: hints, color: '#D97706' }
    ].map((item) => {
      const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
      return `
        <div class="prof-donut-item">
          <span class="prof-donut-label"><i class="leg-dot" style="background:${item.color}"></i>${item.label}</span>
          <strong>${item.value} <small>(${pct}%)</small></strong>
        </div>
      `;
    }).join('');

    el.innerHTML = `
      <div class="prof-donut-layout">
        <svg viewBox="0 0 210 210" class="prof-svg-donut" role="img" aria-label="Gráfico rosca de proporção entre acertos, erros e dicas">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="${strokeW}" />
          ${arcs}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="24" font-weight="800" fill="#0F172A">${accDisplay}</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#64748B">Taxa de Acerto</text>
        </svg>
        <div class="prof-donut-legend">${legendRows}</div>
      </div>
    `;
    bindSvgTooltips(el);
  }

  // --- RENDERIZAÇÃO COMPLETA DA SEÇÃO CLÍNICA ---
  function renderClinicalDashboard(user, stats, timelineGameFilter) {
    const analysis = analyzeUserPerformance(user, stats);
    const g = analysis.global;

    // 1. Atualiza os 4 KPIs clínicos
    const attValEl = document.getElementById('prof-kpi-attention');
    const attBadgeEl = document.getElementById('prof-kpi-attention-badge');
    const accValEl = document.getElementById('prof-kpi-accuracy');
    const accSubEl = document.getElementById('prof-kpi-accuracy-sub');
    const errValEl = document.getElementById('prof-kpi-errors');
    const errSubEl = document.getElementById('prof-kpi-errors-sub');
    const hintValEl = document.getElementById('prof-kpi-hints');
    const hintSubEl = document.getElementById('prof-kpi-hints-sub');

    if (attValEl) {
      attValEl.textContent = g.attentionIndex !== null ? `${g.attentionIndex}%` : '--';
      attValEl.style.color = g.attentionClass.color;
    }
    if (attBadgeEl) {
      attBadgeEl.textContent = g.attentionClass.shortLabel;
      attBadgeEl.style.background = g.attentionClass.bg;
      attBadgeEl.style.color = g.attentionClass.color;
    }
    if (accValEl) accValEl.textContent = g.accuracyPct !== null ? `${g.accuracyPct}%` : '--';
    if (accSubEl) accSubEl.textContent = `${g.totalAcertos} acerto(s) em ${g.totalPlayed} partida(s)`;
    if (errValEl) errValEl.textContent = g.totalErros;
    if (errSubEl) {
      const errRate = (g.totalAcertos + g.totalErros) > 0
        ? Math.round((g.totalErros / (g.totalAcertos + g.totalErros)) * 100)
        : 0;
      errSubEl.textContent = `${errRate}% de incidência de erro`;
    }
    if (hintValEl) hintValEl.textContent = g.totalDicas;
    if (hintSubEl) hintSubEl.textContent = `Tempo médio: ${g.avgTimeSec}s`;

    // 2. Renderiza os 4 gráficos SVG
    renderAttentionTimelineChart('prof-chart-attention-timeline', analysis.sessions, timelineGameFilter || 'Todos');
    renderHitsErrorsBarChart('prof-chart-hits-errors', analysis.byGame);
    renderAttentionRadarChart('prof-chart-radar', analysis.byGame);
    renderBalanceDonutChart('prof-chart-donut', analysis.global);

    // 3. Renderiza a síntese clínica para apoio a laudo
    const synEl = document.getElementById('prof-clinical-synthesis');
    if (synEl) {
      synEl.innerHTML = analysis.synthesis.map((item) => `
        <div class="prof-synthesis-item prof-synthesis-${item.tone}">
          <div class="prof-synthesis-icon">${item.icon}</div>
          <div>
            <div class="prof-synthesis-title">${escapeHtml(item.title)}</div>
            <div class="prof-synthesis-text">${escapeHtml(item.text)}</div>
          </div>
        </div>
      `).join('');
    }

    return analysis;
  }

  window.LetrixProfCharts = {
    GAME_KEYS,
    GAME_META,
    extractMatchMetrics,
    analyzeUserPerformance,
    renderAttentionTimelineChart,
    renderClinicalDashboard
  };
})();
