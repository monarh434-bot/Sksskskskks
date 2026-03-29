const games = [
  {
    id: 'wheelPlus',
    title: 'Wheel Plus',
    subtitle: 'Колесо и быстрые ставки',
    badge: 'Live round',
    color: 'mix',
    desc: 'Ставка на цвет, ожидание таймера, затем медленная анимация и результат.',
    kind: 'wheel',
    options: [
      { id: 'red', label: 'Красное', cls: 'red', mult: 2 },
      { id: 'blue', label: 'Синее', cls: 'blue', mult: 2 },
      { id: 'green', label: '0', cls: 'green', mult: 14 },
    ],
  },
  {
    id: 'double',
    title: 'Double',
    subtitle: 'Множители и таймер',
    badge: 'Live round',
    color: 'blue',
    desc: 'Раунд с общей ставкой игроков: выбери множитель и дождись прокрутки.',
    kind: 'double',
    options: [2, 3, 5, 10, 20].map(v => ({ id: String(v), label: `x${v}`, cls: v >= 10 ? 'blue' : 'default', mult: v })),
  },
  {
    id: 'crash', title: 'Crash', subtitle: 'Скоро', badge: 'Soon', color: 'red', desc: 'Следующим этапом можно сделать общий раундовый crash.', placeholder: true,
  },
  {
    id: 'dice', title: 'Dice', subtitle: 'Скоро', badge: 'Soon', color: 'mix', desc: 'Быстрый костяной режим под общий банк.', placeholder: true,
  },
];

const state = {
  balance: 12500,
  transactions: [
    { label: 'Стартовый баланс', meta: 'Сейчас', amount: 12500, type: 'win' },
    { label: 'Welcome bonus', meta: '2 мин назад', amount: 500, type: 'win' },
  ],
  currentGame: null,
  currentRound: null,
  roundTimer: null,
  playerSeed: 38,
  poolSeed: 8750,
};

const el = {
  tabs: [...document.querySelectorAll('.tab')],
  navButtons: [...document.querySelectorAll('[data-tab-target]')],
  gamesGrid: document.getElementById('gamesGrid'),
  featuredGames: document.getElementById('featuredGames'),
  gameModal: document.getElementById('gameModal'),
  gameBody: document.getElementById('gameBody'),
  gameTitle: document.getElementById('gameTitle'),
  gameSubtitle: document.getElementById('gameSubtitle'),
  topBalance: document.getElementById('topBalance'),
  balanceDisplay: document.getElementById('balanceDisplay'),
  walletBalance: document.getElementById('walletBalance'),
  modalBalance: document.getElementById('modalBalance'),
  transactionsList: document.getElementById('transactionsList'),
  closeGame: document.getElementById('closeGame'),
  randomGameBtn: document.getElementById('randomGameBtn'),
  navPlay: document.getElementById('navPlay'),
  depositBtn: document.getElementById('depositBtn'),
  bonusBtn: document.getElementById('bonusBtn'),
  onlineCount: document.getElementById('onlineCount'),
  poolCount: document.getElementById('poolCount'),
};

function money(v) {
  return `$${Math.round(v).toLocaleString('en-US')}`;
}

function updateBalances() {
  const value = money(state.balance);
  el.topBalance.textContent = value;
  el.balanceDisplay.textContent = value;
  el.walletBalance.textContent = value;
  el.modalBalance.textContent = value;
}

function renderTransactions() {
  el.transactionsList.innerHTML = state.transactions.map(item => `
    <div class="transaction-row glass">
      <div>
        <strong>${item.label}</strong>
        <small>${item.meta}</small>
      </div>
      <strong class="${item.type}">${item.amount > 0 ? '+' : ''}${money(item.amount)}</strong>
    </div>
  `).join('');
}

function addTransaction(label, amount) {
  state.transactions.unshift({ label, amount, type: amount >= 0 ? 'win' : 'lose', meta: 'Сейчас' });
  state.transactions = state.transactions.slice(0, 8);
  renderTransactions();
}

function changeBalance(delta, label) {
  state.balance += delta;
  updateBalances();
  addTransaction(label, delta);
}

function renderGameCard(game, compact = false) {
  return `
    <article class="game-card ${game.color}">
      <span class="badge">${game.badge}</span>
      <div>
        <h4>${game.title}</h4>
        <p>${compact ? game.subtitle : game.desc}</p>
      </div>
      <button class="play-btn" data-game="${game.id}">▶</button>
    </article>
  `;
}

function renderGames() {
  el.gamesGrid.innerHTML = games.map(g => renderGameCard(g, true)).join('');
  el.featuredGames.innerHTML = games.slice(0, 2).map(g => renderGameCard(g, false)).join('');
}

function switchTab(id) {
  el.tabs.forEach(tab => tab.classList.toggle('active', tab.id === id));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tabTarget === id));
}

function bindGlobalEvents() {
  el.navButtons.forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.tabTarget) switchTab(btn.dataset.tabTarget);
  }));
  el.closeGame.addEventListener('click', closeGame);
  el.randomGameBtn.addEventListener('click', () => openGame(['wheelPlus', 'double'][Math.floor(Math.random() * 2)]));
  el.navPlay.addEventListener('click', () => openGame('wheelPlus'));
  el.depositBtn.addEventListener('click', () => changeBalance(500, 'Пополнение demo'));
  el.bonusBtn.addEventListener('click', () => changeBalance(250, 'Bonus'));
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-game]');
    if (button) openGame(button.dataset.game);
  });
}

function openGame(id) {
  const game = games.find(g => g.id === id);
  if (!game) return;
  state.currentGame = id;
  state.currentRound = null;
  clearInterval(state.roundTimer);
  el.gameTitle.textContent = game.title;
  el.gameSubtitle.textContent = game.subtitle;
  el.gameBody.innerHTML = '';
  el.gameModal.classList.remove('hidden');
  el.gameModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');

  if (game.placeholder) {
    el.gameBody.innerHTML = `<div class="stage-card glass"><div class="result-box">Soon</div><p class="info-line big">Эту игру лучше собрать следующим этапом в таком же round-based стиле.</p></div>`;
    return;
  }

  const tpl = document.getElementById('roundGameTemplate').content.cloneNode(true);
  el.gameBody.appendChild(tpl);
  createRoundGame(game);
}

function closeGame() {
  clearInterval(state.roundTimer);
  el.gameModal.classList.add('hidden');
  el.gameModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
}

function createRoundGame(game) {
  const dom = {
    roundId: document.getElementById('roundId'),
    countdownLabel: document.getElementById('countdownLabel'),
    playersCount: document.getElementById('playersCount'),
    poolLabel: document.getElementById('poolLabel'),
    history: document.getElementById('gameHistory'),
    mainResult: document.getElementById('mainResult'),
    stageArea: document.getElementById('stageArea'),
    roundInfo: document.getElementById('roundInfo'),
    betInput: document.getElementById('betInput'),
    betOptions: document.getElementById('betOptions'),
    placeBetBtn: document.getElementById('placeBetBtn'),
    queuedBet: document.getElementById('queuedBet'),
  };

  const round = {
    id: Math.floor(1000 + Math.random() * 9000),
    countdown: 15,
    phase: 'betting',
    queuedOption: null,
    queuedAmount: 500,
    players: state.playerSeed + Math.floor(Math.random() * 20),
    pool: state.poolSeed + Math.floor(Math.random() * 8000),
    rotationBase: 0,
    history: game.kind === 'wheel'
      ? [12, 1, 0, 14, 3, 8, 15, 6]
      : [2, 3, 5, 2, 10, 2, 20],
  };
  state.currentRound = round;

  buildStageVisual(game, dom.stageArea);
  renderBetOptions(game, dom, round);
  renderHistory(game, dom.history, round.history);
  renderRoundMeta(dom, round);
  bindBetting(game, dom, round);
  startRoundLoop(game, dom, round);
}

function buildStageVisual(game, root) {
  if (game.kind === 'wheel') {
    root.innerHTML = `
      <div class="stage-stack">
        <div class="round-banner"><div class="banner-chip">Color bets</div><div class="banner-chip">Slow spin</div></div>
        <div class="wheel-pointer"></div>
        <div class="wheel-plus" id="liveWheel"></div>
      </div>`;
  } else {
    root.innerHTML = `
      <div class="stage-stack">
        <div class="round-banner"><div class="banner-chip">Multipliers</div><div class="banner-chip">Shared round</div></div>
        <div class="double-pointer"></div>
        <div class="double-wheel" id="liveDouble"></div>
        <div class="center-label" id="doubleLabel">x2</div>
      </div>`;
  }
}

function renderBetOptions(game, dom, round) {
  const cols = game.kind === 'wheel' ? 'cols-3' : 'cols-5';
  dom.betOptions.className = `bet-grid ${cols}`;
  dom.betOptions.innerHTML = game.options.map(option => `
    <button class="bet-choice ${option.cls || ''}" data-option="${option.id}">
      ${option.label}
      <small>x${option.mult}</small>
    </button>
  `).join('');
  if (game.kind === 'wheel') dom.mainResult.textContent = 'Ожидание';
  if (game.kind === 'double') dom.mainResult.textContent = 'x2';
  dom.queuedBet.textContent = 'Ставка не выбрана';
}

function renderHistory(game, root, values) {
  root.innerHTML = values.map(item => {
    const cls = game.kind === 'wheel'
      ? (item === 0 ? 'green' : [1,3,5,7,9,12,14,16].includes(item) ? 'red' : 'blue')
      : (item >= 10 ? 'gold' : item >= 5 ? 'red' : 'blue');
    const text = game.kind === 'wheel' ? item : `x${item}`;
    return `<div class="history-chip ${cls}">${text}</div>`;
  }).join('');
}

function renderRoundMeta(dom, round) {
  dom.roundId.textContent = `#${round.id}`;
  dom.playersCount.textContent = String(round.players);
  dom.poolLabel.textContent = money(round.pool);
}

function bindBetting(game, dom, round) {
  document.querySelectorAll('[data-chip]').forEach(btn => {
    btn.onclick = () => {
      const next = Math.max(1, Number(dom.betInput.value || 0) + Number(btn.dataset.chip));
      dom.betInput.value = String(next);
      if (round.queuedOption) updateQueuedText(game, dom, round);
    };
  });

  dom.betOptions.querySelectorAll('.bet-choice').forEach(btn => {
    btn.onclick = () => {
      if (round.phase !== 'betting') return;
      round.queuedOption = btn.dataset.option;
      dom.betOptions.querySelectorAll('.bet-choice').forEach(b => b.classList.toggle('selected', b.dataset.option === round.queuedOption));
      updateQueuedText(game, dom, round);
    };
  });

  dom.placeBetBtn.onclick = () => {
    if (round.phase !== 'betting') {
      dom.roundInfo.textContent = 'Ставки уже закрыты. Дождись следующего раунда.';
      return;
    }
    const amount = Number(dom.betInput.value || 0);
    if (!round.queuedOption) {
      dom.roundInfo.textContent = 'Сначала выбери событие для ставки.';
      return;
    }
    if (amount < 1) {
      dom.roundInfo.textContent = 'Минимальная ставка: $1.';
      return;
    }
    if (amount > state.balance) {
      dom.roundInfo.textContent = 'Недостаточно средств.';
      return;
    }
    round.queuedAmount = amount;
    round.pool += amount;
    round.players += 1;
    renderRoundMeta(dom, round);
    updateQueuedText(game, dom, round, true);
    dom.roundInfo.textContent = 'Ставка принята. Ждём запуск раунда.';
  };
}

function updateQueuedText(game, dom, round, confirmed = false) {
  const option = game.options.find(x => x.id === round.queuedOption);
  const amount = Number(dom.betInput.value || round.queuedAmount || 0);
  if (!option) return;
  dom.queuedBet.textContent = `${confirmed ? 'В раунде:' : 'Выбрано:'} ${option.label} · ${money(amount)} · выплата x${option.mult}`;
}

function startRoundLoop(game, dom, round) {
  const stageEl = document.getElementById(game.kind === 'wheel' ? 'liveWheel' : 'liveDouble');
  const doubleLabel = document.getElementById('doubleLabel');

  clearInterval(state.roundTimer);
  dom.roundInfo.textContent = 'Приём ставок открыт. Поставь сумму и дождись начала раунда.';
  dom.placeBetBtn.textContent = 'Поставить в текущий раунд';
  state.roundTimer = setInterval(() => {
    if (state.currentGame !== game.id) {
      clearInterval(state.roundTimer);
      return;
    }

    if (round.phase === 'betting') {
      round.countdown = Math.max(0, +(round.countdown - 0.1).toFixed(1));
      dom.countdownLabel.textContent = `${round.countdown.toFixed(1)}s`;
      dom.playersCount.textContent = String(round.players + Math.floor(Math.random() * 3));
      dom.poolLabel.textContent = money(round.pool + Math.floor(Math.random() * 180));
      if (round.countdown <= 3) dom.roundInfo.textContent = 'Ставки скоро закроются. Успей зайти в раунд.';
      if (round.countdown <= 0) {
        round.phase = 'animating';
        dom.countdownLabel.textContent = 'Start';
        dom.roundInfo.textContent = 'Ставки закрыты. Идёт анимация раунда...';
        dom.placeBetBtn.textContent = 'Ожидание следующего раунда';
        playRoundAnimation(game, round, stageEl, dom.mainResult, doubleLabel);
      }
    } else if (round.phase === 'result') {
      round.resultTimer = +(round.resultTimer - 0.1).toFixed(1);
      dom.countdownLabel.textContent = `${Math.max(0, round.resultTimer).toFixed(1)}s`;
      if (round.resultTimer <= 0) resetRound(game, dom, round, stageEl, doubleLabel);
    }
  }, 100);
}

function playRoundAnimation(game, round, stageEl, resultEl, doubleLabel) {
  const outcome = game.kind === 'wheel'
    ? (Math.random() < 0.09 ? 0 : Math.floor(Math.random() * 16) + 1)
    : weightedChoice([2,2,2,3,5,10,20]);

  round.outcome = outcome;
  round.rotationBase += 2160 + Math.floor(Math.random() * 540);
  stageEl.style.transform = `rotate(${round.rotationBase}deg)`;
  if (doubleLabel) doubleLabel.textContent = '...';
  resultEl.textContent = game.kind === 'wheel' ? '...' : 'x...';

  setTimeout(() => {
    revealResult(game, round, resultEl, doubleLabel);
  }, 6200);
}

function revealResult(game, round, resultEl, doubleLabel) {
  const option = game.options.find(opt => opt.id === round.queuedOption);
  const amount = round.queuedAmount;
  let won = false;
  let profit = 0;
  let resultText = '';

  if (game.kind === 'wheel') {
    const outcomeColor = round.outcome === 0 ? 'green' : [1,3,5,7,9,12,14,16].includes(round.outcome) ? 'red' : 'blue';
    resultText = String(round.outcome);
    resultEl.textContent = resultText;
    won = option && option.id === outcomeColor;
    if (won) profit = amount * (option.mult - 1);
  } else {
    resultText = `x${round.outcome}`;
    resultEl.textContent = resultText;
    if (doubleLabel) doubleLabel.textContent = resultText;
    won = option && Number(option.id) === round.outcome;
    if (won) profit = amount * (round.outcome - 1);
  }

  if (option) {
    if (won) {
      changeBalance(profit, game.title);
    } else {
      changeBalance(-amount, game.title);
    }
  }

  const payoutText = option
    ? (won ? `Победа: ${money(profit)} прибыли.` : `Ставка ${money(amount)} не зашла.`)
    : 'Ты не участвовал в этом раунде.';

  document.getElementById('roundInfo').textContent = `${game.kind === 'wheel' ? `Выпало ${resultText}.` : `Остановилось на ${resultText}.`} ${payoutText}`;
  round.history.unshift(round.outcome);
  round.history = round.history.slice(0, 8);
  renderHistory(game, document.getElementById('gameHistory'), round.history);
  round.phase = 'result';
  round.resultTimer = 4.0;
}

function resetRound(game, dom, round, stageEl, doubleLabel) {
  round.id += 1;
  round.countdown = 15;
  round.phase = 'betting';
  round.queuedOption = null;
  round.queuedAmount = Number(dom.betInput.value || 500);
  round.players = state.playerSeed + Math.floor(Math.random() * 22);
  round.pool = state.poolSeed + Math.floor(Math.random() * 9000);
  dom.countdownLabel.textContent = `${round.countdown.toFixed(1)}s`;
  dom.mainResult.textContent = game.kind === 'wheel' ? 'Ожидание' : 'x2';
  if (doubleLabel) doubleLabel.textContent = 'x2';
  dom.roundInfo.textContent = 'Новый раунд открыт. Можно снова ставить.';
  dom.placeBetBtn.textContent = 'Поставить в текущий раунд';
  dom.betOptions.querySelectorAll('.bet-choice').forEach(b => b.classList.remove('selected'));
  dom.queuedBet.textContent = 'Ставка не выбрана';
  renderRoundMeta(dom, round);
}

function weightedChoice(values) {
  return values[Math.floor(Math.random() * values.length)];
}

function heartbeat() {
  setInterval(() => {
    el.onlineCount.textContent = (1780 + Math.floor(Math.random() * 180)).toLocaleString('en-US');
    el.poolCount.textContent = money(21000 + Math.floor(Math.random() * 9000));
  }, 3000);
}

renderGames();
updateBalances();
renderTransactions();
bindGlobalEvents();
heartbeat();
switchTab('home');
