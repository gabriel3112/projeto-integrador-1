/**
 * LETRIX – Gerenciador de Banco de Dados local (IndexedDB)
 * 
 * Este arquivo cria e gerencia o banco de dados 'LetrixDB' no navegador da criança.
 * Ele permite armazenar o histórico individual detalhado de todas as partidas jogadas,
 * fornecendo persistência robusta sem necessidade de servidores externos.
 */

const DB_NAME = 'LetrixDB'; // Nome do banco de dados
const DB_VERSION = 2;      // Versão do banco de dados (incrementado para adicionar store `usuarios`)
const STORE_NAME = 'partidas'; // Nome da tabela/loja de objetos de partidas

/**
 * Abre a conexão com o banco de dados IndexedDB
 * @returns {Promise<IDBDatabase>} Promise que resolve com o banco de dados aberto
 */
function abrirDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // Evento disparado caso a versão mude ou seja a primeira criação do banco
    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Cria a loja de objetos 'partidas' com chave autoincrementável (id)
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
        // Cria índice baseado na data/timestamp para facilitar a ordenação cronológica
        store.createIndex('data', 'timestamp', { unique: false });
      }

      // Adiciona nova loja de usuários (profiles) quando atualizar a versão do DB
      if (!db.objectStoreNames.contains('usuarios')) {
        const ustore = db.createObjectStore('usuarios', { keyPath: 'id', autoIncrement: true });
        // Índice por nome para consultas rápidas
        ustore.createIndex('name', 'name', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result); // Conexão estabelecida com sucesso
    };

    request.onerror = (event) => {
      console.error("Erro ao abrir o banco de dados IndexedDB:", event.target.error);
      reject(event.target.error);
    };
  });
}

/**
 * Salva um novo registro de partida no banco de dados de forma assíncrona
 * @param {object} partida - Dados da partida (jogo, resultado, tempo, timestamp, detalhes)
 * @returns {Promise<number>} Promise que resolve com o ID gerado para o registro
 */
function salvarPartida(partida) {
  return new Promise((resolve, reject) => {
    abrirDB().then(db => {
      // Abre uma transação de leitura e escrita
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      // Adiciona o registro com o timestamp atual automático se não for fornecido
      if (!partida.timestamp) {
        partida.timestamp = new Date().getTime();
      }

      // Se existir um usuário logado globalmente, anexa ao registro (login sem senha support)
      try {
        const user = localStorage.getItem('letrix_user');
        if (user) partida.user = user;
      } catch (e) {
        // Ignora erros de localStorage
      }

      const request = store.add(partida);

      request.onsuccess = (event) => {
        // Tenta sincronizar o resultado com o servidor backend MySQL
        if (typeof salvarResultadoAPI === 'function') {
          const nomeUser = partida.user || 'Convidado';
          const nomeJogo = partida.jogo || 'Letrix';
          const pontuacao = typeof partida.pontos === 'number' ? partida.pontos : (partida.resultado === 'Vitória' || partida.resultado === 'Ganhou' ? 100 : 0);
          const duracao = partida.tempo || partida.tempoSec || 0;
          salvarResultadoAPI(nomeUser, nomeJogo, pontuacao, duracao);
        }
        resolve(event.target.result); // Retorna o ID auto-incremental do registro inserido
      };

      request.onerror = (event) => {
        console.error("Erro ao salvar partida no banco de dados:", event.target.error);
        reject(event.target.error);
      };
    }).catch(reject);
  });
}

/**
 * Recupera todos os registros de partidas salvos no banco de dados
 * @returns {Promise<Array>} Promise que resolve com um array de objetos de partida ordenados por data decrescente
 */
function obterPartidas() {
  return new Promise((resolve, reject) => {
    abrirDB().then(db => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('data');
      
      const partidas = [];

      // Abre cursor no índice de data de trás para frente (IDBCursorWithValue.prev) para listar as mais recentes primeiro
      const request = index.openCursor(null, 'prev');

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          partidas.push(cursor.value);
          cursor.continue(); // Avança para o próximo registro
        } else {
          resolve(partidas); // Fim da leitura, retorna lista completa
        }
      };

      request.onerror = (event) => {
        console.error("Erro ao ler histórico do banco de dados:", event.target.error);
        reject(event.target.error);
      };
    }).catch(reject);
  });
}

/**
 * Salva um perfil de usuário na loja `usuarios`
 * @param {object} user - Objeto com campos: name, age, escolaridade, handedness, responsavel, contact, email, created
 * @returns {Promise<number>} id gerado
 */
function salvarUsuario(user) {
  return new Promise((resolve, reject) => {
    abrirDB().then(db => {
      const transaction = db.transaction('usuarios', 'readwrite');
      const store = transaction.objectStore('usuarios');

      if (!user.created) user.created = new Date().getTime();

      const request = store.add(user);
      request.onsuccess = (event) => resolve(event.target.result);
      request.onerror = (event) => {
        console.error('Erro ao salvar usuario no IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    }).catch(reject);
  });
}

/**
 * Recupera todos os perfis de usuários salvos
 * @returns {Promise<Array>} lista de usuários ordenada por criação (mais recente primeiro)
 */
function obterUsuarios() {
  return new Promise((resolve, reject) => {
    abrirDB().then(db => {
      const transaction = db.transaction('usuarios', 'readonly');
      const store = transaction.objectStore('usuarios');

      const usuarios = [];
      const request = store.openCursor(null, 'prev');
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          usuarios.push(cursor.value);
          cursor.continue();
        } else {
          resolve(usuarios);
        }
      };
      request.onerror = (event) => {
        console.error('Erro ao ler usuarios do IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    }).catch(reject);
  });
}

/**
 * Limpa completamente todos os registros do banco de dados IndexedDB
 * @returns {Promise<void>}
 */
function limparBancoDados() {
  return new Promise((resolve, reject) => {
    abrirDB().then(db => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        resolve(); // Limpeza concluída
      };

      request.onerror = (event) => {
        console.error("Erro ao limpar banco de dados:", event.target.error);
        reject(event.target.error);
      };
    }).catch(reject);
  });
}

/**
 * Remove somente as partidas associadas ao usuário informado.
 * @param {string} username - Nome do usuário atual
 * @returns {Promise<void>}
 */
function removerPartidasDoUsuario(username) {
  if (typeof username !== 'string' || !username.trim()) {
    return Promise.reject(new Error('É necessário informar um usuário para remover partidas.'));
  }

  return abrirDB().then(db => new Promise((resolve, reject) => {
    let transaction;
    try {
      transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.openCursor();

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (!cursor) return;

        if (cursor.value.user === username) {
          cursor.delete();
        }
        cursor.continue();
      };

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error || new Error('Falha ao remover partidas do usuário.'));
      };

      transaction.onabort = () => {
        db.close();
        reject(transaction.error || new Error('A remoção das partidas foi cancelada.'));
      };
    } catch (error) {
      if (transaction) transaction.abort();
      db.close();
      reject(error);
    }
  }));
}

const LOGIN_HISTORY_KEY = 'letrix_login_history';

/**
 * Registra localmente quando um usuário faz login (para visibilidade no painel da profissional).
 * @param {string} username - Nome do usuário
 */
function registrarLoginUsuario(username) {
  const cleanName = typeof username === 'string' ? username.trim() : '';
  if (!cleanName) return;

  try {
    const raw = localStorage.getItem(LOGIN_HISTORY_KEY);
    const history = raw ? JSON.parse(raw) : {};
    const prev = history[cleanName] || { name: cleanName, loginCount: 0, lastLogin: null };
    history[cleanName] = {
      name: cleanName,
      loginCount: (Number(prev.loginCount) || 0) + 1,
      lastLogin: Date.now()
    };
    localStorage.setItem(LOGIN_HISTORY_KEY, JSON.stringify(history));
  } catch (e) {
    console.warn('Não foi possível registrar histórico de login:', e);
  }
}

/**
 * Consolida todos os usuários registrados, logins e partidas para o painel da profissional.
 * @returns {Promise<Array<object>>} Lista consolidada ordenada pela atividade mais recente
 */
async function obterRegistrosConsolidados() {
  const [usuariosDB, partidasDB] = await Promise.all([
    obterUsuarios().catch(() => []),
    obterPartidas().catch(() => [])
  ]);

  let usuariosLS = [];
  let loginHistory = {};
  let currentUser = null;

  try { usuariosLS = JSON.parse(localStorage.getItem('letrix_users') || '[]'); } catch (e) {}
  try { loginHistory = JSON.parse(localStorage.getItem(LOGIN_HISTORY_KEY) || '{}'); } catch (e) {}
  try { currentUser = localStorage.getItem('letrix_user') || null; } catch (e) {}

  const map = new Map();

  function ensureUser(name) {
    const clean = typeof name === 'string' ? name.trim() : '';
    if (!clean) return null;
    if (!map.has(clean)) {
      map.set(clean, {
        name: clean,
        age: null,
        escolaridade: null,
        handedness: null,
        responsavel: null,
        contact: null,
        email: null,
        created: null,
        hasFullProfile: false,
        lastLogin: null,
        loginCount: 0,
        partidas: [],
        matchesCount: 0,
        lastMatchAt: null,
        lastActivity: 0
      });
    }
    return map.get(clean);
  }

  function mergeProfile(profile) {
    if (!profile || !profile.name) return;
    const entry = ensureUser(profile.name);
    if (!entry) return;
    entry.hasFullProfile = true;
    if (profile.age && !entry.age) entry.age = profile.age;
    if (profile.escolaridade && !entry.escolaridade) entry.escolaridade = profile.escolaridade;
    if (profile.handedness && !entry.handedness) entry.handedness = profile.handedness;
    if (profile.responsavel && !entry.responsavel) entry.responsavel = profile.responsavel;
    if (profile.contact && !entry.contact) entry.contact = profile.contact;
    if (profile.email && !entry.email) entry.email = profile.email;
    if (profile.created) {
      entry.created = entry.created ? Math.min(entry.created, Number(profile.created)) : Number(profile.created);
    }
  }

  usuariosLS.forEach(mergeProfile);
  usuariosDB.forEach(mergeProfile);

  Object.keys(loginHistory).forEach((key) => {
    const info = loginHistory[key];
    const entry = ensureUser((info && info.name) || key);
    if (!entry || !info) return;
    entry.loginCount = Math.max(entry.loginCount, Number(info.loginCount) || 0);
    if (info.lastLogin) {
      entry.lastLogin = Math.max(entry.lastLogin || 0, Number(info.lastLogin));
    }
  });

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('letrix_stats_')) {
        ensureUser(k.slice('letrix_stats_'.length));
      }
    }
  } catch (e) {}

  if (currentUser) {
    ensureUser(currentUser);
  }

  partidasDB.forEach((p) => {
    if (!p || !p.user) return;
    const entry = ensureUser(p.user);
    if (!entry) return;
    entry.partidas.push(p);
    entry.matchesCount = entry.partidas.length;
    if (p.timestamp) {
      entry.lastMatchAt = Math.max(entry.lastMatchAt || 0, Number(p.timestamp));
    }
  });

  const lista = Array.from(map.values());
  lista.forEach((entry) => {
    entry.lastActivity = Math.max(
      entry.lastMatchAt || 0,
      entry.lastLogin || 0,
      entry.created || 0
    );
  });

  lista.sort((a, b) => {
    if (b.lastActivity !== a.lastActivity) return b.lastActivity - a.lastActivity;
    return a.name.localeCompare(b.name, 'pt-BR');
  });

  return lista;
}
