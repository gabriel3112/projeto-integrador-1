/**
 * LETRIX – Sistema de Estatísticas e Métricas Educativas (Dashboard)
 * 
 * Este arquivo fornece funções para rastrear o progresso do estudante,
 * armazenar os dados de forma persistente e gerar análises para os pais/professores.
 */

// Chave base utilizada para salvar o objeto JSON de estatísticas no localStorage
const STORAGE_KEY_STATS = 'letrix_stats';

// Estrutura padrão de dados pedagógicos coletados (inicialização)
const DEFAULT_STATS = {
  spelling: {
    played: 0,             // Total de palavras tentadas
    correct: 0,            // Total de acertos
    correctFirstTry: 0,    // Acertos de primeira tentativa (sem ajuda e sem erro)
    errors: 0,             // Total de erros cometidos nas tentativas
    hintsUsed: 0,          // Total de vezes que pediu dica
    totalTimeSec: 0,       // Tempo acumulado em segundos
    categories: {}         // Mapa de interesse de termos (frequência por categoria de palavra)
  },
  drag: {
    played: 0,             // Níveis de coordenação motora tentados
    wins: 0,               // Níveis concluídos até o fim
    wallHits: 0,           // Quantidade acumulada de batidas na parede (indicador de precisão espacial)
    totalTimeSec: 0,       // Tempo total em segundos
    fastestTimeSec: null   // Menor tempo registrado de conclusão (tempo recorde)
  },
  memory: {
    played: 0,             // Rodadas de jogo de memória iniciadas
    wins: 0,               // Rodadas em que encontrou todos os pares
    matches: 0,            // Pares encontrados corretamente
    wrongPairs: 0,         // Pares incorretos virados
    totalMoves: 0,         // Acumulador de viradas de cartas (movimentos efetuados)
    totalTimeSec: 0,       // Tempo total jogado
    fastestTimeSec: null   // Tempo recorde para esvaziar o tabuleiro
  },
  sudoku: {
    played: 0,             // Partidas de Sudoku concluídas
    wins: 0,               // Vitórias registradas
    mistakes: 0,           // Conflitos acumulados ao preencher
    hintsUsed: 0,          // Total de dicas utilizadas
    totalTimeSec: 0,       // Tempo acumulado
    fastestTimeSec: null   // Menor tempo de resolução
  },
  enigmas: {
    played: 0,             // Rodadas de Desafios & Enigmas
    wins: 0,               // Rodadas concluídas com vitória
    correctAnswers: 0,     // Total de enigmas resolvidos
    wrongAnswers: 0,       // Total de alternativas incorretas selecionadas
    hintsUsed: 0,          // Total de pistas consultadas
    fastestTimeSec: null   // Menor tempo de conclusão
  },
  velha: {
    played: 0,             // Rodadas de Jogo da Velha
    wins: 0,               // Vitórias do jogador
    draws: 0,              // Empates estratégicos
    losses: 0,             // Derrotas
    totalTimeSec: 0        // Tempo total jogado
  }
};

/**
 * Carrega e analisa as estatísticas atuais salvas no localStorage do navegador
 * @returns {object} Objeto com dados do progresso da criança
 */
function getStats(username) {
  if (!username) {
    try {
      username = window.CURRENT_USER || localStorage.getItem('letrix_user') || null;
    } catch (e) {
      username = window.CURRENT_USER || null;
    }
  }
  const key = username ? `${STORAGE_KEY_STATS}_${username}` : STORAGE_KEY_STATS;
  const data = localStorage.getItem(key);
  // Se for o primeiro acesso, clona e retorna a estrutura padrão inicial
  if (!data) {
    return JSON.parse(JSON.stringify(DEFAULT_STATS));
  }
  try {
    const parsed = JSON.parse(data);
    // Garante que todas as propriedades e estruturas novas existam (fallback sob atualizações)
    return {
      spelling: { ...DEFAULT_STATS.spelling, ...parsed.spelling },
      drag: { ...DEFAULT_STATS.drag, ...parsed.drag },
      memory: { ...DEFAULT_STATS.memory, ...parsed.memory },
      sudoku: { ...DEFAULT_STATS.sudoku, ...parsed.sudoku },
      enigmas: { ...DEFAULT_STATS.enigmas, ...parsed.enigmas },
      velha: { ...DEFAULT_STATS.velha, ...parsed.velha }
    };
  } catch (e) {
    console.error("Erro ao analisar dados de estatísticas:", e);
    return JSON.parse(JSON.stringify(DEFAULT_STATS));
  }
}

/**
 * Persiste as estatísticas estruturadas de volta no localStorage do navegador
 * @param {object} stats - Objeto de estatísticas atualizado
 */
function saveStats(stats, username) {
  if (!username) {
    try {
      username = window.CURRENT_USER || localStorage.getItem('letrix_user') || null;
    } catch (e) {
      username = window.CURRENT_USER || null;
    }
  }
  const key = username ? `${STORAGE_KEY_STATS}_${username}` : STORAGE_KEY_STATS;
  localStorage.setItem(key, JSON.stringify(stats));
}

/**
 * Apaga e redefine todas as métricas para o valor padrão (reinício de progresso)
 */
function resetStats(username) {
  if (!username) {
    try {
      username = window.CURRENT_USER || localStorage.getItem('letrix_user') || null;
    } catch (e) {
      username = window.CURRENT_USER || null;
    }
  }
  saveStats(DEFAULT_STATS, username);
  // Atualiza dinamicamente o painel caso a tela do dashboard esteja aberta
  if (typeof updateDashboardUI === 'function') {
    updateDashboardUI();
  }
}

/**
 * Registra dados de desempenho de uma palavra no Letrix Palavras
 * @param {boolean} isCorrect - Se o usuário acertou
 * @param {boolean} isFirstTry - Se resolveu de primeira (sem errar e sem dicas)
 * @param {boolean} hintUsed - Se utilizou o recurso de dica
 * @param {number} timeSec - Tempo gasto em segundos
 * @param {string} category - Categoria da palavra (Ex: Frutas)
 */
function trackSpellingWord(isCorrect, isFirstTry, hintUsed, timeSec, category, wrongAttempts) {
  const stats = getStats();
  
  stats.spelling.played++;
  if (isCorrect) {
    stats.spelling.correct++;
    if (isFirstTry) {
      stats.spelling.correctFirstTry++;
    }
  }
  const errCount = typeof wrongAttempts === 'number' ? wrongAttempts : (isCorrect ? 0 : 1);
  stats.spelling.errors = (stats.spelling.errors || 0) + errCount;
  if (hintUsed) {
    stats.spelling.hintsUsed++;
  }
  stats.spelling.totalTimeSec += timeSec;

  // Incrementa a categoria no mapa para análise de interesse lexical da criança
  if (category) {
    if (!stats.spelling.categories[category]) {
      stats.spelling.categories[category] = 0;
    }
    stats.spelling.categories[category]++;
  }

  saveStats(stats);
}

/**
 * Registra dados de desempenho de uma rodada no Letrix Arrastar (labirinto)
 * @param {boolean} isWin - Se chegou à estrela final
 * @param {number} wallHits - Batidas na parede ocorridas na fase
 * @param {number} timeSec - Tempo gasto
 */
function trackDragAttempt(isWin, wallHits, timeSec) {
  const stats = getStats();

  stats.drag.played++;
  if (isWin) {
    stats.drag.wins++;
    stats.drag.totalTimeSec += timeSec;

    // Atualiza o tempo recorde se for a menor duração registrada
    if (stats.drag.fastestTimeSec === null || timeSec < stats.drag.fastestTimeSec) {
      stats.drag.fastestTimeSec = timeSec;
    }
  }
  stats.drag.wallHits += wallHits;

  saveStats(stats);
}

/**
 * Registra dados de desempenho de uma rodada no Letrix Memória
 * @param {boolean} isWin - Se completou todos os pares
 * @param {number} moves - Total de jogadas (tentativas de pares)
 * @param {number} timeSec - Tempo total decorrido
 */
function trackMemoryAttempt(isWin, moves, timeSec, matchesFound, wrongPairs) {
  const stats = getStats();

  stats.memory.played++;
  if (isWin) {
    stats.memory.wins++;
    stats.memory.totalTimeSec += timeSec;
    
    // Atualiza o tempo recorde se for a menor duração registrada
    if (stats.memory.fastestTimeSec === null || timeSec < stats.memory.fastestTimeSec) {
      stats.memory.fastestTimeSec = timeSec;
    }
  }
  stats.memory.totalMoves += moves;
  if (typeof matchesFound === 'number') {
    stats.memory.matches = (stats.memory.matches || 0) + matchesFound;
  }
  if (typeof wrongPairs === 'number') {
    stats.memory.wrongPairs = (stats.memory.wrongPairs || 0) + wrongPairs;
  }

  saveStats(stats);
}

/**
 * Registra desempenho de uma partida no Letrix Sudoku Infantil
 */
function trackSudokuAttempt(isWin, mistakes, timeSec, levelName, hintsUsedCount) {
  const stats = getStats();
  stats.sudoku.played++;
  if (isWin) {
    stats.sudoku.wins++;
    stats.sudoku.totalTimeSec += timeSec;
    if (stats.sudoku.fastestTimeSec === null || timeSec < stats.sudoku.fastestTimeSec) {
      stats.sudoku.fastestTimeSec = timeSec;
    }
  }
  stats.sudoku.mistakes += mistakes || 0;
  stats.sudoku.hintsUsed = (stats.sudoku.hintsUsed || 0) + (hintsUsedCount || 0);
  saveStats(stats);
}

/**
 * Registra desempenho de uma rodada em Desafios & Enigmas
 */
function trackEnigmasAttempt(isWin, correctAnswers, hintsUsed, timeSec, wrongAnswers) {
  const stats = getStats();
  stats.enigmas.played++;
  if (isWin) {
    stats.enigmas.wins++;
    if (stats.enigmas.fastestTimeSec === null || timeSec < stats.enigmas.fastestTimeSec) {
      stats.enigmas.fastestTimeSec = timeSec;
    }
  }
  stats.enigmas.correctAnswers += correctAnswers || 0;
  stats.enigmas.wrongAnswers = (stats.enigmas.wrongAnswers || 0) + (wrongAnswers || 0);
  stats.enigmas.hintsUsed += hintsUsed || 0;
  saveStats(stats);
}

/**
 * Registra resultado de uma rodada no Jogo da Velha Estratégico
 * @param {'win'|'draw'|'loss'} outcome
 */
function trackVelhaAttempt(outcome, modeName, timeSec) {
  const stats = getStats();
  stats.velha.played++;
  if (outcome === 'win') stats.velha.wins++;
  else if (outcome === 'draw') stats.velha.draws++;
  else stats.velha.losses++;
  stats.velha.totalTimeSec += timeSec || 0;
  saveStats(stats);
}
