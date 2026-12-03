# Letrix – Alfabetização Lúdica e Apoio Psicopedagógico 🧩🔤

> **Projeto Integrador / Trabalho de Conclusão de Curso**  
> **Curso**: Análise e Desenvolvimento de Sistemas (ADS) – CEUB  
> **Desenvolvedores**: Gabriel Matheus Silva Souza, Davi Arthur Altino De Souza e Vinícius Bernardo Vieira  
> **Psicóloga Parceira**: Alessandra Karla Carneiro (Psicóloga Clínica)

O **Letrix** é uma solução pedagógica e lúdica desenvolvida como **Progressive Web App (PWA)** com suporte a funcionamento offline (*Offline-First*) e integração com API backend Node.js/Express e banco de dados MySQL. O projeto reúne **6 jogos educativos** voltados à alfabetização, coordenação motora fina, memória de trabalho, raciocínio lógico e planejamento estratégico, além de um **Painel Pedagógico e Área Clínica da Profissional** com gráficos SVG interativos e síntese de apoio a laudos.

---

## 🎮 Módulos Educativos e Funcionalidades

1. **Letrix Palavras (`jogar.html`)** — Formação de palavras com pictogramas (emojis), distratores ortográficos, cronômetro, vidas, dica e opção de pular palavra.
2. **Letrix Arrastar (`drag.html`)** — Labirinto vetorial em SVG com 6 níveis progressivos para treino de coordenação motora fina e controle inibitório.
3. **Letrix Memória (`memoria.html`)** — Associação imagem-palavra em 5 níveis progressivos (6 a 15 pares) com cartas 3D.
4. **Sudoku Infantil (`sudoku.html`)** — Grades `4×4` (figuras e números) e `6×6` geradas dinamicamente com verificação de solução única via backtracking.
5. **Desafios & Enigmas (`enigmas.html`)** — 4 níveis de charadas, pistas lógicas, sequências e enigmas investigativos com explicações pedagógicas.
6. **Velha Estratégica (`velha.html`)** — Tabuleiros `3×3` (incluindo IA com algoritmo Minimax no modo Mestre) e `4×4` com pedras de bloqueio, contra o Robô Letrix ou 2 jogadores.
7. **Painel Pedagógico & Área da Profissional (`dashboard.html`)** — Estatísticas dos 6 jogos, histórico filtrável (IndexedDB), justificativa pedagógica alinhada à BNCC, acesso protegido por PIN (SHA-256), 4 gráficos clínicos em SVG puro, síntese automática de apoio a laudos, anotações clínicas por paciente, impressão (`@media print`) e exportação JSON.

---

## 📁 Estrutura do Repositório

O projeto é organizado na pasta `LetrixV2/` dividido em duas camadas principais:

```text
LetrixV2/
├── backend/                     # Servidor API Node.js/Express e Banco MySQL
│   ├── .env                     # Variáveis de ambiente locais (não versionado)
│   ├── .env.example             # Modelo de configuração das variáveis
│   ├── .gitignore               # Ignora node_modules e .env
│   ├── package.json             # Dependências (Express, MySQL2, CORS, Dotenv)
│   ├── schema.sql               # Script SQL de criação do banco LETRIX e tabela resultados
│   └── server.js                # Servidor HTTP com rotas REST e pool de conexões MySQL
└── frontend/                    # Interface do Usuário (PWA Instalável Offline-First)
    ├── assets/                  # Imagens, mascote, consultório, ícones PWA e áudio MP3
    ├── css/                     # Folhas de estilo dos jogos, painel, portfólio e PWA
    ├── js/
    │   ├── config.js            # Configuração centralizada da URL da API (API_URL)
    │   ├── audio.js             # Gerenciador de áudio global persistente (AudioManager)
    │   ├── dashboard.js         # Métricas pedagógicas agregadas (localStorage)
    │   ├── db.js                # Persistência local detalhada (IndexedDB LetrixDB)
    │   ├── palavras.js          # Base de palavras, pictogramas e categorias
    │   ├── game-palavras.js     # Lógica do jogo Letrix Palavras
    │   ├── game-drag.js         # Lógica do jogo Letrix Arrastar (SVG + colisão vetorial)
    │   ├── game-memoria.js      # Lógica do jogo Letrix Memória
    │   ├── game-sudoku.js       # Lógica do Sudoku Infantil (backtracking)
    │   ├── game-enigmas.js      # Lógica de Desafios & Enigmas
    │   ├── game-velha.js        # Lógica da Velha Estratégica (IA Minimax / Heurística)
    │   ├── profissional.js      # Área da Profissional (PIN, pacientes, notas e exportação)
    │   ├── profissional-charts.js # Análise clínica, 4 gráficos SVG e síntese para laudo
    │   └── pwa.js               # Gerenciador de PWA, instalação e ícone minimizado
    ├── index.html               # Tela principal / Menu inicial e cadastro de criança
    ├── jogar.html               # Tela do Letrix Palavras
    ├── drag.html                # Tela do Letrix Arrastar
    ├── memoria.html             # Tela do Letrix Memória
    ├── sudoku.html              # Tela do Sudoku Infantil
    ├── enigmas.html             # Tela de Desafios & Enigmas
    ├── velha.html               # Tela da Velha Estratégica
    ├── dashboard.html           # Painel Pedagógico e Área da Profissional
    ├── portfolio.html           # Portfólio da psicóloga parceira
    ├── creditos.html            # Créditos acadêmicos, autores e psicóloga
    ├── manifest.json            # Manifesto do Web App (PWA)
    └── sw.js                    # Service Worker (Cache First offline)
```

---

## 🛠️ Pré-requisitos

Para executar o projeto completo (Frontend PWA + Backend API + Banco MySQL), certifique-se de ter instalado no computador:

- **Node.js** (versão 18 ou superior) -> [Download Node.js](https://nodejs.org/)
- **MySQL Server** (versão 8.0+) ou MariaDB (via XAMPP, WAMP ou instalação direta)

---

## 🚀 Passo a Passo de Execução

### 1. Configurar o Banco de Dados (MySQL)
1. Abra o seu gerenciador de banco de dados MySQL (MySQL Workbench, phpMyAdmin, DBeaver ou CLI).
2. Execute o script contido em `LetrixV2/backend/schema.sql`:
   ```sql
   CREATE DATABASE IF NOT EXISTS LETRIX;
   USE LETRIX;

   CREATE TABLE IF NOT EXISTS resultados (
       id INT AUTO_INCREMENT PRIMARY KEY,
       nome_paciente VARCHAR(100) NOT NULL,
       jogo VARCHAR(50) NOT NULL,
       pontuacao INT NOT NULL,
       duracao_segundos INT,
       data_sessao DATETIME DEFAULT CURRENT_TIMESTAMP
   );
   ```

### 2. Configurar e Iniciar o Backend (API Node.js)
1. Navegue até o diretório do backend:
   ```bash
   cd LetrixV2/backend
   ```
2. Crie o arquivo `.env` baseado no `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *Edite o arquivo `.env` se a senha do seu MySQL local for diferente de vazia.*

3. Instale as dependências:
   ```bash
   npm install
   ```
4. Inicie o servidor:
   ```bash
   npm start
   ```
   *A API estará rodando em `http://localhost:3000`.*

---

### 3. Executar o Frontend (PWA)
1. Abra a pasta `LetrixV2/frontend/` em um servidor web local:
   - **Opção A (VS Code)**: Clique com o botão direito em `LetrixV2/frontend/index.html` e selecione **Open with Live Server**.
   - **Opção B (npx serve)**:
     ```bash
     npx serve LetrixV2/frontend
     ```
2. Abra o endereço indicado no navegador (ex: `http://localhost:5500` ou `http://localhost:3000`).
3. **Instalação PWA**: Clique no botão **"📲 Instalar App"** na tela inicial para instalar o aplicativo nativamente no celular ou computador.

---

## 🌐 Endpoints da API RESTful (`http://localhost:3000/api`)

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifica o estado de funcionamento da API |
| `POST` | `/api/resultados` | Salva o resultado de uma partida no banco MySQL |
| `GET` | `/api/resultados` | Retorna o histórico de resultados gravados no banco |

---

## 💡 Tecnologias Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Web App Manifest, Service Workers (Cache API), IndexedDB.
- **Backend**: Node.js, Express, MySQL2 (`mysql2/promise` com Connection Pool), CORS, Dotenv.
- **Banco de Dados**: MySQL 8.0+.