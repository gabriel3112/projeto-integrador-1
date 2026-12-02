/**
 * LETRIX – Área da Profissional (Acesso por PIN, Tabela de Usuários e Registros Individuais)
 */
(function () {
  'use strict';

  const PROF_PIN_KEY = 'letrix_prof_pin_hash';
  const PROF_SESSION_KEY = 'letrix_prof_unlocked';
  const PROF_NOTES_PREFIX = 'letrix_prof_notes_';

  let registrosCache = [];
  let selectedUserName = null;
  let selectedGameFilter = 'Todos';
  let selectedTimelineFilter = 'Todos';
  let currentClinicalAnalysis = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function hashPin(pin) {
    const input = `letrix-prof:${pin}`;
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const encoded = new TextEncoder().encode(input);
        const digest = await window.crypto.subtle.digest('SHA-256', encoded);
        return 'sha256:' + Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (e) {
        // Fallback para contextos sem crypto.subtle
      }
    }
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fnv1a:' + (h >>> 0).toString(16);
  }

  function hasConfiguredPin() {
    try {
      return Boolean(localStorage.getItem(PROF_PIN_KEY));
    } catch (e) {
      return false;
    }
  }

  function isSessionUnlocked() {
    try {
      return sessionStorage.getItem(PROF_SESSION_KEY) === '1' && hasConfiguredPin();
    } catch (e) {
      return false;
    }
  }

  function setSessionUnlocked(unlocked) {
    try {
      if (unlocked) sessionStorage.setItem(PROF_SESSION_KEY, '1');
      else sessionStorage.removeItem(PROF_SESSION_KEY);
    } catch (e) {}
  }

  function formatDateTime(ts) {
    if (!ts) return '--';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '--';
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    const horas = String(d.getHours()).padStart(2, '0');
    const minutos = String(d.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${ano} ${horas}:${minutos}`;
  }

  function showPinMessage(elId, msg, isError) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = msg || '';
    el.className = `prof-status-msg${msg ? (isError ? ' error' : ' success') : ''}`;
  }

  function updateProfViewState() {
    const setupBox = document.getElementById('prof-pin-setup');
    const loginBox = document.getElementById('prof-pin-login');
    const contentBox = document.getElementById('prof-content');
    if (!setupBox || !loginBox || !contentBox) return;

    const configured = hasConfiguredPin();
    const unlocked = isSessionUnlocked();

    setupBox.hidden = configured;
    loginBox.hidden = !configured || unlocked;
    contentBox.hidden = !unlocked;

    if (unlocked) {
      carregarTabelaUsuariosProf();
    }
  }

  async function handleSetupPin(e) {
    if (e) e.preventDefault();
    const pin1 = (document.getElementById('prof-setup-pin')?.value || '').trim();
    const pin2 = (document.getElementById('prof-setup-pin-confirm')?.value || '').trim();

    if (pin1.length < 4) {
      showPinMessage('prof-setup-msg', 'Escolha um PIN ou senha com pelo menos 4 caracteres.', true);
      return;
    }
    if (pin1 !== pin2) {
      showPinMessage('prof-setup-msg', 'Os dois campos precisam ser iguais.', true);
      return;
    }

    const hashed = await hashPin(pin1);
    try {
      localStorage.setItem(PROF_PIN_KEY, hashed);
    } catch (err) {
      showPinMessage('prof-setup-msg', 'Não foi possível salvar o PIN neste navegador.', true);
      return;
    }

    document.getElementById('prof-setup-pin').value = '';
    document.getElementById('prof-setup-pin-confirm').value = '';
    showPinMessage('prof-setup-msg', '', false);
    setSessionUnlocked(true);
    updateProfViewState();
  }

  async function handleUnlockPin(e) {
    if (e) e.preventDefault();
    const pinInput = document.getElementById('prof-login-pin');
    const pin = (pinInput?.value || '').trim();
    if (!pin) {
      showPinMessage('prof-login-msg', 'Digite o PIN da profissional.', true);
      return;
    }

    const stored = localStorage.getItem(PROF_PIN_KEY);
    const enteredHash = await hashPin(pin);
    if (enteredHash !== stored) {
      showPinMessage('prof-login-msg', 'PIN incorreto. Tente novamente.', true);
      if (pinInput) pinInput.select();
      return;
    }

    if (pinInput) pinInput.value = '';
    showPinMessage('prof-login-msg', '', false);
    setSessionUnlocked(true);
    updateProfViewState();
  }

  async function handleChangePin(e) {
    if (e) e.preventDefault();
    const currentPin = (document.getElementById('prof-current-pin')?.value || '').trim();
    const newPin = (document.getElementById('prof-new-pin')?.value || '').trim();
    const confirmPin = (document.getElementById('prof-new-pin-confirm')?.value || '').trim();

    const stored = localStorage.getItem(PROF_PIN_KEY);
    if ((await hashPin(currentPin)) !== stored) {
      showPinMessage('prof-change-pin-msg', 'PIN atual incorreto.', true);
      return;
    }
    if (newPin.length < 4) {
      showPinMessage('prof-change-pin-msg', 'O novo PIN deve ter pelo menos 4 caracteres.', true);
      return;
    }
    if (newPin !== confirmPin) {
      showPinMessage('prof-change-pin-msg', 'A confirmação do novo PIN não confere.', true);
      return;
    }

    localStorage.setItem(PROF_PIN_KEY, await hashPin(newPin));
    document.getElementById('prof-current-pin').value = '';
    document.getElementById('prof-new-pin').value = '';
    document.getElementById('prof-new-pin-confirm').value = '';
    showPinMessage('prof-change-pin-msg', 'PIN atualizado com sucesso!', false);
  }

  function lockProfArea() {
    setSessionUnlocked(false);
    selectedUserName = null;
    const detailCard = document.getElementById('prof-user-detail');
    if (detailCard) detailCard.hidden = true;
    const changeBox = document.getElementById('prof-change-pin-box');
    if (changeBox) changeBox.hidden = true;
    updateProfViewState();
  }

  async function carregarTabelaUsuariosProf() {
    if (typeof obterRegistrosConsolidados !== 'function') return;

    registrosCache = await obterRegistrosConsolidados();
    renderTabelaUsuarios(registrosCache);

    const totalUsersEl = document.getElementById('prof-total-users');
    const totalMatchesEl = document.getElementById('prof-total-matches');
    if (totalUsersEl) totalUsersEl.textContent = registrosCache.length;
    if (totalMatchesEl) {
      const totalMatches = registrosCache.reduce((acc, u) => acc + (u.matchesCount || 0), 0);
      totalMatchesEl.textContent = totalMatches;
    }

    if (selectedUserName) {
      const stillExists = registrosCache.find((u) => u.name === selectedUserName);
      if (stillExists) {
        renderDetalheUsuario(stillExists);
      } else {
        selectedUserName = null;
        const detailCard = document.getElementById('prof-user-detail');
        if (detailCard) detailCard.hidden = true;
      }
    }
  }

  function renderTabelaUsuarios(usuarios) {
    const tbody = document.getElementById('prof-users-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!usuarios.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="padding: 24px; text-align: center; color: #b2bec3; font-style: italic;">
            Nenhum usuário registrado ou com login realizado neste dispositivo ainda.
          </td>
        </tr>
      `;
      return;
    }

    usuarios.forEach((user) => {
      const tr = document.createElement('tr');
      const isSelected = user.name === selectedUserName;
      tr.className = `prof-user-row${isSelected ? ' selected' : ''}`;
      tr.onclick = () => selecionarUsuarioProf(user.name);

      const tipoBadge = user.hasFullProfile
        ? '<span class="prof-badge prof-badge--full">Cadastro completo</span>'
        : '<span class="prof-badge prof-badge--quick">Login rápido</span>';

      const idadeEscolar = [
        user.age ? `${escapeHtml(user.age)} anos` : null,
        user.escolaridade ? escapeHtml(user.escolaridade) : null
      ].filter(Boolean).join(' • ') || '--';

      const respContato = [
        user.responsavel ? escapeHtml(user.responsavel) : null,
        user.contact ? escapeHtml(user.contact) : null
      ].filter(Boolean).join(' • ') || '--';

      tr.innerHTML = `
        <td style="padding: 12px 14px; font-weight: 700; color: #0F172A;">
          <div>${escapeHtml(user.name)}</div>
          <div style="margin-top: 4px;">${tipoBadge}</div>
        </td>
        <td style="padding: 12px 14px; color: #475569;">${idadeEscolar}</td>
        <td style="padding: 12px 14px; color: #475569;">${respContato}</td>
        <td style="padding: 12px 14px; font-weight: 700; color: #5B5CE6;">${user.matchesCount || 0}</td>
        <td style="padding: 12px 14px; color: #64748B;">${formatDateTime(user.lastActivity)}</td>
        <td style="padding: 12px 14px;">
          <button type="button" class="prof-btn-view">${isSelected ? 'Selecionado' : 'Ver Registro'}</button>
        </td>
      `;

      tbody.appendChild(tr);
    });
  }

  function selecionarUsuarioProf(username) {
    selectedUserName = username;
    selectedGameFilter = 'Todos';
    selectedTimelineFilter = 'Todos';
    const timelineSelect = document.getElementById('prof-timeline-game-filter');
    if (timelineSelect) timelineSelect.value = 'Todos';
    renderTabelaUsuarios(registrosCache);

    const user = registrosCache.find((u) => u.name === username);
    if (!user) return;

    renderDetalheUsuario(user);

    const detailCard = document.getElementById('prof-user-detail');
    if (detailCard) {
      detailCard.hidden = false;
      detailCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function loadClinicalNotes(username) {
    const notesEl = document.getElementById('prof-clinical-notes');
    const statusEl = document.getElementById('prof-notes-status');
    if (statusEl) {
      statusEl.textContent = '';
      statusEl.className = 'prof-status-msg';
    }
    if (!notesEl) return;
    try {
      notesEl.value = localStorage.getItem(`${PROF_NOTES_PREFIX}${username}`) || '';
    } catch (e) {
      notesEl.value = '';
    }
  }

  function saveClinicalNotes() {
    if (!selectedUserName) return;
    const notesEl = document.getElementById('prof-clinical-notes');
    const statusEl = document.getElementById('prof-notes-status');
    if (!notesEl) return;

    try {
      localStorage.setItem(`${PROF_NOTES_PREFIX}${selectedUserName}`, notesEl.value);
      if (statusEl) {
        statusEl.textContent = 'Anotações salvas com sucesso!';
        statusEl.className = 'prof-status-msg success';
      }
    } catch (e) {
      if (statusEl) {
        statusEl.textContent = 'Não foi possível salvar as anotações neste navegador.';
        statusEl.className = 'prof-status-msg error';
      }
    }
  }

  function renderDetalheUsuario(user) {
    const detailCard = document.getElementById('prof-user-detail');
    if (!detailCard) return;

    document.getElementById('prof-sel-name').textContent = user.name;
    const badgeEl = document.getElementById('prof-sel-type');
    badgeEl.textContent = user.hasFullProfile ? 'Cadastro completo' : 'Login rápido (somente nome)';
    badgeEl.className = `prof-badge ${user.hasFullProfile ? 'prof-badge--full' : 'prof-badge--quick'}`;

    document.getElementById('prof-sel-age').textContent = user.age ? `${user.age} anos` : '--';
    document.getElementById('prof-sel-school').textContent = user.escolaridade || '--';
    document.getElementById('prof-sel-handed').textContent = user.handedness || '--';
    document.getElementById('prof-sel-resp').textContent = user.responsavel || '--';
    document.getElementById('prof-sel-contact').textContent = user.contact || '--';
    document.getElementById('prof-sel-email').textContent = user.email || '--';
    document.getElementById('prof-sel-created').textContent = formatDateTime(user.created);
    document.getElementById('prof-sel-last-access').textContent = formatDateTime(user.lastActivity);

    // Métricas dos 6 jogos para o usuário selecionado
    const stats = typeof getStats === 'function' ? getStats(user.name) : null;
    if (stats) {
      const spPlayed = stats.spelling.played || 0;
      const spCorrect = stats.spelling.correct || 0;
      const accuracy = spPlayed > 0 ? Math.round((spCorrect / spPlayed) * 100) : 0;
      const spAvgTime = spPlayed > 0 ? Math.round((stats.spelling.totalTimeSec || 0) / spPlayed) : 0;

      document.getElementById('prof-sp-played').textContent = spPlayed;
      document.getElementById('prof-sp-accuracy').textContent = `${accuracy}%`;
      document.getElementById('prof-sp-no-hints').textContent = stats.spelling.correctFirstTry || 0;
      document.getElementById('prof-sp-avg-time').textContent = `${spAvgTime}s`;

      const catsContainer = document.getElementById('prof-sp-categories');
      catsContainer.innerHTML = '';
      const categories = stats.spelling.categories || {};
      const keys = Object.keys(categories);
      if (keys.length === 0) {
        catsContainer.innerHTML = '<span class="tag-badge" style="color:#b2bec3; border-style:dashed;">Nenhuma ainda</span>';
      } else {
        keys.sort((a, b) => categories[b] - categories[a]);
        keys.forEach((k) => {
          const badge = document.createElement('span');
          badge.className = 'tag-badge';
          badge.textContent = `${k} (${categories[k]})`;
          catsContainer.appendChild(badge);
        });
      }

      document.getElementById('prof-dg-played').textContent = stats.drag.played || 0;
      document.getElementById('prof-dg-wins').textContent = stats.drag.wins || 0;
      document.getElementById('prof-dg-wall-hits').textContent = stats.drag.wallHits || 0;
      document.getElementById('prof-dg-fastest').textContent = stats.drag.fastestTimeSec !== null ? `${stats.drag.fastestTimeSec}s` : '--';

      document.getElementById('prof-me-played').textContent = stats.memory.played || 0;
      document.getElementById('prof-me-wins').textContent = stats.memory.wins || 0;
      document.getElementById('prof-me-moves').textContent = stats.memory.totalMoves || 0;
      document.getElementById('prof-me-fastest').textContent = stats.memory.fastestTimeSec !== null ? `${stats.memory.fastestTimeSec}s` : '--';

      document.getElementById('prof-su-played').textContent = stats.sudoku.played || 0;
      document.getElementById('prof-su-wins').textContent = stats.sudoku.wins || 0;
      document.getElementById('prof-su-mistakes').textContent = stats.sudoku.mistakes || 0;
      document.getElementById('prof-su-fastest').textContent = stats.sudoku.fastestTimeSec !== null ? `${stats.sudoku.fastestTimeSec}s` : '--';

      document.getElementById('prof-en-played').textContent = stats.enigmas.played || 0;
      document.getElementById('prof-en-wins').textContent = stats.enigmas.wins || 0;
      document.getElementById('prof-en-correct').textContent = stats.enigmas.correctAnswers || 0;
      document.getElementById('prof-en-fastest').textContent = stats.enigmas.fastestTimeSec !== null ? `${stats.enigmas.fastestTimeSec}s` : '--';

      document.getElementById('prof-ve-played').textContent = stats.velha.played || 0;
      document.getElementById('prof-ve-wins').textContent = stats.velha.wins || 0;
      document.getElementById('prof-ve-draws').textContent = stats.velha.draws || 0;
      document.getElementById('prof-ve-losses').textContent = stats.velha.losses || 0;
    }

    // Renderiza gráficos clínicos de atenção, erros, acertos e síntese para apoio a laudo
    if (window.LetrixProfCharts && typeof window.LetrixProfCharts.renderClinicalDashboard === 'function') {
      currentClinicalAnalysis = window.LetrixProfCharts.renderClinicalDashboard(user, stats, selectedTimelineFilter);
    } else {
      currentClinicalAnalysis = null;
    }

    loadClinicalNotes(user.name);

    // Reseta os botões de filtro do histórico do usuário selecionado
    document.querySelectorAll('.prof-filter-btn').forEach((btn, idx) => {
      const active = idx === 0;
      btn.classList.toggle('active', active);
      btn.style.background = active ? '#5B5CE6' : 'white';
      btn.style.color = active ? 'white' : '#0F172A';
      btn.style.borderColor = active ? '#5B5CE6' : '#E2E8F0';
    });

    renderPartidasUsuario(user.partidas || []);
  }

  function renderPartidasUsuario(partidas) {
    const tbody = document.getElementById('prof-history-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const filtradas = selectedGameFilter === 'Todos'
      ? partidas
      : partidas.filter((p) => p.jogo === selectedGameFilter);

    if (!filtradas.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="padding: 20px; text-align: center; color: #b2bec3; font-style: italic;">
            Nenhuma partida registrada para este usuário${selectedGameFilter !== 'Todos' ? ` em ${escapeHtml(selectedGameFilter)}` : ''}.
          </td>
        </tr>
      `;
      return;
    }

    filtradas.forEach((p) => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1.5px solid #F3EAE0';
      tr.style.background = 'white';

      const isWin = p.resultado === 'Vitória' || p.resultado === 'Vitória Jogador 2';
      const isDraw = p.resultado === 'Empate';
      const badgeColor = isWin ? '#0F9D7A' : (isDraw ? '#D97706' : '#DC4C64');
      const badgeBg = isWin ? '#E6F7F2' : (isDraw ? '#FEF6E7' : '#FDECEF');

      tr.style.borderBottom = '1px solid #E2E8F0';
      tr.style.background = 'white';

      tr.innerHTML = `
        <td style="padding: 10px 16px; color:#64748B;">${formatDateTime(p.timestamp)}</td>
        <td style="padding: 10px 16px; font-weight:600; color:#0F172A;">${escapeHtml(p.jogo)}</td>
        <td style="padding: 10px 16px;">
          <span style="display:inline-block; padding:3px 10px; border-radius:999px; font-weight:600; font-size:11px; background:${badgeBg}; color:${badgeColor};">
            ${escapeHtml(p.resultado)}
          </span>
        </td>
        <td style="padding: 10px 16px; color:#0F172A; font-weight:600;">${escapeHtml(p.tempo ?? 0)}s</td>
        <td style="padding: 10px 16px; color:#475569; font-size:12px;">${escapeHtml(p.detalhes || '--')}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.filtrarHistoricoProf = function (jogo, btnEl) {
    selectedGameFilter = jogo;
    document.querySelectorAll('.prof-filter-btn').forEach((btn) => {
      btn.classList.remove('active');
      btn.style.background = 'white';
      btn.style.color = '#0F172A';
      btn.style.borderColor = '#E2E8F0';
    });
    if (btnEl) {
      btnEl.classList.add('active');
      btnEl.style.background = '#5B5CE6';
      btnEl.style.color = 'white';
      btnEl.style.borderColor = '#5B5CE6';
    }

    const user = registrosCache.find((u) => u.name === selectedUserName);
    renderPartidasUsuario(user ? user.partidas : []);
  };

  window.imprimirRelatorioProf = function () {
    const user = registrosCache.find((u) => u.name === selectedUserName);
    if (!user) return;
    window.print();
  };

  window.exportarRegistroUsuarioJSON = function () {
    const user = registrosCache.find((u) => u.name === selectedUserName);
    if (!user) return;

    const stats = typeof getStats === 'function' ? getStats(user.name) : null;
    const analise = currentClinicalAnalysis || (
      window.LetrixProfCharts && typeof window.LetrixProfCharts.analyzeUserPerformance === 'function'
        ? window.LetrixProfCharts.analyzeUserPerformance(user, stats)
        : null
    );

    let anotacoes = '';
    try {
      anotacoes = localStorage.getItem(`${PROF_NOTES_PREFIX}${user.name}`) || '';
    } catch (e) {}

    const payload = {
      perfil: {
        nome: user.name,
        idade: user.age,
        escolaridade: user.escolaridade,
        destreza: user.handedness,
        responsavel: user.responsavel,
        contato: user.contact,
        email: user.email,
        cadastroCompleto: user.hasFullProfile,
        cadastradoEm: user.created ? new Date(user.created).toISOString() : null,
        ultimaAtividade: user.lastActivity ? new Date(user.lastActivity).toISOString() : null
      },
      analiseClinica: analise ? {
        indiceGeralAtencao: analise.global.attentionIndex,
        classificacaoAtencao: analise.global.attentionClass.label,
        totalAcertos: analise.global.totalAcertos,
        totalErros: analise.global.totalErros,
        taxaAcertoPct: analise.global.accuracyPct,
        totalDicas: analise.global.totalDicas,
        tendenciaAtencionalDelta: analise.global.trendDelta,
        sinteseApoioLaudo: analise.synthesis.map((s) => ({ titulo: s.title, observacao: s.text }))
      } : null,
      anotacoesProfissional: anotacoes,
      estatisticas: stats,
      partidas: user.partidas || []
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registro_letrix_${user.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  window.switchDashboardTab = function (tabName) {
    const tabChildBtn = document.getElementById('tab-btn-child');
    const tabProfBtn = document.getElementById('tab-btn-prof');
    const tabChildPanel = document.getElementById('tab-panel-child');
    const tabProfPanel = document.getElementById('tab-panel-prof');
    if (!tabChildPanel || !tabProfPanel) return;

    const isProf = tabName === 'profissional';
    tabChildPanel.hidden = isProf;
    tabProfPanel.hidden = !isProf;

    if (tabChildBtn) {
      tabChildBtn.classList.toggle('active', !isProf);
      tabChildBtn.setAttribute('aria-selected', String(!isProf));
    }
    if (tabProfBtn) {
      tabProfBtn.classList.toggle('active', isProf);
      tabProfBtn.setAttribute('aria-selected', String(isProf));
    }

    if (isProf) {
      updateProfViewState();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const setupForm = document.getElementById('prof-setup-form');
    const loginForm = document.getElementById('prof-login-form');
    const changePinForm = document.getElementById('prof-change-pin-form');
    const toggleChangeBtn = document.getElementById('prof-toggle-change-pin');
    const lockBtn = document.getElementById('prof-lock-btn');
    const refreshBtn = document.getElementById('prof-refresh-btn');

    if (setupForm) setupForm.addEventListener('submit', handleSetupPin);
    if (loginForm) loginForm.addEventListener('submit', handleUnlockPin);
    if (changePinForm) changePinForm.addEventListener('submit', handleChangePin);
    if (toggleChangeBtn) {
      toggleChangeBtn.addEventListener('click', () => {
        const box = document.getElementById('prof-change-pin-box');
        if (box) box.hidden = !box.hidden;
        showPinMessage('prof-change-pin-msg', '', false);
      });
    }
    if (lockBtn) lockBtn.addEventListener('click', lockProfArea);
    if (refreshBtn) refreshBtn.addEventListener('click', carregarTabelaUsuariosProf);

    const saveNotesBtn = document.getElementById('prof-save-notes-btn');
    if (saveNotesBtn) saveNotesBtn.addEventListener('click', saveClinicalNotes);

    const timelineSelect = document.getElementById('prof-timeline-game-filter');
    if (timelineSelect) {
      timelineSelect.addEventListener('change', () => {
        selectedTimelineFilter = timelineSelect.value || 'Todos';
        if (currentClinicalAnalysis && window.LetrixProfCharts && typeof window.LetrixProfCharts.renderAttentionTimelineChart === 'function') {
          window.LetrixProfCharts.renderAttentionTimelineChart(
            'prof-chart-attention-timeline',
            currentClinicalAnalysis.sessions,
            selectedTimelineFilter
          );
        }
      });
    }

    if (location.hash === '#profissional') {
      window.switchDashboardTab('profissional');
    } else {
      updateProfViewState();
    }
  });
})();
