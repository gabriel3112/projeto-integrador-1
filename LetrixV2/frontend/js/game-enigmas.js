/**
 * LETRIX – Lógica do Jogo Desafios & Enigmas
 *
 * Trabalha interpretação de pistas, formulação de hipóteses, ampliação de vocabulário,
 * sequências lógicas e pensamento crítico em 4 níveis progressivos.
 */

const ENIGMA_BANK = [
  // Nível 0: ⭐ Charadas (O que é, o que é?)
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Tem coroa, mas não é rei; tem escamas, mas não é peixe!',
    clue: 'É uma fruta amarelinha por dentro e bem docinha.',
    options: [
      { emoji: '🍍', text: 'Abacaxi' },
      { emoji: '👑', text: 'Príncipe' },
      { emoji: '🐟', text: 'Sardinha' },
      { emoji: '🌽', text: 'Milho' }
    ],
    answer: 0,
    explain: 'O abacaxi tem folhas no topo parecendo uma coroa e casca cheia de "escamas"!'
  },
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Quanto mais enxuga, mais molhada fica!',
    clue: 'Usamos depois de tomar banho ou lavar as mãos.',
    options: [
      { emoji: '☂️', text: 'Guarda-chuva' },
      { emoji: '🧴', text: 'Sabonete' },
      { emoji: '🛁', text: 'Toalha' },
      { emoji: '🌊', text: 'Onda' }
    ],
    answer: 2,
    explain: 'A toalha seca nosso corpo absorvendo a água, por isso vai ficando molhada!'
  },
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Tem dentes, mas nunca morde nem come nada!',
    clue: 'Ajuda a deixar o cabelo bem arrumado pela manhã.',
    options: [
      { emoji: '🐊', text: 'Jacaré' },
      { emoji: '🪥', text: 'Pente' },
      { emoji: '🍴', text: 'Garfo' },
      { emoji: '🦈', text: 'Tubarão' }
    ],
    answer: 1,
    explain: 'O pente tem "dentes" fininhos feitos para desembaraçar os cabelos!'
  },
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Sobe quando a chuva começa a cair!',
    clue: 'Seguramos na mão para não nos molhar na rua.',
    options: [
      { emoji: '🎈', text: 'Balão' },
      { emoji: '☁️', text: 'Nuvem' },
      { emoji: '☂️', text: 'Guarda-chuva' },
      { emoji: '🪁', text: 'Pipa' }
    ],
    answer: 2,
    explain: 'Quando começa a chover, abrimos e levantamos o guarda-chuva!'
  },
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Tem capa, mas não é super-herói; tem folhas, mas não é árvore!',
    clue: 'Dentro dele encontramos histórias e aventuras para ler.',
    options: [
      { emoji: '📖', text: 'Livro' },
      { emoji: '🌿', text: 'Planta' },
      { emoji: '🦸', text: 'Herói' },
      { emoji: '🪟', text: 'Janela' }
    ],
    answer: 0,
    explain: 'O livro tem capa protetora e muitas folhas de papel cheias de palavras!'
  },
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Cai em pé e corre deitada!',
    clue: 'Vem das nuvens e molha as plantas do jardim.',
    options: [
      { emoji: '🚲', text: 'Bicicleta' },
      { emoji: '🌧️', text: 'Chuva' },
      { emoji: '🐍', text: 'Cobra' },
      { emoji: '⚽', text: 'Bola' }
    ],
    answer: 1,
    explain: 'As gotas da chuva caem de cima para baixo (em pé) e escorrem pelo chão (deitadas)!'
  },
  {
    level: 0,
    badge: '⭐ Charada',
    question: 'O que é, o que é? Anda com os pés na cabeça!',
    clue: 'É um bichinho minúsculo que adora coçar a cabeleira.',
    options: [
      { emoji: '🐜', text: 'Formiga' },
      { emoji: '🐛', text: 'Piolho' },
      { emoji: '🎩', text: 'Chapéu' },
      { emoji: '🐢', text: 'Tartaruga' }
    ],
    answer: 1,
    explain: 'O piolho caminha bem no alto da cabeça das pessoas!'
  },

  // Nível 1: ⭐⭐ Pistas Lógicas
  {
    level: 1,
    badge: '⭐⭐ Pista Lógica',
    question: 'Ana, Bia e Caio têm 1 animal cada: cachorro, gato e peixe. Ana não gosta de latidos e Caio tem um animal que vive na água. Qual é o animal de Bia?',
    clue: 'Descubra primeiro o de Caio (água), depois elimine o de Ana.',
    options: [
      { emoji: '🐱', text: 'Gato' },
      { emoji: '🐟', text: 'Peixe' },
      { emoji: '🐶', text: 'Cachorro' },
      { emoji: '🐰', text: 'Coelho' }
    ],
    answer: 2,
    explain: 'Caio ficou com o peixe (água). Ana não quis o que late (cachorro), então ficou com o gato. Sobrou o cachorro para a Bia!'
  },
  {
    level: 1,
    badge: '⭐⭐ Pista Lógica',
    question: 'Numa corrida, Lucas chegou depois de Sofia. Sofia chegou logo atrás de Bruno. Quem ganhou o 1º lugar?',
    clue: 'Coloque os três nomes em fila do primeiro ao último.',
    options: [
      { emoji: '🧒', text: 'Lucas' },
      { emoji: '👧', text: 'Sofia' },
      { emoji: '👦', text: 'Bruno' },
      { emoji: '🤝', text: 'Empatou' }
    ],
    answer: 2,
    explain: 'Se Sofia veio atrás de Bruno, e Lucas veio depois de Sofia, a ordem é: 1º Bruno, 2º Sofia, 3º Lucas!'
  },
  {
    level: 1,
    badge: '⭐⭐ Pista Lógica',
    question: 'Tenho 3 caixas: Azul, Verde e Amarela. O tesouro NÃO está na Azul. A caixa Amarela está vazia. Onde está o tesouro?',
    clue: 'Use a eliminação das caixas que não têm nada.',
    options: [
      { emoji: '🟦', text: 'Caixa Azul' },
      { emoji: '🟩', text: 'Caixa Verde' },
      { emoji: '🟨', text: 'Caixa Amarela' },
      { emoji: '🟥', text: 'Caixa Vermelha' }
    ],
    answer: 1,
    explain: 'Se não está na Azul e a Amarela está vazia, só pode estar na Caixa Verde!'
  },
  {
    level: 1,
    badge: '⭐⭐ Pista Lógica',
    question: 'Todo dia depois da escola, Léo faz 3 coisas nesta ordem: lava as mãos, almoça e escova os dentes. O que Léo faz imediatamente ANTES de escovar os dentes?',
    clue: 'Leia a sequência do começo ao fim com atenção à palavra ANTES.',
    options: [
      { emoji: '🧼', text: 'Lava as mãos' },
      { emoji: '🍽️', text: 'Almoça' },
      { emoji: '🎒', text: 'Vai à escola' },
      { emoji: '😴', text: 'Dorme' }
    ],
    answer: 1,
    explain: 'Na ordem: 1º lava as mãos → 2º almoça → 3º escova os dentes. Logo antes de escovar, ele almoça!'
  },
  {
    level: 1,
    badge: '⭐⭐ Pista Lógica',
    question: 'Qual destes objetos NÃO pertence ao mesmo grupo dos outros três?',
    clue: 'Pense para que serve cada objeto: três são do mesmo ambiente!',
    options: [
      { emoji: '✏️', text: 'Lápis' },
      { emoji: '📒', text: 'Caderno' },
      { emoji: '🩹', text: 'Borracha' },
      { emoji: '🥄', text: 'Colher' }
    ],
    answer: 3,
    explain: 'Lápis, caderno e borracha são materiais escolares; a colher é um utensílio de cozinha!'
  },
  {
    level: 1,
    badge: '⭐⭐ Pista Lógica',
    question: 'Se ontem foi terça-feira, que dia da semana será AMANHÃ?',
    clue: 'Descubra primeiro que dia é HOJE!',
    options: [
      { emoji: '📅', text: 'Quarta-feira' },
      { emoji: '📅', text: 'Quinta-feira' },
      { emoji: '📅', text: 'Sexta-feira' },
      { emoji: '📅', text: 'Segunda-feira' }
    ],
    answer: 1,
    explain: 'Se ontem foi terça-feira, hoje é quarta-feira, portanto amanhã será quinta-feira!'
  },

  // Nível 2: ⭐⭐⭐ Sequências & Padrões
  {
    level: 2,
    badge: '⭐⭐⭐ Sequência',
    question: 'Observe o padrão: 🌙  ⭐  ☀️  🌙  ⭐  ❓ — Qual figura completa a sequência?',
    clue: 'O ciclo se repete de 3 em 3 figuras.',
    options: [
      { emoji: '🌙', text: 'Lua' },
      { emoji: '⭐', text: 'Estrela' },
      { emoji: '☀️', text: 'Sol' },
      { emoji: '☁️', text: 'Nuvem' }
    ],
    answer: 2,
    explain: 'A sequência repete Lua, Estrela, Sol! Depois da segunda Estrela vem o Sol (☀️).'
  },
  {
    level: 2,
    badge: '⭐⭐⭐ Sequência',
    question: 'Qual número completa o padrão?   2  –  4  –  6  –  8  –  ❓',
    clue: 'Cada número aumenta de 2 em 2.',
    options: [
      { emoji: '9️⃣', text: '9' },
      { emoji: '🔟', text: '10' },
      { emoji: '1️⃣', text: '11' },
      { emoji: '2️⃣', text: '12' }
    ],
    answer: 1,
    explain: 'Somando 2 a cada passo (8 + 2), chegamos ao número 10!'
  },
  {
    level: 2,
    badge: '⭐⭐⭐ Sequência',
    question: 'Observe as letras do alfabeto:  A  –  C  –  E  –  G  –  ❓',
    clue: 'Estamos pulando sempre 1 letra do alfabeto (B, D, F...).',
    options: [
      { emoji: '🇭', text: 'Letra H' },
      { emoji: '🇮', text: 'Letra I' },
      { emoji: '🇯', text: 'Letra J' },
      { emoji: '🇰', text: 'Letra K' }
    ],
    answer: 1,
    explain: 'Pulando o H depois do G, a próxima letra da sequência é a letra I!'
  },
  {
    level: 2,
    badge: '⭐⭐⭐ Sequência',
    question: 'Complete a fila:  🍎  🍌  🍌  🍎  🍌  ❓',
    clue: 'Há sempre 1 maçã seguida de 2 bananas.',
    options: [
      { emoji: '🍎', text: 'Maçã' },
      { emoji: '🍌', text: 'Banana' },
      { emoji: '🍇', text: 'Uva' },
      { emoji: '🍓', text: 'Morango' }
    ],
    answer: 1,
    explain: 'O bloco é (Maçã, Banana, Banana). Falta a segunda Banana!'
  },
  {
    level: 2,
    badge: '⭐⭐⭐ Sequência',
    question: 'Descubra a regra:  20  –  17  –  14  –  11  –  ❓',
    clue: 'Os números estão diminuindo de 3 em 3.',
    options: [
      { emoji: '9️⃣', text: '9' },
      { emoji: '8️⃣', text: '8' },
      { emoji: '7️⃣', text: '7' },
      { emoji: '6️⃣', text: '6' }
    ],
    answer: 1,
    explain: 'Subtraindo 3 de 11 (11 - 3), o próximo número é 8!'
  },
  {
    level: 2,
    badge: '⭐⭐⭐ Sequência',
    question: 'Qual par completa o padrão das formas?   🔴 🟦 🔴 🟦 🟦 🔴 🟦 🟦 ❓',
    clue: 'Repare que o quadrado azul aparece uma vez a mais a cada círculo vermelho.',
    options: [
      { emoji: '🔴', text: 'Círculo Vermelho' },
      { emoji: '🟦', text: 'Quadrado Azul' },
      { emoji: '🔺', text: 'Triângulo' },
      { emoji: '⭐', text: 'Estrela' }
    ],
    answer: 1,
    explain: '1 azul, depois 2 azuis, depois 3 azuis! Falta o terceiro quadrado azul (🟦).'
  },

  // Nível 3: ⭐⭐⭐⭐ Mestre dos Enigmas
  {
    level: 3,
    badge: '⭐⭐⭐⭐ Enigma Mestre',
    question: 'Em uma árvore havia 5 passarinhos. Um menino bateu palmas e 2 voaram para longe. Quantos passarinhos ficaram na árvore?',
    clue: 'Atenção: conte apenas os que permaneceram no galho!',
    options: [
      { emoji: '🐦', text: '2 passarinhos' },
      { emoji: '🐦', text: '3 passarinhos' },
      { emoji: '🐦', text: '5 passarinhos' },
      { emoji: '🐦', text: '7 passarinhos' }
    ],
    answer: 1,
    explain: 'De 5 passarinhos, 2 voaram, então ficaram 5 - 2 = 3 passarinhos na árvore!'
  },
  {
    level: 3,
    badge: '⭐⭐⭐⭐ Enigma Mestre',
    question: 'O pai de Maria tem 4 filhas: Lalá, Lelé, Lili e... qual é o nome da quarta filha?',
    clue: 'Releia as três primeiras palavras da pergunta com muita calma!',
    options: [
      { emoji: '👧', text: 'Loló' },
      { emoji: '👧', text: 'Lulú' },
      { emoji: '👧', text: 'Maria' },
      { emoji: '👧', text: 'Ana' }
    ],
    answer: 2,
    explain: 'A pergunta já diz no início: "O pai de MARIA"! A quarta filha se chama Maria!'
  },
  {
    level: 3,
    badge: '⭐⭐⭐⭐ Enigma Mestre',
    question: 'Se 1 gato caça 1 rato em 3 minutos, quanto tempo 3 gatos juntos levam para caçar 3 ratos (cada um caçando o seu ao mesmo tempo)?',
    clue: 'Eles começam a caçar exatamente no mesmo minuto!',
    options: [
      { emoji: '⏱️', text: '1 minuto' },
      { emoji: '⏱️', text: '3 minutos' },
      { emoji: '⏱️', text: '6 minutos' },
      { emoji: '⏱️', text: '9 minutos' }
    ],
    answer: 1,
    explain: 'Como cada gato caça 1 rato ao mesmo tempo, todos terminam juntos em 3 minutos!'
  },
  {
    level: 3,
    badge: '⭐⭐⭐⭐ Enigma Mestre',
    question: 'Qual palavra escondida se forma juntando a 1ª sílaba de CA-SA + a 1ª de VA-CA + a última de GA-LO?',
    clue: 'Separe cada pedacinho: CA + VA + LO.',
    options: [
      { emoji: '🐴', text: 'CAVALO' },
      { emoji: '🐪', text: 'CAMELO' },
      { emoji: '🏠', text: 'CASACO' },
      { emoji: '🐓', text: 'GALO' }
    ],
    answer: 0,
    explain: 'Juntando CA (casa) + VA (vaca) + LO (galo), formamos CAVALO!'
  },
  {
    level: 3,
    badge: '⭐⭐⭐⭐ Enigma Mestre',
    question: 'Tenho duas moedas brasileiras que juntas somam R$ 1,50. Uma delas NÃO é de R$ 1,00. Quais são as duas moedas?',
    clue: 'Apenas UMA delas não é de 1 real — a outra pode ser!',
    options: [
      { emoji: '🪙', text: 'Duas de 50 centavos' },
      { emoji: '🪙', text: 'Uma de R$ 1,00 e uma de R$ 0,50' },
      { emoji: '🪙', text: 'Uma de R$ 0,50 e uma de R$ 0,25' },
      { emoji: '🪙', text: 'Duas de 25 centavos' }
    ],
    answer: 1,
    explain: 'A moeda de R$ 0,50 NÃO é de 1 real, e a outra É de R$ 1,00! Juntas somam R$ 1,50.'
  },
  {
    level: 3,
    badge: '⭐⭐⭐⭐ Enigma Mestre',
    question: 'Em uma sala há 4 cantos. Em cada canto há 1 gato, e na frente de cada gato há 3 gatos. Quantos gatos há no total dentro da sala?',
    clue: 'Cada gato no canto enxerga os gatos dos outros 3 cantos!',
    options: [
      { emoji: '🐱', text: '4 gatos' },
      { emoji: '🐱', text: '8 gatos' },
      { emoji: '🐱', text: '12 gatos' },
      { emoji: '🐱', text: '16 gatos' }
    ],
    answer: 0,
    explain: 'São apenas 4 gatos, um em cada canto! Cada um vê os outros 3 à sua frente.'
  }
];

const ENIGMA_LEVEL_NAMES = [
  '⭐ Charadas',
  '⭐⭐ Pistas Lógicas',
  '⭐⭐⭐ Sequências',
  '⭐⭐⭐⭐ Mestre dos Enigmas'
];

const QUESTIONS_PER_ROUND = 5;

let currentEnigmaLv = 0;
let roundQuestions = [];
let currentIndex = 0;
let score = 0;
let lives = 3;
let wrongAnswers = 0;
let hintsUsed = 0;
let hintRevealedForCurrent = false;
let questionAnswered = false;
let elapsedSec = 0;
let timerHandle = null;

function shuffleList(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function initEnigmas() {
  clearInterval(timerHandle);
  document.getElementById('overlay').classList.remove('show');

  const pool = ENIGMA_BANK.filter(item => item.level === currentEnigmaLv);
  roundQuestions = shuffleList(pool).slice(0, Math.min(QUESTIONS_PER_ROUND, pool.length));
  currentIndex = 0;
  score = 0;
  lives = 3;
  wrongAnswers = 0;
  hintsUsed = 0;
  elapsedSec = 0;

  document.getElementById('score-val').textContent = '0';
  document.getElementById('hints-used-val').textContent = '0';
  document.getElementById('timer-val').textContent = '0';

  renderLives();
  renderCurrentEnigma();

  timerHandle = setInterval(() => {
    elapsedSec++;
    document.getElementById('timer-val').textContent = elapsedSec;
  }, 1000);
}

function renderLives() {
  const el = document.getElementById('lives-display');
  if (!el) return;
  el.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const h = document.createElement('span');
    h.className = 'heart' + (i >= lives ? ' lost' : '');
    h.textContent = '❤️';
    el.appendChild(h);
  }
}

function updateProgress() {
  const total = roundQuestions.length || 1;
  const completed = currentIndex + (questionAnswered ? 1 : 0);
  const pct = Math.round((completed / total) * 100);
  document.getElementById('progress-text').textContent = `Enigma ${Math.min(currentIndex + 1, total)} de ${total}`;
  document.getElementById('progress-pct').textContent = `${pct}%`;
  document.getElementById('progress-fill').style.width = `${pct}%`;
}

function renderCurrentEnigma() {
  const item = roundQuestions[currentIndex];
  if (!item) return;

  questionAnswered = false;
  hintRevealedForCurrent = false;

  document.getElementById('riddle-badge').textContent = item.badge;
  document.getElementById('riddle-question').textContent = item.question;

  const clueBtn = document.getElementById('btn-clue');
  clueBtn.disabled = false;
  clueBtn.textContent = '💡 Ver Pista';

  const clueBox = document.getElementById('clue-box');
  clueBox.hidden = true;
  document.getElementById('clue-text').textContent = item.clue;

  const explainBox = document.getElementById('explain-box');
  explainBox.hidden = true;
  document.getElementById('btn-advance').disabled = true;

  const grid = document.getElementById('options-grid');
  grid.innerHTML = '';

  item.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.innerHTML = `<span class="option-emoji">${opt.emoji}</span><span>${opt.text}</span>`;
    btn.addEventListener('click', () => handleAnswer(idx, btn));
    grid.appendChild(btn);
  });

  updateProgress();
}

function revealClue() {
  if (questionAnswered || hintRevealedForCurrent) return;
  hintRevealedForCurrent = true;
  hintsUsed++;
  document.getElementById('hints-used-val').textContent = hintsUsed;
  document.getElementById('clue-box').hidden = false;

  const clueBtn = document.getElementById('btn-clue');
  clueBtn.disabled = true;
  clueBtn.textContent = '✅ Pista aberta';
}

function handleAnswer(selectedIdx, btnEl) {
  if (questionAnswered) return;
  const item = roundQuestions[currentIndex];

  if (selectedIdx === item.answer) {
    questionAnswered = true;
    score++;
    document.getElementById('score-val').textContent = score;

    btnEl.classList.add('correct');
    document.querySelectorAll('.option-btn').forEach(b => { b.disabled = true; });
    document.getElementById('btn-clue').disabled = true;

    const advBtn = document.getElementById('btn-advance');
    advBtn.disabled = false;
    advBtn.textContent = currentIndex < roundQuestions.length - 1 ? 'Próximo Enigma ➜' : 'Ver Resultado 🏆';
    document.getElementById('explain-text').textContent = `🎉 Muito bem! ${item.explain}`;
    document.getElementById('explain-box').hidden = false;
    updateProgress();
  } else {
    btnEl.classList.add('wrong');
    btnEl.disabled = true;
    wrongAnswers++;
    lives--;
    renderLives();

    if (navigator.vibrate) navigator.vibrate(140);

    if (lives <= 0) {
      questionAnswered = true;
      document.querySelectorAll('.option-btn').forEach(b => { b.disabled = true; });
      setTimeout(() => finishEnigmas(false), 450);
    }
  }
}

function nextEnigma() {
  if (!questionAnswered || lives <= 0) return;

  if (currentIndex < roundQuestions.length - 1) {
    currentIndex++;
    renderCurrentEnigma();
  } else {
    finishEnigmas(score >= roundQuestions.length);
  }
}

function finishEnigmas(isWin) {
  clearInterval(timerHandle);
  const reallyWon = Boolean(isWin) && score >= roundQuestions.length && lives > 0;
  const lvName = ENIGMA_LEVEL_NAMES[currentEnigmaLv] || ENIGMA_LEVEL_NAMES[0];
  const points = reallyWon ? Math.max(100 - hintsUsed * 8 - (3 - lives) * 10, 30) : Math.max(score * 15, 10);
  const patientName = localStorage.getItem('letrix_user') || 'Convidado';

  if (typeof trackEnigmasAttempt === 'function') {
    trackEnigmasAttempt(reallyWon, score, hintsUsed, elapsedSec, wrongAnswers);
  }
  if (typeof salvarPartida === 'function') {
    salvarPartida({
      user: patientName,
      jogo: 'Letrix Enigmas',
      resultado: reallyWon ? 'Vitória' : 'Derrota',
      pontos: points,
      tempo: elapsedSec,
      acertos: score,
      erros: wrongAnswers,
      dicas: hintsUsed,
      detalhes: `Modo: ${lvName} | Acertos: ${score}/${roundQuestions.length} | Pistas: ${hintsUsed}`
    });
  } else if (typeof salvarResultadoAPI === 'function') {
    salvarResultadoAPI(patientName, 'Letrix Enigmas', points, elapsedSec);
  }

  if (reallyWon) launchConfetti();
  showEndOverlay(reallyWon, lvName);
}

function showEndOverlay(isWin, lvName) {
  const emojiEl = document.getElementById('ov-emoji');
  const titleEl = document.getElementById('ov-title');
  const subEl = document.getElementById('ov-sub');
  const statusEl = document.getElementById('ov-status');
  const btn = document.getElementById('btn-next');

  if (isWin) {
    emojiEl.textContent = '🕵️';
    titleEl.textContent = 'Enigmas Desvendados!';
    subEl.textContent = `Você completou ${lvName} usando muito raciocínio crítico!`;
    statusEl.className = 'overlay-status ok';
    statusEl.textContent = `${score} de ${roundQuestions.length} acertos · ${elapsedSec}s`;
    btn.className = 'btn-next ok';

    if (currentEnigmaLv < ENIGMA_LEVEL_NAMES.length - 1) {
      btn.textContent = '🚀 Próxima Fase ➜';
      btn.onclick = () => {
        currentEnigmaLv++;
        document.querySelectorAll('.lv-chip').forEach((c, idx) => {
          c.classList.toggle('active', idx === currentEnigmaLv);
        });
        initEnigmas();
      };
    } else {
      btn.textContent = '🔄 Jogar Novamente';
      btn.onclick = () => initEnigmas();
    }
  } else {
    emojiEl.textContent = '🔍';
    titleEl.textContent = 'Fim das Vidas!';
    subEl.textContent = 'Use as pistas com calma na próxima tentativa para testar suas hipóteses!';
    statusEl.className = 'overlay-status fail';
    statusEl.textContent = `${score} de ${roundQuestions.length} acertos`;
    btn.className = 'btn-next fail';
    btn.textContent = '🔄 Tentar de Novo';
    btn.onclick = () => initEnigmas();
  }

  document.getElementById('overlay').classList.add('show');
}

function launchConfetti() {
  const wrap = document.getElementById('confetti-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  const colors = ['#FF6B6B', '#55EFC4', '#FDCB6E', '#A29BFE', '#74B9FF', '#FD79A8'];
  for (let i = 0; i < 45; i++) {
    const c = document.createElement('div');
    c.className = 'conf';
    c.style.left = Math.random() * 100 + '%';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.width = (7 + Math.random() * 7) + 'px';
    c.style.height = (9 + Math.random() * 9) + 'px';
    c.style.animationDelay = (Math.random() * 0.5) + 's';
    wrap.appendChild(c);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.lv-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.lv-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentEnigmaLv = parseInt(chip.dataset.lv, 10) || 0;
      initEnigmas();
    });
  });

  document.getElementById('btn-clue').addEventListener('click', revealClue);
  document.getElementById('btn-advance').addEventListener('click', nextEnigma);

  initEnigmas();
});
