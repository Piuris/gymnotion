/* GymNotion — telas */

let TAB = 'hoje';
let REST = null;      // { endsAt, label }
let TICK = null;      // intervalo global de 1s
let DIA_SEL = Date.now();             // dia mostrado na aba Hoje
let DIA_VISTO = dayKey(Date.now());   // o "hoje" da última vez que a raiz foi desenhada

/* =========================================================
   RAIZ / ABAS

   Quatro abas e nada além delas: o que treinar, com o que treinar, como está
   indo e os ajustes. A mesma lista desenha a cápsula de baixo no celular e a
   coluna à esquerda no computador.
   ========================================================= */

const ABAS = [
  { id: 'hoje', nome: 'Hoje', icone: 'haltere', desenhar: renderHoje },
  { id: 'treinos', nome: 'Treinos', icone: 'lista', desenhar: renderTreinos },
  { id: 'evolucao', nome: 'Evolução', icone: 'grafico', desenhar: renderEvolucao },
  { id: 'ajustes', nome: 'Ajustes', icone: 'ajustes', desenhar: renderAjustes },
];

function tabbar() {
  const bar = h('<nav class="tabbar"></nav>');
  ABAS.forEach((a) => {
    const b = h(`<button class="tab${TAB === a.id ? ' on' : ''}" data-aba="${a.id}">${iconO(a.icone)}<span>${esc(a.nome)}</span></button>`);
    b.addEventListener('click', () => { haptic(); irParaAba(a.id); });
    bar.appendChild(b);
  });
  return bar;
}

/* Trocar de aba é trocar a raiz, não empilhar mais uma tela por cima. A tela
   nova começa do topo: a rolagem que o refresh preserva era da aba anterior. */
function irParaAba(id) {
  if (!ABAS.some((a) => a.id === id)) return false;
  const raiz = stack[0] && stack[0].el.querySelector('.scroll');
  if (raiz && TAB !== id) raiz.scrollTop = 0;
  TAB = id;
  popToRoot();
  return true;
}

/* =========================================================
   BARRA LATERAL (telas largas)

   A barra vive fora da pilha de telas, então sobrevive a empilhar e
   desempilhar.
   ========================================================= */

function montarLateral() {
  let lat = APP.querySelector('.lateral');
  if (!lat) {
    lat = h('<nav class="lateral"></nav>');
    APP.appendChild(lat);
  }
  lat.innerHTML = '';

  const topo = h(`<div class="lat-topo">
    <b>GymNotion</b>
    <button class="lat-dobrar" data-act="dobrar"
      title="${lateralAberta() ? 'Recolher a coluna' : 'Expandir a coluna'}">${iconO('painel')}</button>
  </div>`);
  acts(topo, { dobrar: () => { haptic(); alternarLateral(); } });
  lat.appendChild(topo);

  const lista = h('<div class="lat-lista"></div>');
  ABAS.forEach((a) => {
    const b = h(`<button class="lat-item${a.id === TAB ? ' on' : ''}" data-aba="${a.id}" title="${esc(a.nome)}">${iconO(a.icone)}<span>${esc(a.nome)}</span></button>`);
    b.addEventListener('click', () => { haptic(); irParaAba(a.id); });
    lista.appendChild(b);
  });
  lat.appendChild(lista);

  /* No pé, a conta à esquerda e à direita o tema do fundo. */
  const email = (cloudConfigurado() && cloudLogado()) ? CLOUD.email : '';
  const pe = h(`<div class="lat-pe">
    <button class="lat-conta" data-act="conta">
      <span class="lat-avatar">${esc((email || 'G').charAt(0).toUpperCase())}</span>
      <span class="lat-quem">
        <b>${email ? 'Sua conta' : 'Sem conta'}</b>
        <i>${esc(email || 'só neste aparelho')}</i>
      </span>
    </button>
    <button class="lat-icone" data-act="tema" title="Tema do fundo">${iconO('sol')}</button>
  </div>`);
  acts(pe, {
    conta: () => { haptic(); irParaAba('ajustes'); },
    tema: () => { haptic(); telaTemas(currentScreen()); },
  });
  lat.appendChild(pe);
  return lat;
}

/* Redesenhar a lateral é barato e mantém o item aceso coerente com a tela. */
function atualizarLateral() {
  if (APP.querySelector('.lateral')) montarLateral();
}

/* ---------- recolher a coluna ----------

   O estado mora num atributo do documento e não numa classe da coluna, porque
   quem precisa saber a largura é o CSS inteiro: `--lateral` empurra as telas,
   o fundo dos painéis e o recuo da barra de topo. Uma classe na própria coluna
   não alcançaria nada disso. */
const lateralAberta = () => S.settings.lateralAberta !== false;

function aplicarLateral() {
  document.documentElement.dataset.lateral = lateralAberta() ? 'aberta' : 'fechada';
}

function alternarLateral() {
  S.settings.lateralAberta = !lateralAberta();
  saveNow();
  aplicarLateral();
  atualizarLateral();
}

function buildRoot(el, screen) {
  /* O app instalado passa dias aberto em segundo plano. Virou o dia, a aba Hoje
     volta para hoje em vez de insistir em ontem. */
  const agoraK = dayKey(Date.now());
  if (agoraK !== DIA_VISTO) { DIA_VISTO = agoraK; DIA_SEL = Date.now(); }

  const aba = ABAS.find((a) => a.id === TAB) || ABAS[0];
  setAccent(contextAccent());
  setAccent(contextAccent(), el);
  el.className = 'screen com-abas';
  screen.name = aba.id;
  aba.desenhar(el, screen);

  /* treino rolando não pode sumir de vista ao trocar de aba */
  if (S.active && aba.id !== 'hoje') el.insertBefore(faixaAtivo(), el.firstChild);
  el.appendChild(tabbar());
  atualizarLateral();
}

function faixaAtivo() {
  const a = S.active;
  const f = h(`<button class="faixa-ativo">
    <i></i><b>${esc(a.name)}</b>
    <span class="relogio">${fmtClock(activeElapsedMs() / 1000)}</span>
    <em>Voltar ao treino</em>
  </button>`);
  setAccent(a.color, f);
  f.addEventListener('click', () => { haptic(); openWorkout(a.workoutId, 'session'); });
  return f;
}

/* Começa (ou retoma) um treino e abre a tela dele. É a mesma porta para o
   cartão de hoje e para as pastas. */
function iniciarTreino(workoutId) {
  const w = getWorkout(workoutId);
  if (!w) { toast('Treino não existe mais'); return; }
  const abrir = () => { ajustarTravaTela(); haptic(); openWorkout(w.id, 'session'); };
  if (S.active && S.active.workoutId === w.id) { abrir(); return; }
  if (!w.exercises.length) { openWorkout(w.id, 'view'); toast('Adicione exercícios primeiro'); return; }
  if (S.active) {
    confirmSheet('Trocar de treino?', 'Existe um treino em andamento. Iniciar outro descarta o atual.',
      'Trocar', () => { REST = null; atualizarBarraDescanso(); startSession(w.id); abrir(); });
    return;
  }
  startSession(w.id);
  abrir();
}

function criarTreino() {
  const w = newWorkout();
  haptic();
  openWorkoutEditor(w.id, true);
}

/* Séries feitas e total de uma lista de exercícios. */
function progressoSeries(exs) {
  let feitas = 0, total = 0;
  exs.forEach((e) => e.sets.forEach((s) => { total += 1; if (s.done) feitas += 1; }));
  return { feitas, total };
}

/* "3 × 10 · 70 kg": o exercício resumido pela primeira série válida. */
function resumoSeries(e) {
  const val = e.sets.filter(ehValida);
  const base = val[0] || e.sets[0] || {};
  const n = val.length || e.sets.length;
  const partes = [base.reps ? n + ' × ' + base.reps : n + (n === 1 ? ' série' : ' séries')];
  if (base.peso) partes.push(fmtWeight(base.peso) + ' kg');
  return partes.join(' · ');
}

function editarMetaSemanal(screen) {
  promptSheet('Treinos por semana', String(metaSemanal()), '3', (v) => {
    S.settings.metaSemanal = Math.min(7, Math.max(1, Math.round(Number(v) || 2)));
    saveNow(); screen.refresh();
  });
}

/* =========================================================
   ABA HOJE — o que treinar agora
   ========================================================= */

function renderHoje(el, screen) {
  const hojeTs = Date.now();
  const selecionado = DIA_SEL;
  const ehHoje = dayKey(selecionado) === dayKey(hojeTs);
  const doDia = sessionsOn(selecionado);
  const plano = treinoDoDia(selecionado);

  const scroll = h('<div class="scroll"></div>');
  scroll.appendChild(h(secao(fmtDataLonga(selecionado), ehHoje ? 'Hoje' : fmtDate(selecionado))));
  scroll.appendChild(blocoSemana(selecionado, screen));

  if (!ehHoje) {
    const volta = h('<button class="voltar-hoje">Voltar para hoje</button>');
    volta.addEventListener('click', () => { DIA_SEL = Date.now(); screen.refresh(); });
    scroll.appendChild(volta);
  }

  if (!S.workouts.length && !doDia.length && !S.active) {
    scroll.appendChild(semTreinos(screen));
    el.appendChild(scroll);
    return;
  }

  /* Um cartão só, que muda de papel: treino rolando, treino registrado ou plano
     à espera. A cor sai sempre do treino em questão. */
  if (S.active && ehHoje) scroll.appendChild(heroiAtivo());
  else if (doDia.length) scroll.appendChild(heroiFeito(doDia, ehHoje));
  else if (S.workouts.length) scroll.appendChild(heroiPlano(selecionado, plano, ehHoje, screen));

  if (doDia.length) {
    scroll.appendChild(h('<div class="section-title">O que você fez</div>'));
    scroll.appendChild(ringsBlock(selecionado));
    doDia.forEach((sess) => scroll.appendChild(sessionCard(sess, screen)));
  } else if (!S.active && plano.treino && !plano.folga) {
    scroll.appendChild(h('<div class="section-title">Exercícios</div>'));
    scroll.appendChild(linhaDoTempo(plano.treino, screen));
  }
  el.appendChild(scroll);
}

/* A semana num cartão: os sete dias e, embaixo, quanto falta para a meta. */
function blocoSemana(selecionado, screen) {
  const hojeTs = Date.now();
  const box = h('<div class="bloco semana"></div>');
  const week = h('<div class="week"></div>');
  const domingo = new Date(inicioDaSemana(selecionado));
  for (let i = 0; i < 7; i++) {
    const d = new Date(domingo); d.setDate(domingo.getDate() + i);
    const ts = d.getTime();
    const hoje = dayKey(ts) === dayKey(hojeTs);
    const sel = dayKey(ts) === dayKey(selecionado);
    const futuro = ts > hojeTs && !hoje;
    const feitos = sessionsOn(ts);
    const classes = ['day', sel ? 'sel' : '', hoje && !sel ? 'hoje' : '',
      feitos.length ? 'has' : '',
      !futuro && !hoje && ehDescanso(ts) ? 'descanso' : '',   // dia que ainda não acabou não é descanso
      futuro ? 'futuro' : ''].filter(Boolean).join(' ');

    /* O ponto sai na cor do treino DAQUELE dia: cheio quando foi feito, apagado
       quando está só marcado no plano. */
    let pinta = '';
    if (feitos.length) pinta = ` style="background:${feitos[0].color}"`;
    else if (futuro || hoje) {
      const m = treinoDoDia(ts);
      if (m.treino && m.origem !== 'rodizio') pinta = ` style="background:${m.treino.color};opacity:.5"`;
    }
    const dia = h(`<button class="${classes}">
      <div class="dow">${DIAS_CURTO[i]}</div>
      <div class="num">${d.getDate()}</div>
      <div class="dot"${pinta}></div>
    </button>`);
    if (!futuro) dia.addEventListener('click', () => { DIA_SEL = ts; haptic(); screen.refresh(); });
    week.appendChild(dia);
  }

  /* arrastar a faixa troca de semana; o futuro fica fora do alcance */
  let x0 = null;
  week.addEventListener('touchstart', (ev) => { x0 = ev.touches[0].clientX; }, { passive: true });
  week.addEventListener('touchend', (ev) => {
    if (x0 == null) return;
    const dx = ev.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) < 45) return;
    const alvo = new Date(selecionado);
    alvo.setDate(alvo.getDate() + (dx > 0 ? -7 : 7));
    DIA_SEL = Math.min(alvo.getTime(), hojeTs);
    haptic(); screen.refresh();
  }, { passive: true });
  box.appendChild(week);

  const ini = inicioDaSemana(selecionado);
  const feitos = treinosNaSemana(ini);
  const meta = metaSemanal();
  const faltam = Math.max(0, meta - feitos);
  const atual = ini === inicioDaSemana(hojeTs);
  const texto = !faltam ? 'Meta batida'
    : (atual ? (faltam === 1 ? 'Falta 1 treino' : 'Faltam ' + faltam + ' treinos') : 'Meta não batida');
  const pe = h(`<button class="semana-pe" title="Mudar a meta">
    <span class="semana-txt"><b class="meta-linha">${feitos} de ${meta}</b><i>${esc(texto)}</i></span>
    <span class="progress mini"><i style="width:${Math.min(100, (feitos / meta) * 100)}%"></i></span>
  </button>`);
  pe.addEventListener('click', () => { haptic(); editarMetaSemanal(screen); });
  box.appendChild(pe);
  return box;
}

function semTreinos(screen) {
  const box = h(`<div><div class="empty">${icon('dumbbell')}<b>Nenhum treino montado</b>Monte seu primeiro treino para começar a anotar cargas.</div></div>`);
  const criar = h('<button class="pill-btn largo" data-act="criar">Montar meu primeiro treino</button>');
  criar.addEventListener('click', criarTreino);
  box.appendChild(criar);
  if (cloudConfigurado() && !cloudLogado()) {
    const volta = h('<button class="pill-btn soft largo">Já tenho conta — restaurar treinos</button>');
    volta.addEventListener('click', () => telaLogin(screen));
    box.appendChild(volta);
  }
  return box;
}

function heroiAtivo() {
  const a = S.active;
  const p = progressoSeries(a.exercises);
  const card = h(heroi({
    sobrancelha: a.running ? 'Em andamento' : 'Pausado',
    titulo: a.name,
    numero: `<span class="relogio">${fmtClock(activeElapsedMs() / 1000)}</span> · ${p.feitas} de ${p.total} séries`,
    acao: 'Continuar treino',
  }));
  setAccent(a.color, card);
  card.addEventListener('click', () => iniciarTreino(a.workoutId));
  return card;
}

function heroiFeito(doDia, ehHoje) {
  const sess = doDia[0];
  const card = h(heroi({
    sobrancelha: ehHoje ? 'Treino feito' : 'Treino do dia',
    titulo: sess.name,
    numero: sess.sets + ' séries · ' + fmtNum(sess.volume) + ' kg',
    nota: doDia.length > 1 ? doDia.length + ' treinos neste dia' : 'Toque para ver o registro',
  }));
  setAccent(sess.color, card);
  card.addEventListener('click', () => openSessionDetail(sess.id));
  return card;
}

function heroiPlano(ts, plano, ehHoje, screen) {
  const w = plano.treino;
  const rotulo = {
    dia: ehHoje ? 'Treino de hoje' : 'Marcado para o dia',
    semana: 'Plano de ' + DIAS_SEMANA[new Date(ts).getDay()].toLowerCase(),
    rodizio: 'Sugestão',
  }[plano.origem];

  const card = h(plano.folga
    ? heroi({
      sobrancelha: rotulo, titulo: 'Descanso', numero: 'Folga marcada no seu plano',
      acao: ehHoje ? 'Treinar mesmo assim' : '', acaoIcone: '',
    })
    : heroi({
      sobrancelha: rotulo, titulo: w.name,
      numero: w.exercises.length + ' exercícios · ' + progressoSeries(w.exercises).total + ' séries',
      nota: ehHoje ? (plano.origem === 'rodizio' ? 'O que está há mais tempo parado' : '') : 'Nada foi registrado neste dia',
      acao: ehHoje ? 'Iniciar treino' : '',
    }));
  setAccent(plano.folga ? contextAccent() : w.color, card);

  /* Trocar só este dia sem mexer no plano: mora no próprio cartão. */
  const trocar = h(`<button class="hero-menu" aria-label="Trocar treino do dia">${iconO('repetir')}</button>`);
  trocar.addEventListener('click', (e) => {
    e.stopPropagation();
    trocarTreinoDoDia(ts, screen, trocar);
  });
  card.appendChild(trocar);

  const acao = card.querySelector('.hero-acao');
  if (plano.folga) {
    card.addEventListener('click', () => trocarTreinoDoDia(ts, screen, trocar));
  } else {
    if (acao) acao.addEventListener('click', (e) => { e.stopPropagation(); iniciarTreino(w.id); });
    card.addEventListener('click', () => openWorkout(w.id, 'view'));
  }
  return card;
}

/* =========================================================
   ABA TREINOS — os treinos montados e o plano da semana
   ========================================================= */

function renderTreinos(el, screen) {
  const scroll = h('<div class="scroll"></div>');
  const topo = h(`<div class="sec-linha">${secao('Sua rotina', 'Treinos')}
    <button class="icon-btn" data-act="novo" aria-label="Novo treino">${icon('plus')}</button></div>`);
  acts(topo, { novo: criarTreino });
  scroll.appendChild(topo);

  if (!S.workouts.length) {
    scroll.appendChild(semTreinos(screen));
    el.appendChild(scroll);
    return;
  }

  const hojeDow = new Date().getDay();
  const semana = h(`<button class="bloco plano-resumo">
    <div class="bloco-rot">Plano da semana<em>Editar</em></div>
    <div class="plano-dias">${DIAS_CURTO.map((nome, dow) => {
    const v = planoDaSemana(dow);
    const w = v && v !== FOLGA ? getWorkout(v) : null;
    return `<div class="${dow === hojeDow ? 'hoje' : ''}"><i>${nome}</i>
        <u${w ? ` style="background:${w.color}"` : ` class="${v === FOLGA ? 'folga' : 'livre'}"`}></u>
        <span>${esc(w ? w.name : (v === FOLGA ? 'folga' : '—'))}</span></div>`;
  }).join('')}</div>
  </button>`);
  semana.addEventListener('click', () => { haptic(); telaPlanoSemana(); });
  scroll.appendChild(semana);

  const grid = h('<div class="folders"></div>');
  S.workouts.forEach((w) => grid.appendChild(folderCard(w, screen)));
  scroll.appendChild(grid);
  el.appendChild(scroll);
}

/* Menu de escolha de treino, usado tanto pela semana quanto pela troca do dia.
   `atual` é o que está marcado; `extras` são as opções que não são treino. */
function menuDeTreinos(ancora, atual, extras, aoEscolher) {
  const itens = S.workouts.map((w) => ({
    label: w.name, cor: w.color, on: atual === w.id,
    onClick: () => aoEscolher(w.id),
  }));
  extras.forEach((x) => itens.push({
    label: x.label, icone: x.icone, on: atual === x.valor,
    onClick: () => aoEscolher(x.valor),
  }));
  menuSuspenso(itens, { ancora });
}

/* Troca o treino de UM dia, sem tocar na rotina. Voltar ao plano é apagar a
   troca, não escolher de novo o que o molde já dizia. */
function trocarTreinoDoDia(ts, screen, ancora) {
  const extras = [{ label: 'Descanso', valor: FOLGA, icone: 'lua' }];
  if (planoAvulso(ts)) extras.push({ label: 'Seguir o plano da semana', valor: '', icone: 'repetir' });
  menuDeTreinos(ancora, planoAvulso(ts), extras, (valor) => {
    definirPlanoDoDia(ts, valor);
    haptic();
    screen.refresh();
  });
}

/* =========================================================
   PLANO DA SEMANA
   ========================================================= */

function telaPlanoSemana() {
  pushScreen((el, screen) => {
    setAccent(contextAccent(), el);
    el.appendChild(navBar('Plano da semana'));

    const scroll = h('<div class="scroll"></div>');
    scroll.appendChild(h(secao('Treinos', 'Sua rotina')));
    scroll.appendChild(h(`<div class="hint" style="padding-bottom:14px">Marque o treino de cada dia da semana. Vale toda semana; para mudar só um dia, use o botão de troca no cartão da aba Hoje.</div>`));

    if (!S.workouts.length) {
      scroll.appendChild(h(`<div class="empty">${icon('dumbbell')}<b>Nenhum treino montado</b>Monte seus treinos primeiro; depois eles aparecem aqui para você distribuir na semana.</div>`));
      el.appendChild(scroll);
      return;
    }

    const hojeDow = new Date().getDay();
    DIAS_SEMANA.forEach((nome, dow) => {
      const marcado = planoDaSemana(dow);
      const w = marcado && marcado !== FOLGA ? getWorkout(marcado) : null;
      const valor = w ? w.name : (marcado === FOLGA ? 'Descanso' : 'Livre');
      const linha = h(`<button class="plano-dia${dow === hojeDow ? ' hoje' : ''}">
        <i class="plano-cor"></i>
        <div class="plano-txt">
          <b>${esc(nome)}</b>
          <span>${esc(valor)}</span>
        </div>
        ${icon('caret')}
      </button>`);
      if (w) setAccent(w.color, linha);
      linha.querySelector('.plano-cor').style.background = w ? w.color : 'var(--fill-2)';
      linha.addEventListener('click', () => {
        menuDeTreinos(linha, marcado, [
          { label: 'Descanso', valor: FOLGA, icone: 'lua' },
          { label: 'Deixar livre', valor: '', icone: 'fechar' },
        ], (v) => { definirPlanoSemanal(dow, v); haptic(); screen.refresh(); });
      });
      scroll.appendChild(linha);
    });

    const marcados = (S.settings.planoSemanal || []).filter((v) => v && v !== FOLGA).length;
    scroll.appendChild(h(`<div class="hint" style="padding-top:16px">${marcados
      ? marcados + (marcados === 1 ? ' dia de treino marcado' : ' dias de treino marcados')
        + ' — a meta da semana é ' + metaSemanal() + '.'
      : 'Nenhum dia marcado ainda: o app segue sugerindo o treino que está há mais tempo parado.'}</div>`));

    const limpar = h('<button class="acao" style="margin:6px 16px">Apagar o plano</button>');
    limpar.addEventListener('click', () => confirmSheet('Apagar o plano da semana?',
      'Os treinos continuam montados; só as marcações de cada dia somem.', 'Apagar', () => {
        S.settings.planoSemanal = [];
        S.planoDias = {};
        saveNow(); screen.refresh();
      }));
    if (temPlano()) scroll.appendChild(limpar);

    el.appendChild(scroll);
  }, { name: 'plano' });
}

/* Os exercícios do treino na ordem, cada um com o seu bonequinho. */
function linhaDoTempo(w, screen) {
  const box = h('<div class="linha-tempo"></div>');
  setAccent(w.color, box);
  if (!w.exercises.length) {
    box.appendChild(h('<div class="hint">Este treino ainda não tem exercícios.</div>'));
    return box;
  }
  w.exercises.forEach((e) => {
    const val = e.sets.filter(ehValida);
    const base = val[0] || e.sets[0] || {};
    const detalhe = [
      e.sets.length + (e.sets.length === 1 ? ' série' : ' séries'),
      base.reps ? base.reps + ' reps' : '',
    ].filter(Boolean).join(' × ');
    const carga = base.peso ? ' · ' + fmtWeight(base.peso) + ' kg' : '';
    const item = h(`<button class="lt-item">
      <div class="lt-bolha">${exThumb(e.exId, e.grupo)}</div>
      <div class="lt-txt"><b>${esc(e.nome)}</b><span>${esc(detalhe + carga)}</span></div>
      <div class="lt-acao">${iconO('lapis')}</div>
    </button>`);
    item.addEventListener('click', () => openExercise(w.id, e.uid, false));
    box.appendChild(item);
  });
  return box;
}

/* Lista corrida de tudo que foi registrado, fora da navegação por dia. */
function openHistorico() {
  pushScreen((el, screen) => {
    setAccent(contextAccent(), el);
    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('back')}</button>
      <div class="title">Registros</div>
      <div style="width:44px"></div>
    </div>`);
    acts(nav, { back: () => popScreen() });
    el.appendChild(nav);

    const scroll = h('<div class="scroll"></div>');
    S.sessions.forEach((sess) => scroll.appendChild(sessionCard(sess, screen)));
    el.appendChild(scroll);
  }, { name: 'historico' });
}

function ringsBlock(quando) {
  const ts = quando == null ? Date.now() : quando;
  const hoje = sessionsOn(ts);
  const agg = hoje.reduce((a, s) => ({
    calorias: a.calorias + s.calorias, volume: a.volume + s.volume,
    sets: a.sets + s.sets, reps: a.reps + s.reps,
  }), { calorias: 0, volume: 0, sets: 0, reps: 0 });

  /* melhor marca histórica por dia, para escalar os anéis */
  const porDia = {};
  S.sessions.forEach((s) => {
    const k = dayKey(s.date);
    porDia[k] = porDia[k] || { calorias: 0, volume: 0, sets: 0, reps: 0 };
    ['calorias', 'volume', 'sets', 'reps'].forEach((f) => { porDia[k][f] += s[f]; });
  });
  const dias = Object.keys(porDia);
  const best = (f) => Math.max(1, ...dias.map((k) => porDia[k][f]));

  const anteriores = dias.filter((k) => k !== dayKey(ts));
  const media = (f) => anteriores.length
    ? anteriores.reduce((a, k) => a + porDia[k][f], 0) / anteriores.length : 0;

  const sub = (f) => {
    if (!hoje.length) return '';
    const m = media(f);
    if (!m) return 'Primeiro treino';
    const dif = Math.round(((agg[f] - m) / m) * 100);
    return (dif >= 0 ? '+' : '') + dif + '% vs média';
  };

  const box = h('<div class="rings"></div>');
  setAccent(accentPainel(ts), box);   // a cor sai do treino daquele dia
  box.innerHTML =
    ring('Calorias', fmtNum(agg.calorias), agg.calorias / best('calorias'), sub('calorias')) +
    ring('Volume', fmtNum(agg.volume), agg.volume / best('volume'), sub('volume')) +
    ring('Séries', String(agg.sets), agg.sets / best('sets'), sub('sets')) +
    ring('Repetições', String(agg.reps), agg.reps / best('reps'), sub('reps'));
  return box;
}

function sessionCard(s, screen) {
  const card = h(`<div class="sess"></div>`);
  setAccent(s.color, card);
  const dur = Math.round(s.durationSec / 60);
  card.innerHTML = `<div class="sess-head">
      <div class="sess-ico">${svgFill(ICONS[s.icon] || ICONS.halter)}</div>
      <div class="sess-txt"><b>${esc(s.name)}</b><span>${fmtDate(s.date)} • ${dur} min • ${Math.round(s.volume).toLocaleString('pt-BR')} kg</span></div>
      <button class="round-btn dots" data-act="menu">${icon('dots')}</button>
      <button class="round-btn" data-act="open">${icon('chev')}</button>
    </div>
    ${s.nota ? `<div class="sess-nota">${esc(s.nota)}</div>` : ''}
    <div class="sess-list">
      ${s.exercises.slice(0, 5).map((e) => `<div>${esc(e.nome)}</div>`).join('')}
      ${s.exercises.length > 5 ? `<div class="more">+${s.exercises.length - 5} exercícios</div>` : ''}
    </div>`;
  acts(card, {
    open: () => openSessionDetail(s.id),
    menu: () => actionSheet(s.name, [
      { label: 'Ver detalhes', icon: 'chart', onClick: () => openSessionDetail(s.id) },
      { label: 'Repetir este treino', icon: 'repeat', onClick: () => iniciarTreino(s.workoutId) },
      { label: 'Apagar registro', icon: 'trash', danger: true, onClick: () => confirmSheet('Apagar registro?', 'O treino salvo será removido do histórico.', 'Apagar', () => { S.sessions = S.sessions.filter((x) => x.id !== s.id); saveNow(); screen.refresh(); }) },
    ]),
  });
  card.addEventListener('click', (e) => { if (!e.target.closest('[data-act]')) openSessionDetail(s.id); });
  return card;
}

/* =========================================================
   ABA EVOLUÇÃO
   ========================================================= */

function cartaoStat(rot, valor, sub) {
  return `<div class="stat"><div class="stat-rot">${esc(rot)}</div><b>${esc(valor)}</b><span>${esc(sub)}</span></div>`;
}

function renderEvolucao(el, screen) {
  const scroll = h('<div class="scroll"></div>');
  scroll.appendChild(h(secao('Seu progresso', 'Evolução')));

  if (!S.sessions.length) {
    scroll.appendChild(h(`<div class="empty">${icon('chart')}<b>Nada para mostrar ainda</b>Conclua o primeiro treino e os gráficos começam a aparecer aqui.</div>`));
    el.appendChild(scroll);
    return;
  }

  const volTotal = S.sessions.reduce((a, s) => a + s.volume, 0);
  const tempo = S.sessions.reduce((a, s) => a + s.durationSec, 0);
  scroll.appendChild(h(`<div class="stats">
    ${cartaoStat('Treinos', String(S.sessions.length), 'no total')}
    ${cartaoStat('Volume', fmtNum(volTotal), 'kg levantados')}
    ${cartaoStat('Tempo', Math.round(tempo / 3600) + ' h', 'treinando')}
  </div>`));

  /* ---------- constância ---------- */
  let cal;
  const trocarMes = () => { const novo = blocoCalendario(trocarMes); cal.replaceWith(novo); cal = novo; };
  cal = blocoCalendario(trocarMes);
  scroll.appendChild(cal);

  const semanas = treinosPorSemana(8);
  const meta = metaSemanal();
  const teto = Math.max(meta, ...semanas.map((x) => x.dias));
  scroll.appendChild(h('<div class="section-title">Treinos por semana</div>'));
  scroll.appendChild(h(`<div class="bloco semanas">
    <div class="semanas-graf">
      <u style="bottom:${(meta / teto) * 100}%"><i>meta ${meta}</i></u>
      ${semanas.map((x) => `<div class="${x.dias >= meta ? 'bateu' : ''}"><b>${x.dias || ''}</b><i style="height:${(x.dias / teto) * 100}%"></i></div>`).join('')}
    </div>
    <div class="semanas-rot">${semanas.map((x, i) => {
    const d = new Date(x.ini);
    return `<span>${i === semanas.length - 1 ? 'atual' : d.getDate() + '/' + (d.getMonth() + 1)}</span>`;
  }).join('')}</div>
  </div>`));

  /* ---------- séries por grupo muscular na semana ---------- */
  const porGrupo = seriesPorGrupo(inicioDaSemana());
  scroll.appendChild(h('<div class="section-title">Músculos nesta semana</div>'));
  if (!porGrupo.length) {
    scroll.appendChild(h('<div class="hint" style="padding-bottom:12px">Nenhum treino registrado nesta semana ainda.</div>'));
  } else {
    scroll.appendChild(blocoCorpo(porGrupo));
    scroll.appendChild(h(`<div class="hint">Séries válidas por músculo. A cor fica cheia a partir de ${SERIES_MIN}; de ${SERIES_MIN} a ${SERIES_MAX} por semana é a referência mais citada para hipertrofia.</div>`));
  }

  /* ---------- volume por treino ----------
     O gráfico junta treinos diferentes: a linha fica neutra e cada ponto leva a
     cor do treino que o gerou. */
  const ult = S.sessions.slice(0, 12).reverse();
  scroll.appendChild(h('<div class="section-title">Volume dos últimos treinos</div>'));
  scroll.appendChild(h(`<div class="chart-card">${sparkline(ult.map((s) => s.volume), {
    w: 320, h: 170, pad: 18, dots: true, raioDot: 4.5, stroke: 1.8,
    corLinha: 'var(--txt-3)', cores: ult.map((s) => s.color),
  })}</div>`));

  /* ---------- registros ---------- */
  scroll.appendChild(h('<div class="section-title">Últimos registros</div>'));
  S.sessions.slice(0, 3).forEach((s) => scroll.appendChild(sessionCard(s, screen)));
  if (S.sessions.length > 3) {
    const todos = h(`<div class="acoes"><button class="acao" data-act="hist">${iconO('lista')}Todos os registros · ${S.sessions.length}</button></div>`);
    acts(todos, { hist: () => openHistorico() });
    scroll.appendChild(todos);
  }

  /* ---------- melhor carga por exercício ---------- */
  const feitos = exerciciosFeitos();
  const LIMITE = 8;
  scroll.appendChild(h('<div class="section-title">Recordes de carga</div>'));
  const lista = h('<div class="recordes"></div>');
  const desenhar = (n) => {
    lista.innerHTML = '';
    feitos.slice(0, n).forEach((x) => {
      const row = h(`<button class="ex-item">
        ${exThumb(x.exId, x.grupo, 'round')}
        <div class="name">${esc(x.nome)}<small>${esc(fmtDate(x.date))}</small></div>
        <div class="recorde">${x.peso ? fmtWeight(x.peso) + ' kg × ' + x.reps : x.reps + ' reps'}</div>
        ${icon('chev').replace('<svg', '<svg class="chev"')}
      </button>`);
      setAccent(x.color, row);
      row.addEventListener('click', () => { haptic(); telaEvolucaoExercicio(x.exId); });
      lista.appendChild(row);
    });
    if (feitos.length > n) {
      const mais = h(`<div class="acoes" style="padding-top:12px"><button class="acao">Ver todos · ${feitos.length}</button></div>`);
      mais.querySelector('button').addEventListener('click', () => desenhar(feitos.length));
      lista.appendChild(mais);
    }
  };
  desenhar(LIMITE);
  scroll.appendChild(lista);
  el.appendChild(scroll);
}

/* A história de um exercício só: a curva da carga estimada e cada vez que ele
   foi feito, série a série. */
function telaEvolucaoExercicio(exId) {
  pushScreen((el) => {
    const dados = exerciciosFeitos().find((x) => x.exId === exId);
    if (!dados) { el.appendChild(navBar('Exercício')); return; }
    setAccent(dados.color, el);
    el.appendChild(navBar(dados.nome));
    const scroll = h('<div class="scroll"></div>');
    scroll.appendChild(graficoCarga(exId));

    scroll.appendChild(h('<div class="section-title">Todas as vezes</div>'));
    S.sessions.forEach((s) => s.exercises.filter((e) => e.exId === exId).forEach((e) => {
      const validas = e.sets.filter(ehValida);
      if (!validas.length) return;
      const linha = h(`<button class="ex-item">
        <div class="name">${esc(validas.map((x) => fmtWeight(x.peso) + '×' + x.reps).join('  ·  '))}
          <small>${esc(fmtDate(s.date) + ' · ' + s.name)}</small></div>
        ${icon('chev').replace('<svg', '<svg class="chev"')}
      </button>`);
      linha.addEventListener('click', () => openSessionDetail(s.id));
      scroll.appendChild(linha);
    }));
    el.appendChild(scroll);
  }, { name: 'evolucao-exercicio' });
}

/* Curva da carga estimada (1RM de Epley) de um exercício. */
function graficoCarga(exId) {
  const hist = exerciseHistory(exId);
  if (hist.length < 2) {
    const last = hist[0];
    return h(`<div class="chart-card baixo"><div class="chart-empty">${icon('chart')}
      ${last ? `Último: ${fmtWeight(last.topPeso)} kg × ${last.topReps}` : 'Registre 2 treinos para ver a evolução'}</div></div>`);
  }
  const tend = tendenciaCarga(exId, 30);
  const seta = tend ? (tend.delta > 0 ? '+' : '') + fmtWeight(Math.round(tend.delta * 10) / 10) + ' kg em 30 dias' : '';
  return h(`<div class="chart-card">
    ${sparkline(hist.map((x) => x.rm), { w: 320, h: 170, pad: 20, dots: true })}
    <div class="chart-badge">Carga estimada • ${hist[hist.length - 1].rm} kg</div>
    ${tend ? `<div class="chart-tend ${tend.delta >= 0 ? 'sobe' : 'desce'}">${esc(seta)}</div>` : ''}
  </div>`);
}

/* =========================================================
   ABA AJUSTES
   ========================================================= */

function renderAjustes(el, screen) {
  const scroll = h('<div class="scroll"></div>');
  scroll.appendChild(h(secao('GymNotion', 'Ajustes')));

  const row = (label, value, act, nota) => {
    const r = h(`<button class="ex-item" style="width:100%;align-items:flex-start;text-align:left">
      <div class="name" style="white-space:normal">${esc(label)}
        ${nota ? `<i style="display:block;font-style:normal;font-size:13px;color:var(--txt-3);margin-top:2px">${esc(nota)}</i>` : ''}
      </div>
      <div style="color:var(--txt-2);padding-top:1px">${esc(value)}</div>${icon('chev').replace('<svg', '<svg class="chev" style="margin-top:3px"')}</button>`);
    r.addEventListener('click', act);
    return r;
  };

  scroll.appendChild(h('<div class="section-title">Treino</div>'));
  scroll.appendChild(row('Meta semanal', metaSemanal() + (metaSemanal() === 1 ? ' treino' : ' treinos'),
    () => editarMetaSemanal(screen), 'Quantos dias você quer treinar por semana'));
  scroll.appendChild(row('Descanso padrão', S.settings.restDefault + ' min', () =>
    promptSheet('Descanso padrão (min)', String(S.settings.restDefault), '1', (v) => {
      S.settings.restDefault = Number(String(v).replace(',', '.')) || 1; saveNow(); screen.refresh();
    }), 'Preenche o descanso de cada série nova'));
  scroll.appendChild(row('Perguntar o esforço', S.settings.esforco ? 'ligado' : 'desligado', () => {
    S.settings.esforco = !S.settings.esforco; haptic(); saveNow(); screen.refresh();
  }, 'Quantas repetições ainda sobravam em cada série'));
  scroll.appendChild(row('Peso corporal', S.settings.bodyweight + ' kg', () =>
    promptSheet('Peso corporal (kg)', String(S.settings.bodyweight),
      '75', (v) => {
        S.settings.bodyweight = Number(String(v).replace(',', '.')) || 75; saveNow(); screen.refresh();
      }), 'Usado só para estimar as calorias do treino'));

  scroll.appendChild(h('<div class="section-title">Aparência</div>'));
  scroll.appendChild(row('Tema', temaAtual().nome, () => telaTemas(screen), temaAtual().desc));

  /* ---- nuvem ---- */
  if (cloudConfigurado()) {
    scroll.appendChild(h('<div class="section-title">Conta</div>'));
    if (cloudLogado()) {
      const quando = CLOUD.ultimoEnvio ? fmtDate(CLOUD.ultimoEnvio) + ' às '
        + new Date(CLOUD.ultimoEnvio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : 'ainda não enviado';
      scroll.appendChild(row('Sair da conta', '', () => confirmSheet('Sair da conta?',
        'Os treinos continuam neste aparelho. A cópia na nuvem também continua lá.',
        'Sair', () => { cloudEsquecer(); screen.refresh(); toast('Você saiu da conta'); }),
        CLOUD.email));
      /* O estado da sincronização é a primeira coisa: enviar e restaurar à mão
         viraram o conserto, e não o caminho de todo dia. */
      const auto = S.settings.nuvemAuto !== false;
      scroll.appendChild(row('Sincronização automática', auto ? 'ligada' : 'desligada',
        () => {
          S.settings.nuvemAuto = !auto;
          saveNow();
          screen.refresh();
          toast(auto ? 'Sincronização automática desligada' : 'Sincronizando sozinho a partir de agora');
          if (!auto) setTimeout(() => sincronizarNuvem('ligou'), 300);
        },
        auto
          ? (cloudPendente() ? 'Há mudanças esperando para subir' : 'Em dia · último envio: ' + quando)
          : 'Enquanto estiver desligada, só o botão abaixo envia'));
      scroll.appendChild(row('Enviar para a nuvem', '', () => enviarNuvem(screen), 'Último envio: ' + quando));
      scroll.appendChild(row('Restaurar da nuvem', '', () => restaurarNuvem(screen),
        'Substitui o que está neste aparelho'));
    } else {
      scroll.appendChild(row('Entrar ou criar conta', '', () => telaLogin(screen),
        'Guarda uma cópia dos treinos fora do aparelho'));
    }
  }

  scroll.appendChild(h('<div class="section-title">Dados</div>'));
  const pendentes = treinosDesdeBackup();
  scroll.appendChild(row('Exportar backup', '.json', () => doExport(),
    S.settings.lastBackup
      ? (pendentes ? `${pendentes} treino(s) desde o último, em ${fmtDate(S.settings.lastBackup)}` : `Em dia — último em ${fmtDate(S.settings.lastBackup)}`)
      : 'Nunca feito. Salve no iCloud Drive para sair do aparelho'));
  scroll.appendChild(row('Importar backup', '', () => doImport(screen)));
  const del = row('Apagar tudo', '', () => confirmSheet('Apagar tudo?', 'Treinos, registros e exercícios personalizados serão perdidos, junto com o que tiver sobrado das telas antigas do app. Faça um backup antes.', 'Apagar tudo', () => { resetAll(); popToRoot(); currentScreen().refresh(); toast('Tudo apagado'); }));
  del.querySelector('.name').style.color = '#FF453A';
  scroll.appendChild(del);

  const naNuvem = cloudConfigurado() && cloudLogado();
  scroll.appendChild(h(`<div class="hint" style="padding-top:24px">GymNotion • ${naNuvem
    ? 'treinos neste aparelho, com cópia na sua conta.'
    : 'dados guardados apenas neste aparelho.'}<br/>Adicione à Tela de Início para abrir em tela cheia.</div>`));
  el.appendChild(scroll);
}

function doExport() {
  const blob = new Blob([exportJSON()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'gymnotion-' + dayKey(Date.now()) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  marcarBackupFeito();
  toast('Backup gerado');
}

/* Anotar carga é o sinal de que o treino começou: quem registra peso ou
   repetição está treinando, então o cronômetro não deveria depender de um
   toque a mais em "Iniciar". Devolve true se há sessão deste treino rodando. */
function iniciarAoAnotar(workoutId) {
  if (S.active) return S.active.workoutId === workoutId;
  startSession(workoutId);
  ajustarTravaTela();
  const pai = stack[stack.length - 2];
  if (pai) pai.refresh();
  toast('Treino iniciado');
  return true;
}

/* Troca só o aparelho: mesmo movimento, mesmas séries.
   É o caso de chegar na academia e a máquina do costume estar ocupada. */
function trocarEquipamento(e, aoMudar) {
  const ex = findExercise(e.exId);
  const opcoes = (e.equips && e.equips.length) ? e.equips : equipsDe(ex);
  const box = h(`<div><h3>${esc(e.nome)}</h3><p class="desc">Mesmo exercício, outro aparelho.</p></div>`);
  let ov;
  opcoes.forEach((q) => {
    const b = h(`<button class="sheet-item">
      ${exThumb(e.exId, e.grupo, 'round')}
      <span style="flex:1">${esc(q)}</span>
      ${q === e.equip ? icon('check').replace('<svg', '<svg style="fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"') : ''}
    </button>`);
    b.addEventListener('click', () => { e.equip = q; haptic(); ov.close(); setTimeout(aoMudar, 120); });
    box.appendChild(b);
  });
  ov = openSheet(box);
}

/* ---------- aquecimento e feeder ---------- */

/* Percentuais da carga de trabalho. Aquecimento sobe de leve até quase a série
   válida; feeder são séries curtas mais perto do peso real. */
const FAIXA_AQUECIMENTO = [0.35, 0.50];
const FAIXA_FEEDER = [0.60, 0.75];

/* Anilha de 1,25 kg de cada lado é o menor salto comum numa barra, então 2,5 kg
   é o degrau que dá para montar de verdade. */
const arredondaCarga = (v) => Math.round(v / 2.5) * 2.5;

/* Distribui n séries dentro da faixa: com uma só, usa o meio; com várias, sobe
   do início ao fim, que é como se aquece na prática. */
function escalonar(peso, faixa, n) {
  const [a, b] = faixa;
  if (n <= 1) return [arredondaCarga(peso * (a + b) / 2)];
  return Array.from({ length: n }, (_, i) =>
    arredondaCarga(peso * (a + ((b - a) * i) / (n - 1))));
}

/* Faixa de cada tipo de preparo, para quando não existe razão anterior de onde
   partir e é preciso cair na porcentagem da receita. */
const FAIXA_POR_TIPO = { a: FAIXA_AQUECIMENTO, f: FAIXA_FEEDER, p: [1, 1] };

/* Carga de trabalho anotada **na tela**: a maior série válida, e nada de
   histórico. `pesoDeTrabalho` cai no último treino quando não há nada anotado,
   o que serve para sugerir; aqui o que interessa é o que está escrito agora,
   para comparar o antes com o depois de uma edição. */
const cargaNaTela = (e) => Math.max(0, ...e.sets.filter(ehValida).map((x) => Number(x.peso) || 0));

/* ---------- a preparação segue a carga de trabalho ----------

   Aquecimento, feeder e PAP são função da série válida: subiu a carga, eles
   sobem junto. Antes isso era trabalho de abrir a calculadora e apertar
   Aplicar — e quem esquecia aquecia para o peso da semana passada.

   Cada série de preparo é **escalada pela mesma razão** em que a carga mudou,
   e não recalculada pela porcentagem padrão. É o que faz um ajuste à mão
   sobreviver: quem baixou o aquecimento para 35% continua em 35% depois de
   subir a série de trabalho. Sem razão de onde partir — a carga era zero, ou a
   série de preparo está vazia —, aí sim vale a porcentagem da receita.

   Série já marcada como feita não é tocada: reescrever o peso dela seria
   mentir sobre o que foi levantado.

   Vale nos dois sentidos. Foi pedido para quando a carga sobe, que é o caso de
   todo dia, mas descer e deixar o aquecimento pesado demais é o erro mais caro
   dos dois. */
function reajustarPreparacao(e, antes) {
  const depois = cargaNaTela(e);
  if (depois <= 0 || depois === antes) return [];

  const porTipo = {};
  e.sets.forEach((st) => {
    const t = tipoSet(st);
    if (!FAIXA_POR_TIPO[t]) return;
    (porTipo[t] = porTipo[t] || []).push(st);
  });

  const mudou = [];
  Object.keys(porTipo).forEach((t) => {
    const lista = porTipo[t];
    const padrao = escalonar(depois, FAIXA_POR_TIPO[t], lista.length);
    lista.forEach((st, i) => {
      if (st.done) return;
      const atual = Number(st.peso) || 0;
      const novo = (antes > 0 && atual > 0)
        ? arredondaCarga(atual * (depois / antes))
        : padrao[i];
      if (novo === atual || novo <= 0) return;
      st.peso = novo;
      mudou.push({ indice: e.sets.indexOf(st), de: atual, para: novo });
    });
  });
  return mudou;
}

/* Escreve as cargas novas nos campos que já estão na tela, em vez de mandar a
   tela se redesenhar: isto acontece no meio da digitação, e reconstruir fecharia
   o teclado. O campo em foco fica de fora — ninguém tem o peso trocado embaixo
   do cursor.

   `campos` é a lista de campos de peso **deste exercício**, indexada como
   `e.sets`. Procurar `.set-row` na tela inteira daria certo na tela do
   exercício e errado na de montar o treino, onde as linhas de todos os
   exercícios moram no mesmo contêiner — o segundo exercício repintaria as
   linhas do primeiro. */
function pintarPreparacao(campos, mudou) {
  mudou.forEach((m) => {
    const campo = campos[m.indice];
    if (!campo || campo === document.activeElement) return;
    campo.value = m.para || '';
    const linha = campo.closest('.set-row');
    if (!linha) return;
    linha.classList.add('recalculada');
    setTimeout(() => linha.classList.remove('recalculada'), 1000);
  });
}

/* Uma frase só, e só quando algo mudou de verdade. Número mexendo sozinho sem
   aviso é o tipo de coisa que faz perder a confiança no app. */
function avisarPreparacao(mudou) {
  if (!mudou.length) return;
  toast(mudou.length === 1
    ? 'Preparação ajustada para a carga nova'
    : mudou.length + ' séries de preparação ajustadas');
}

/* Carga de trabalho de referência: a maior série válida deste exercício, ou a
   do último treino, se ainda não houver nada anotado hoje. */
function pesoDeTrabalho(e) {
  const daTela = Math.max(0, ...e.sets.filter(ehValida).map((x) => Number(x.peso) || 0));
  if (daTela > 0) return daTela;
  const ultima = ultimaExecucao(e.exId);
  if (!ultima) return 0;
  return Math.max(0, ...ultima.sets.map((x) => Number(x.peso) || 0));
}

/* Quantas séries de um tipo já existem no exercício. */
const contaTipo = (e, tipo) => e.sets.filter((x) => tipoSet(x) === tipo).length;

/* Os dois jeitos de preparar uma série pesada. São receitas fechadas de
   propósito: a decisão que interessa é "quanto de preparação", não quantas
   séries de cada tipo — quem quiser afinar mexe direto nas séries depois.

   O PAP sobe com a carga de trabalho e uma repetição só: o objetivo dele é
   potencializar com a carga real, não somar volume. */
const MODOS_CALC = [
  {
    id: 'completo',
    nome: 'Completo',
    partes: [
      { tipo: 'a', reps: 12, faixa: FAIXA_AQUECIMENTO },
      { tipo: 'f', reps: 5, faixa: FAIXA_FEEDER },
      { tipo: 'p', reps: 1, faixa: [1, 1] },
    ],
  },
  {
    id: 'fp',
    nome: 'Feeder + PAP',
    partes: [
      { tipo: 'f', reps: 5, faixa: FAIXA_FEEDER },
      { tipo: 'p', reps: 1, faixa: [1, 1] },
    ],
  },
];

const modoCalc = (id) => MODOS_CALC.find((m) => m.id === id) || MODOS_CALC[0];

/* Ajusta o exercício para ter exatamente `n` séries de um tipo, com a carga e
   as repetições dadas. Sobrando, tira as últimas; faltando, cria. */
function ajustarSeries(e, tipo, cargas, reps) {
  const n = cargas.length;
  const doTipo = e.sets.filter((x) => tipoSet(x) === tipo);

  if (doTipo.length > n) {
    const sobra = doTipo.slice(n);
    e.sets = e.sets.filter((x) => sobra.indexOf(x) < 0);
  }

  const molde = e.sets.find((x) => ehValida(x)) || e.sets[0] || {};
  for (let i = doTipo.length; i < n; i++) {
    e.sets.push({
      peso: 0,
      reps: reps || molde.reps || 0,
      desc: molde.desc || S.settings.restDefault,
      tipo,
      done: false,
    });
  }

  e.sets.filter((x) => tipoSet(x) === tipo).forEach((st, i) => {
    st.peso = cargas[i];
    if (reps) st.reps = reps;
  });
  return n - doTipo.length;   // quantas foram criadas (negativo = removidas)
}

/* Calculadora de preparação: escolhe a receita, confere a carga de trabalho e
   aplica. Ela cria e remove as séries — antes só gravava a carga nas que já
   estivessem marcadas como A ou F, e num exercício recém montado o botão
   nascia desabilitado e parecia quebrado. */
function calculadoraAquecimento(e, aoAplicar, cor) {
  const inicial = pesoDeTrabalho(e);
  let ov;

  /* Se já existe aquecimento marcado, a receita completa é a que descreve o
     exercício; sem ele, a curta. */
  let modo = contaTipo(e, 'a') ? 'completo' : (contaTipo(e, 'f') || contaTipo(e, 'p') ? 'fp' : 'completo');

  const box = h(`<div>
    <h3>Preparação da série</h3>
    <p class="desc">A partir da carga de trabalho, em cima das faixas que você usa.</p>
    <div class="calc-peso">
      <span>Carga de trabalho</span>
      <div class="field"><input type="number" inputmode="decimal" step="0.5" value="${inicial || ''}" placeholder="0"/><u>kg</u></div>
    </div>
    <div class="chips calc-modo">
      ${MODOS_CALC.map((m) => `<button class="chip" data-modo="${m.id}">${esc(m.nome)}</button>`).join('')}
    </div>
    <div class="calc-linhas"></div>
    <div class="hint calc-nota"></div>
    <div class="sheet-actions">
      <button class="pill-btn grey" data-x="fechar">Fechar</button>
      <button class="pill-btn" data-x="aplicar">Aplicar</button>
    </div>
  </div>`);

  const campo = box.querySelector('input');
  const chips = box.querySelector('.calc-modo');
  const linhas = box.querySelector('.calc-linhas');
  const nota = box.querySelector('.calc-nota');
  const aplicar = box.querySelector('[data-x="aplicar"]');

  const pesoAtual = () => Number(String(campo.value).replace(',', '.')) || 0;
  const cargaDe = (parte) => escalonar(pesoAtual(), parte.faixa, 1)[0];

  const desenhar = () => {
    const peso = pesoAtual();
    const m = modoCalc(modo);

    chips.querySelectorAll('[data-modo]').forEach((b) => {
      b.classList.toggle('on', b.dataset.modo === modo);
    });

    linhas.innerHTML = m.partes.map((parte) => {
      const info = infoTipo(parte.tipo);
      const faixa = parte.faixa[0] === 1
        ? 'carga de trabalho'
        : Math.round(parte.faixa[0] * 100) + '–' + Math.round(parte.faixa[1] * 100) + '% da carga';
      return `<div class="calc-linha">
        <div class="calc-topo">
          <div class="calc-rot"><b>${esc(info.nome)}</b><i>${faixa}</i></div>
          <div class="calc-reps">${parte.reps} ${parte.reps === 1 ? 'rep' : 'reps'}</div>
        </div>
        <div class="calc-val${peso > 0 ? '' : ' vazio'}">${peso > 0 ? esc(fmtWeight(cargaDe(parte)) + ' kg') : '—'}</div>
      </div>`;
    }).join('');

    const tipos = m.partes.map((x) => x.tipo);
    const criar = m.partes.reduce((n, parte) => n + Math.max(0, 1 - contaTipo(e, parte.tipo)), 0);
    const tirar = ['a', 'f', 'p'].reduce((n, t) =>
      n + Math.max(0, contaTipo(e, t) - (tipos.indexOf(t) >= 0 ? 1 : 0)), 0);
    const partes = [];
    if (criar) partes.push('cria ' + criar + (criar > 1 ? ' séries' : ' série'));
    if (tirar) partes.push('tira ' + tirar);
    nota.textContent = peso > 0
      ? (partes.length
        ? 'Aplicar ' + partes.join(' e ') + ', antes das séries de trabalho.'
        : 'Aplicar atualiza as cargas das séries que já existem.')
      : 'Informe a carga de trabalho para calcular.';

    aplicar.disabled = peso <= 0;
  };

  on(chips, '[data-modo]', 'click', (ev) => {
    modo = ev.currentTarget.dataset.modo;
    haptic();
    desenhar();
  });

  campo.addEventListener('input', desenhar);
  desenhar();
  setTimeout(() => { if (!inicial) campo.focus(); }, 250);

  box.querySelector('[data-x="fechar"]').addEventListener('click', () => ov.close());
  aplicar.addEventListener('click', () => {
    if (pesoAtual() <= 0) return;

    /* No meio do treino, remexer no que já foi marcado seria pior que a
       bagunça: a reordenação só vale com o exercício intocado. */
    const intocado = e.sets.every((x) => !x.done);
    const m = modoCalc(modo);
    const tipos = m.partes.map((x) => x.tipo);

    let criadas = 0;
    m.partes.forEach((parte) => {
      criadas += ajustarSeries(e, parte.tipo, [cargaDe(parte)], parte.reps);
    });
    /* o que não faz parte da receita escolhida sai */
    ['a', 'f', 'p'].forEach((t) => {
      if (tipos.indexOf(t) < 0) ajustarSeries(e, t, [], 0);
    });

    if (intocado) {
      /* aquecimento, feeder, PAP, depois o trabalho: a ordem em que se faz */
      const ordem = { a: 0, f: 1, p: 2 };
      e.sets = e.sets.slice().sort((x, y) =>
        (ordem[tipoSet(x)] == null ? 3 : ordem[tipoSet(x)])
        - (ordem[tipoSet(y)] == null ? 3 : ordem[tipoSet(y)]));
    }

    haptic();
    ov.close();
    setTimeout(() => {
      aoAplicar();
      toast(criadas > 0
        ? criadas + (criadas > 1 ? ' séries criadas' : ' série criada')
        : 'Cargas atualizadas');
    }, 120);
  });

  /* A folha nasce fora da tela do treino, entao nao herda a cor dele sozinha:
     sem isto, as cargas calculadas sairiam no neutro. */
  if (cor) setAccent(cor, box);
  ov = openSheet(box);
}

/* ---------- aparência ---------- */

function telaTemas(paiScreen) {
  pushScreen((el, screen) => {
    setAccent(contextAccent(), el);
    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('back')}</button>
      <div class="title">Tema</div>
      <div style="width:44px"></div>
    </div>`);
    acts(nav, { back: () => { paiScreen.refresh(); popScreen(); } });
    el.appendChild(nav);

    const scroll = h('<div class="scroll"></div>');
    scroll.appendChild(h('<div class="hint" style="padding:0 16px 14px">Toque para ver na hora. A cor de cada treino continua mandando nos botões e gráficos.</div>'));

    TEMAS.forEach((t) => {
      const on = S.settings.tema === t.id;
      const linha = h(`<button class="tema-row${on ? ' on' : ''}">
        <span class="tema-amostra" style="background:${t.amostra[0]}">
          <i style="background:${t.amostra[1]}"></i>
          <u style="background:var(--accent)"></u>
        </span>
        <span class="tema-txt"><b>${esc(t.nome)}</b><i>${esc(t.desc)}</i></span>
        ${on ? icon('check').replace('<svg', '<svg class="tema-ok"') : ''}
      </button>`);
      linha.addEventListener('click', () => {
        S.settings.tema = t.id;
        S.settings.temaEscolhido = true;
        saveNow();
        aplicarTema(t.id);
        setAccent(corMarca());
        haptic();
        screen.refresh();
        atualizarLateral();
      });
      scroll.appendChild(linha);
    });

    if (S.settings.tema === 'claro') {
      scroll.appendChild(h('<div class="hint" style="padding:16px">No iPhone, o relógio e a bateria são desenhados em branco pelo sistema e isso não muda depois de instalado. Por isso o tema claro reserva uma faixa escura no topo.</div>'));
    }

    el.appendChild(scroll);
  }, { name: 'temas' });
}

/* ---------- nuvem ---------- */

/* Tela de login. O app não exige conta: quem não quiser continua usando tudo
   offline, então a saída "Agora não" é tão visível quanto o botão principal. */
function telaLogin(paiScreen, aoEntrar) {
  let criando = false;

  pushScreen((el, screen) => {
    setAccent(contextAccent(), el);
    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('down')}</button>
      <div class="title"></div>
      <div style="width:44px"></div>
    </div>`);
    acts(nav, { back: () => popScreen() });
    el.appendChild(nav);

    const scroll = h('<div class="scroll"></div>');
    scroll.appendChild(h(`<div class="login">
      <img class="login-logo" src="icons/icon-192.png?v=3" alt=""/>
      <h1>${criando ? 'Criar conta' : 'Entrar'}</h1>
      <p>${criando
        ? 'Uma conta guarda seus treinos fora do aparelho. Serve só para isso: nada é compartilhado com ninguém.'
        : 'Entre para trazer de volta os treinos guardados na sua conta.'}</p>

      <input class="login-campo" id="lg-email" type="email" inputmode="email"
        autocomplete="username" autocapitalize="none" autocorrect="off"
        placeholder="E-mail" value="${esc(CLOUD.email || '')}"/>
      <input class="login-campo" id="lg-senha" type="password"
        autocomplete="${criando ? 'new-password' : 'current-password'}"
        placeholder="${criando ? 'Senha (mínimo 6 caracteres)' : 'Senha'}"/>

      <button class="pill-btn login-principal" data-act="ok">${criando ? 'Criar conta' : 'Entrar'}</button>
      <button class="login-alternar" data-act="alternar">${criando
        ? 'Já tenho conta'
        : 'Ainda não tenho conta'}</button>

      <div class="login-rodape">
        <button data-act="pular">Agora não</button>
        <span>Você pode usar o app inteiro sem conta. Os treinos ficam no aparelho.</span>
      </div>
    </div>`));
    el.appendChild(scroll);

    const email = scroll.querySelector('#lg-email');
    const senha = scroll.querySelector('#lg-senha');
    const principal = scroll.querySelector('[data-act="ok"]');

    const enviar = async () => {
      if (!email.value.trim() || !senha.value) { toast('Preencha e-mail e senha'); return; }
      principal.disabled = true;
      principal.textContent = criando ? 'Criando...' : 'Entrando...';
      try {
        await cloudEntrar(email.value, senha.value, criando);
        haptic();
        popScreen();
        if (paiScreen) paiScreen.refresh();
        toast(criando ? 'Conta criada' : 'Conectado');
        if (criando) cloudEnviarEmSegundoPlano();
        else setTimeout(() => ofertaRestaurar(paiScreen), 500);
        if (aoEntrar) aoEntrar();
      } catch (e) {
        toast(e.message);
        principal.disabled = false;
        principal.textContent = criando ? 'Criar conta' : 'Entrar';
      }
    };

    acts(scroll, {
      ok: enviar,
      alternar: () => { criando = !criando; screen.refresh(); },
      pular: () => popScreen(),
    });
    senha.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') enviar(); });
  }, { mode: 'sheet', name: 'login' });
}

/* Depois de entrar num aparelho novo, pergunta se quer puxar o que está lá.

   Antes esta função devolvia em silêncio quando dava erro ou quando não havia
   backup, e entrar num computador novo simplesmente não trazia nada — sem
   dizer por quê. Agora ela fala nos três casos: achou, não achou, ou falhou. */
async function ofertaRestaurar(screen) {
  let remoto;
  try {
    remoto = await cloudBaixar();
  } catch (e) {
    avisoNuvem('Não consegui ler a conta', e.message);
    return;
  }

  if (!remoto) {
    avisoNuvem('Esta conta ainda não tem backup',
      'Você entrou, mas não há nada guardado nela. Abra o aparelho que tem os dados e use '
      + 'Ajustes → Enviar para a nuvem; depois volte aqui e use Restaurar da nuvem.');
    return;
  }

  confirmSheet('Restaurar da nuvem?',
    'Há um backup de ' + fmtDate(remoto.atualizadoEm) + ' na sua conta. Restaurar substitui o '
    + 'que está neste aparelho: ' + S.workouts.length + ' treino(s) montado(s) e '
    + S.sessions.length + ' registro(s).',
    'Restaurar', () => aplicarRestauracao(remoto.texto, screen, remoto.updateTime));
}

/* Um aviso que fica na tela até ser lido. Com `toast` a explicação some em dois
   segundos, e é justamente ela que diz o que fazer em seguida. */
function avisoNuvem(titulo, texto) {
  const box = h(`<div>
    <h3>${esc(titulo)}</h3>
    <p class="desc">${esc(texto)}</p>
    <div class="sheet-actions"><button class="pill-btn" data-x="ok">Entendi</button></div>
  </div>`);
  const r = openSheet(box, { center: true });
  box.querySelector('[data-x="ok"]').addEventListener('click', r.close);
}

async function enviarNuvem(screen) {
  toast('Enviando...');
  try {
    const r = await cloudEnviar();
    marcarBackupFeito();
    screen.refresh();
    toast('Enviado (' + Math.round(r.bytes / 1024) + ' KB)');
  } catch (e) { toast(e.message); }
}

async function restaurarNuvem(screen) {
  toast('Buscando...');
  let remoto;
  try { remoto = await cloudBaixar(); } catch (e) { toast(e.message); return; }
  if (!remoto) { toast('Nenhum backup na sua conta ainda'); return; }
  confirmSheet('Restaurar da nuvem?',
    'Backup de ' + fmtDate(remoto.atualizadoEm) + '. Tudo que está neste aparelho será substituído.',
    'Restaurar', () => aplicarRestauracao(remoto.texto, screen, remoto.updateTime));
}

function aplicarRestauracao(texto, screen, versao) {
  try {
    importJSON(texto);
    /* a partir daqui este aparelho pode enviar sozinho: ele já tem o que a
       conta tem, então não vai sobrescrever a nuvem com um estado vazio */
    if (typeof cloudMarcarSincronizado === 'function') cloudMarcarSincronizado();
    /* `importJSON` gravou, e gravar marca pendente — mas o que acabou de
        entrar veio da nuvem e não tem por que voltar para lá */
    if (typeof cloudMarcarVersao === 'function') cloudMarcarVersao(versao || '');
    if (typeof cloudLimparPendente === 'function') cloudLimparPendente();
    popToRoot();
    currentScreen().refresh();
    toast('Restaurado da nuvem');
  } catch (e) {
    toast('Backup da nuvem ilegível');
  }
}

/* =========================================================
   SINCRONIZAÇÃO AUTOMÁTICA

   Backup é mão única: o aparelho manda uma cópia e pronto. Sincronizar é mão
   dupla, e mão dupla precisa responder a uma pergunta que backup nenhum faz —
   quem está mais novo. Quatro casos, e um deles não tem resposta automática:

     nuvem parada, aparelho parado ....... nada a fazer
     nuvem parada, aparelho com novidade . sobe
     nuvem com novidade, aparelho parado . baixa e aplica
     os dois com novidade ................ pergunta

   O último é conflito de verdade. O estado vai inteiro num documento só, então
   não existe juntar as duas metades: dá para escolher um lado, e é isso que a
   folha oferece — dizendo o que se perde de cada jeito.
   ========================================================= */

let SINCRONIZANDO = false;
let CONFLITO_ABERTO = 0;

async function sincronizarNuvem(motivo) {
  if (SINCRONIZANDO || !cloudAutoLigado()) return 'parado';
  /* nunca no meio de um treino: aplicar um estado vindo de fora apagaria a
     sessão que está correndo, com séries já anotadas dentro dela */
  if (S.active) return 'treino';

  SINCRONIZANDO = true;
  try {
    /* o caminho comum é só ter novidade local; tentar subir direto resolve com
       uma requisição, e a pré-condição avisa quando não dá */
    if (cloudPendente()) {
      const r = await cloudSubirPendente();
      if (r !== 'conflito') return r;
    }

    const remoto = await cloudBaixar();
    if (!remoto) return 'vazio';

    const nuvemNova = remoto.updateTime && remoto.updateTime !== CLOUD.updateTime;
    if (!nuvemNova) { cloudMarcarVersao(remoto.updateTime); return 'igual'; }

    /* Trocar o estado por baixo de uma folha aberta é perder o que a pessoa
       está digitando: o editor continua com o objeto antigo na mão e salva por
       cima do que acabou de chegar. Subir é seguro; aplicar espera. */
    if (document.querySelector('.sheet')) return 'ocupado';

    if (cloudPendente()) { perguntarConflito(remoto); return 'conflito'; }

    aplicarDaNuvem(remoto);
    return 'baixou';
  } catch (e) {
    console.warn('[nuvem] sincronização adiada:', e.message);
    return 'erro';
  } finally {
    SINCRONIZANDO = false;
  }
}

function aplicarDaNuvem(remoto) {
  try {
    importJSON(remoto.texto);
  } catch (e) {
    console.warn('[nuvem] backup ilegível:', e.message);
    return;
  }
  cloudMarcarVersao(remoto.updateTime);
  cloudLimparPendente();
  cloudMarcarSincronizado();
  aplicarTema(S.settings.tema);
  const sc = currentScreen();
  if (sc) sc.refresh();
  if (typeof atualizarLateral === 'function') atualizarLateral();
  toast('Atualizado pela nuvem');
}

/* A folha do conflito não some sozinha nem some ao tocar fora sem escolher:
   ela reaparece no próximo encontro. Mas não a cada minuto — quem quer decidir
   depois precisa poder usar o app até lá. */
function perguntarConflito(remoto) {
  if (Date.now() - CONFLITO_ABERTO < 10 * 60 * 1000) return;
  CONFLITO_ABERTO = Date.now();

  const box = h(`<div>
    <h3>Os dois lados mudaram</h3>
    <p class="desc">Este aparelho tem coisas que a nuvem não tem, e a nuvem tem
      coisas que ele não tem. O backup vai inteiro num arquivo só, então não dá
      para juntar as duas metades — escolha qual fica.
      Na nuvem: ${esc(fmtDate(remoto.atualizadoEm))}.</p>
    <div class="sheet-col">
      <button class="pill-btn" data-x="local">Ficar com este aparelho</button>
      <button class="pill-btn grey" data-x="nuvem">Ficar com o que está na nuvem</button>
      <button class="pill-btn grey" data-x="baixar">Salvar uma cópia antes</button>
    </div>
  </div>`);
  const r = openSheet(box, { center: true });
  box.querySelector('[data-x="local"]').addEventListener('click', () => {
    r.close();
    toast('Enviando este aparelho...');
    cloudEnviar().then(
      () => { CONFLITO_ABERTO = 0; toast('A nuvem agora é a cópia deste aparelho'); },
      (e) => toast(e.message));
  });
  box.querySelector('[data-x="nuvem"]').addEventListener('click', () => {
    r.close();
    CONFLITO_ABERTO = 0;
    aplicarDaNuvem(remoto);
  });
  box.querySelector('[data-x="baixar"]').addEventListener('click', () => {
    r.close();
    doExport();
    CONFLITO_ABERTO = 0;   /* volta a perguntar no próximo encontro */
  });
}

/* Os treinos existem só neste aparelho: sem conta e sem servidor, o backup é a
   única cópia. Cutuca a cada 10 treinos, no máximo uma vez por semana. */
const BACKUP_A_CADA = 10;

function lembrarBackup() {
  /* com a nuvem em dia, o backup em arquivo vira redundância: não incomoda */
  if (cloudConfigurado() && cloudLogado()
    && Date.now() - CLOUD.ultimoEnvio < 7 * 86400000) return;
  const pendentes = treinosDesdeBackup();
  if (pendentes < BACKUP_A_CADA) return;
  const avisado = S.settings.backupAvisado || 0;
  if (Date.now() - avisado < 7 * 86400000) return;

  S.settings.backupAvisado = Date.now();
  saveNow();

  const nunca = !S.settings.lastBackup;
  const box = h(`<div>
    <h3>Guardar uma cópia?</h3>
    <p class="desc">${nunca
      ? `Você já registrou ${pendentes} treinos e ainda não tem backup.`
      : `${pendentes} treinos desde o último backup.`}
      Seus dados existem só neste iPhone — trocar de aparelho ou limpar os dados do Safari apaga tudo. Salve o arquivo no iCloud Drive.</p>
    <div class="sheet-actions">
      <button class="pill-btn grey" data-x="depois">Depois</button>
      <button class="pill-btn" data-x="agora">Exportar</button>
    </div></div>`);
  const r = openSheet(box, { center: true });
  box.querySelector('[data-x="depois"]').addEventListener('click', r.close);
  box.querySelector('[data-x="agora"]').addEventListener('click', () => { r.close(); setTimeout(doExport, 150); });
}

function doImport(screen) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'application/json,.json';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try { importJSON(String(rd.result)); popToRoot(); currentScreen().refresh(); toast('Backup restaurado'); }
      catch (e) { toast('Arquivo inválido'); }
    };
    rd.readAsText(f);
  });
  inp.click();
}

function workoutSpark(w) {
  const vals = S.sessions
    .filter((s) => s.workoutId === w.id)
    .slice(0, 10).reverse()
    .map((s) => s.volume);
  return sparkline(vals, { w: 180, h: 78, pad: 6 });
}

function folderCard(w, screen, opts) {
  const o = opts || {};
  const card = h(`<div class="folder${o.big ? ' big' : ''}">
    <div class="folder-body">
      <div class="folder-head">
        <b>${esc(w.name)}</b>
        ${o.noMenu ? '' : `<button class="kebab" data-act="menu">${icon('dots')}</button>`}
      </div>
      <div class="folder-graph">${workoutSpark(w)}</div>
      <div class="folder-foot" data-act="start">${o.footLabel || 'Iniciar treino'}</div>
    </div>
  </div>`);
  setAccent(w.color, card);

  if (o.static) return card;

  acts(card, {
    menu: () => actionSheet(w.name, [
      { label: 'Editar exercícios', icon: 'pencil', onClick: () => openWorkout(w.id, 'edit') },
      { label: 'Nome, cor e ícone', icon: 'text', onClick: () => openWorkoutEditor(w.id) },
      { label: 'Duplicar', icon: 'copy', onClick: () => { duplicateWorkout(w.id); screen.refresh(); toast('Treino duplicado'); } },
      { label: 'Apagar treino', icon: 'trash', danger: true, onClick: () => confirmSheet('Apagar ' + w.name + '?', 'Os registros já salvos no histórico continuam lá.', 'Apagar', () => { deleteWorkout(w.id); screen.refresh(); }) },
    ]),
    start: () => iniciarTreino(w.id),
  });
  card.addEventListener('click', (e) => { if (!e.target.closest('[data-act]')) openWorkout(w.id, 'view'); });
  return card;
}

/* =========================================================
   EDITOR DE NOME / COR / ÍCONE
   ========================================================= */

function openWorkoutEditor(workoutId, isNew) {
  pushScreen((el, screen) => {
    const w = getWorkout(workoutId);
    if (!w) { popScreen(); return; }
    setAccent(w.color, el);

    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('back')}</button>
      <div class="title"></div>
      <button class="pill-btn sm" data-act="done">Concluir</button>
    </div>`);
    acts(nav, {
      back: () => { if (isNew && !w.exercises.length) { /* mantém o treino criado */ } popScreen(); },
      done: () => { saveNow(); popScreen(); if (isNew) setTimeout(() => openWorkout(w.id, 'edit'), 260); },
    });
    el.appendChild(nav);

    const scroll = h('<div class="scroll" style="display:flex;align-items:center;justify-content:center"></div>');
    const prev = h('<div class="folder-preview"></div>');
    prev.appendChild(folderCard(w, screen, { static: true, noMenu: true }));
    scroll.appendChild(prev);
    el.appendChild(scroll);

    const tools = h(`<div class="editor-tools">
      <button class="tool" data-act="nome"><span class="bub">${icon('text')}</span>Nome</button>
      <button class="tool" data-act="cor"><span class="bub"><i class="swatch"></i></span>Cor</button>
      <button class="tool" data-act="icone"><span class="bub">${svgFill(ICONS[w.icon] || ICONS.halter)}</span>Ícone</button>
    </div>`);
    acts(tools, {
      nome: () => promptSheet('Nome do treino', w.name, 'Ex.: Push, Pull, Perna', (v) => { w.name = v; saveNow(); screen.refresh(); }),
      cor: (btn) => pickColor(w, screen, btn),
      icone: () => pickIcon(w, screen),
    });
    el.appendChild(tools);
  }, { name: 'editor' });
}

function pickColor(w, screen, ancora) {
  const cores = COLORS.slice();
  if (!cores.some((c) => c.hex === w.color)) cores.push({ hex: w.color, nome: 'Cor própria' });
  menuSuspenso(cores.map((c) => ({
    label: c.nome, cor: c.hex, on: c.hex === w.color,
    onClick: () => { w.color = c.hex; saveNow(); haptic(); screen.refresh(); },
  })), { ancora });
}

function pickIcon(w, screen) {
  const box = h('<div><h3>Ícone</h3><div class="icon-grid"></div></div>');
  const grid = box.querySelector('.icon-grid');
  let ov;
  ICON_KEYS.forEach((k) => {
    const b = h(`<button class="icon-cell${w.icon === k ? ' on' : ''}">${svgFill(ICONS[k])}</button>`);
    b.addEventListener('click', () => { w.icon = k; saveNow(); haptic(); ov.close(); screen.refresh(); });
    grid.appendChild(b);
  });
  ov = openSheet(box);
}

/* =========================================================
   TELA DO TREINO  (view | session | edit)
   ========================================================= */

function openWorkout(workoutId, mode) {
  let MODE = mode || 'view';
  const selection = new Set();

  pushScreen((el, screen) => {
    const w = getWorkout(workoutId);
    if (!w) { popScreen(); return; }
    /* Sai do estado, e não só do MODE: a sessão pode ter começado ao anotar uma
       carga dentro da tela do exercício. Em edição a lista continua sendo o
       molde do treino. */
    const inSession = !!(S.active && S.active.workoutId === workoutId) && MODE !== 'edit';
    const src = inSession ? S.active.exercises : w.exercises;
    setAccent(w.color, el);

    /* ---- nav ---- */
    let right = '';
    if (MODE === 'edit') right = `<button class="pill-btn sm" data-act="doneEdit">Pronto</button>`;
    else if (inSession) right = `<button class="pill-btn sm" data-act="finish">Concluir</button>`;
    else right = `<button class="pill-btn sm" data-act="start">Iniciar</button>`;

    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="close">${icon('down')}</button>
      <div class="title">${esc(w.name)}</div>
      ${right}
    </div>`);
    el.appendChild(nav);

    const scroll = h('<div class="scroll"></div>');

    /* ---- cronômetro ---- */
    if (inSession) {
      const t = h(`<div class="timer relogio${S.active.running ? '' : ' paused'}">${fmtClock(activeElapsedMs() / 1000)}</div>`);
      t.addEventListener('click', () => {
        if (S.active.running) { pauseSession(); toast('Pausado'); } else { resumeSession(); toast('Retomado'); }
        ajustarTravaTela();
        screen.refresh();
      });
      scroll.appendChild(t);
      const p = progressoSeries(src);
      scroll.appendChild(h(`<div class="sessao-prog">
        <div class="progress mini"><i style="width:${p.total ? (p.feitas / p.total) * 100 : 0}%"></i></div>
        <span>${p.feitas} de ${p.total} séries${S.active.running ? '' : ' · pausado'}</span>
        <span class="previsao"></span>
      </div>`));
      pintarPrevisao(scroll);
    } else if (MODE === 'view') {
      const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
      const opc = w.exercises.filter((e) => e.opcional).length;
      scroll.appendChild(h(`<div class="hint" style="text-align:center;padding:6px 16px 16px">${w.exercises.length} exercícios${opc ? ` (${opc} opcional${opc > 1 ? 'is' : ''})` : ''} • ${totalSets} séries</div>`));
    }

    if (MODE !== 'edit') {
      const aviso = avisoPausa();
      if (aviso) scroll.appendChild(aviso);
      /* o que ficou anotado da última vez deste treino */
      const ultimo = S.sessions.find((s) => s.workoutId === workoutId);
      if (ultimo && ultimo.nota) {
        scroll.appendChild(h(`<div class="nota-anterior"><b>Nota de ${esc(fmtDate(ultimo.date).toLowerCase())}:</b> ${esc(ultimo.nota)}</div>`));
      }
    }

    /* ---- lista de exercícios ----
       na sessão, o primeiro que ainda tem série aberta é onde a pessoa está */
    const atual = inSession ? src.find((e) => e.sets.some((s) => !s.done)) : null;
    src.forEach((e, idx) => {
      const doneSets = e.sets.filter((s) => s.done).length;
      const all = doneSets === e.sets.length && e.sets.length > 0;
      const some = doneSets > 0 && !all;

      let checkCls = '';
      if (MODE === 'edit') checkCls = selection.has(e.uid) ? ' on' : '';
      else if (all) checkCls = ' on';
      else if (some) checkCls = ' partial';

      const row = h(`<div class="ex-item${e.opcional ? ' opc' : ''}${e === atual ? ' atual' : ''}${inSession && all ? ' feito' : ''}" data-arrastavel>
        ${MODE === 'edit'
          ? `<button class="alca" data-alca>${icon('arrastar')}</button>`
          : `<button class="check${checkCls}" data-act="check">${icon('check')}</button>`}
        ${exThumb(e.exId, e.grupo, 'round')}
        <div class="name">${esc(e.nome)}<small>${esc([
          e.equip && e.equip !== 'Sem equipamento' ? e.equip : '',
          inSession && doneSets ? doneSets + ' de ' + e.sets.length + ' séries' : resumoSeries(e),
        ].filter(Boolean).join(' · '))}</small></div>
        ${e.opcional ? '<span class="tag-opc">Opcional</span>' : ''}
        ${MODE === 'edit' ? '' : `<button class="kebab" data-act="menu">${icon('dots')}</button>`}
        ${icon('chev').replace('<svg', '<svg class="chev"')}
      </div>`);

      acts(row, {
        check: () => {
          haptic();
          if (MODE === 'edit') {
            if (selection.has(e.uid)) selection.delete(e.uid); else selection.add(e.uid);
          } else if (inSession) {
            const marcar = !all;
            e.sets.forEach((s) => { s.done = marcar; });
            save();
            if (marcar && e.sets.length) ofereceFinalizar(e, e.sets[e.sets.length - 1]);
          } else if (!S.active && iniciarAoAnotar(workoutId)) {
            const alvo = S.active.exercises.find((x) => x.uid === e.uid);
            if (alvo) alvo.sets.forEach((s) => { s.done = true; });
            saveNow();
            if (alvo && alvo.sets.length) ofereceFinalizar(alvo, alvo.sets[alvo.sets.length - 1]);
          } else {
            toast('Há outro treino em andamento');
            return;
          }
          screen.refresh();
        },
        menu: () => actionSheet(e.nome, [
          { label: 'Abrir séries', icon: 'chart', onClick: () => openExercise(workoutId, e.uid, inSession) },
          { label: 'Trocar equipamento', icon: 'copy', onClick: () => trocarEquipamento(e, () => { saveNow(); screen.refresh(); }) },
          { label: e.opcional ? 'Tornar obrigatório' : 'Marcar como opcional', icon: 'clock', onClick: () => { alternarOpcional(workoutId, e.uid); screen.refresh(); } },
          { label: 'Substituir exercício', icon: 'repeat', onClick: () => openLibrary(workoutId, () => screen.refresh(), { substituirUid: e.uid, nomeAtual: e.nome }) },
          { label: 'Mover para cima', icon: 'upload', onClick: () => { moveEx(src, idx, -1); save(); screen.refresh(); } },
          { label: 'Mover para baixo', icon: 'download', onClick: () => { moveEx(src, idx, 1); save(); screen.refresh(); } },
          { label: 'Remover do treino', icon: 'trash', danger: true, onClick: () => { removeEx(workoutId, e.uid); screen.refresh(); } },
        ]),
      });
      row.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-act]') || ev.target.closest('[data-alca]')) return;
        if (MODE === 'edit') { if (selection.has(e.uid)) selection.delete(e.uid); else selection.add(e.uid); screen.refresh(); return; }
        openExercise(workoutId, e.uid, inSession);
      });
      if (MODE === 'edit') {
        const alca = row.querySelector('[data-alca]');
        if (alca) tornarArrastavel(src, alca, () => { saveNow(); screen.refresh(); });
      }
      scroll.appendChild(row);
    });

    if (!src.length) {
      scroll.appendChild(h(`<div class="empty">${icon('dumbbell')}<b>Treino vazio</b>Adicione exercícios da biblioteca para começar.</div>`));
    }

    /* ---- adicionar exercício ---- */
    const add = h(`<button class="add-row" style="width:100%">
      <span class="add-circle filled">+</span>
      <span class="name" style="text-align:left">Adicionar Exercício</span>
      ${icon('chev').replace('<svg', '<svg class="chev" style="width:20px;height:20px"')}
    </button>`);
    add.addEventListener('click', () => openLibrary(workoutId, () => screen.refresh()));
    scroll.appendChild(add);

    /* ---- nota do treino ----
       grava a cada letra sem reconstruir a tela, senão o teclado fecharia */
    if (inSession) {
      const nota = h(`<div class="nota-treino">
        <label for="nota-treino">Nota do treino</label>
        <textarea id="nota-treino" rows="2" placeholder="Dormi mal, academia cheia, dor no ombro..."></textarea>
      </div>`);
      const campo = nota.querySelector('textarea');
      campo.value = S.active.nota || '';
      campo.addEventListener('input', () => { if (S.active) { S.active.nota = campo.value; save(); } });
      scroll.appendChild(nota);
    }

    el.appendChild(scroll);

    /* ---- rodapé no modo edição ---- */
    if (MODE === 'edit') {
      const foot = h(`<div class="foot-actions">
        <button class="pill-btn grey" data-act="del">${icon('trash')}<span>Apagar</span></button>
        <button class="pill-btn" data-act="save">${icon('check').replace('<svg', '<svg style="fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"')}<span>Salvar</span></button>
      </div>`);
      foot.querySelectorAll('svg').forEach((s) => { s.style.width = '20px'; s.style.height = '20px'; });
      acts(foot, {
        del: () => {
          if (!selection.size) {
            confirmSheet('Apagar ' + w.name + '?', 'O treino inteiro será removido.', 'Apagar treino', () => { deleteWorkout(workoutId); popScreen(); });
            return;
          }
          confirmSheet('Remover ' + selection.size + ' exercício(s)?', '', 'Remover', () => {
            w.exercises = w.exercises.filter((x) => !selection.has(x.uid));
            selection.clear(); saveNow(); screen.refresh();
          });
        },
        save: () => { saveNow(); selection.clear(); MODE = 'view'; screen.refresh(); toast('Treino salvo'); },
      });
      el.appendChild(foot);
    }

    /* ---- ações do nav ---- */
    acts(nav, {
      close: () => popScreen(),
      start: () => {
        if (!w.exercises.length) { toast('Adicione exercícios primeiro'); return; }
        if (S.active && S.active.workoutId !== workoutId) {
          confirmSheet('Trocar de treino?', 'Existe um treino em andamento.', 'Trocar', () => { startSession(workoutId); MODE = 'session'; screen.refresh(); });
          return;
        }
        if (!S.active) startSession(workoutId);
        MODE = 'session';
        haptic();
        ajustarTravaTela();
        screen.refresh();
      },
      finish: () => finishFlow(screen),
      doneEdit: () => { saveNow(); MODE = 'view'; screen.refresh(); },
    });
  }, { mode: 'sheet', name: 'workout' });
}

function moveEx(arr, idx, dir) {
  const j = idx + dir;
  if (j < 0 || j >= arr.length) return;
  const [x] = arr.splice(idx, 1);
  arr.splice(j, 0, x);
}

/* Opcional é exercício que só entra se sobrar tempo. A marca vale para o molde
   e para a sessão em andamento, senão concluir o treino a perderia. */
function alternarOpcional(workoutId, uid) {
  const w = getWorkout(workoutId);
  const molde = w && w.exercises.find((e) => e.uid === uid);
  const ativo = S.active && S.active.workoutId === workoutId && S.active.exercises.find((e) => e.uid === uid);
  const valor = !((ativo || molde || {}).opcional);
  [molde, ativo].forEach((e) => { if (e) e.opcional = valor; });
  haptic(); saveNow();
}

function removeEx(workoutId, uid) {
  const w = getWorkout(workoutId);
  if (w) w.exercises = w.exercises.filter((e) => e.uid !== uid);
  if (S.active && S.active.workoutId === workoutId) {
    S.active.exercises = S.active.exercises.filter((e) => e.uid !== uid);
  }
  saveNow();
}

function finishFlow(screen) {
  const a = S.active;
  if (!a) return;
  const feitas = a.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  if (!feitas) {
    confirmSheet('Encerrar sem séries?', 'Nenhuma série foi marcada como feita. O treino não será salvo no histórico.', 'Encerrar', () => {
      cancelSession(); REST = null; atualizarBarraDescanso(); ajustarTravaTela(); popScreen();
    });
    return;
  }
  const stats = sessionStats(a.exercises, activeElapsedMs() / 1000, S.settings.bodyweight);
  const box = h(`<div>
    <h3>Concluir ${esc(a.name)}?</h3>
    <p class="desc">${fmtClock(activeElapsedMs() / 1000)} • ${stats.sets} séries • ${stats.reps} repetições • ${fmtNum(stats.volume)} kg</p>
    <div class="sheet-actions">
      <button class="pill-btn grey" data-x="no">Voltar</button>
      <button class="pill-btn" data-x="yes">Concluir</button>
    </div></div>`);
  const r = openSheet(box, { center: true });
  box.querySelector('[data-x="no"]').addEventListener('click', r.close);
  box.querySelector('[data-x="yes"]').addEventListener('click', () => {
    r.close();
    salvarTreinoEAbrir();
  });
}

function salvarTreinoEAbrir(sozinho) {
  const s = finishSession();
  DIA_SEL = Date.now();
  REST = null;
  atualizarBarraDescanso();
  ajustarTravaTela();
  cloudEnviarEmSegundoPlano();
  setTimeout(() => {
    irParaAba('hoje');
    if (!s) return;
    /* encerrado por tempo não tem festa: a pessoa já foi embora faz horas */
    if (sozinho) { openSessionDetail(s.id); setTimeout(lembrarBackup, 900); } else telaResumo(s.id);
  }, 160);
}

/* Passou de 2h de cronômetro, ou de 2h na pausa: o treino é encerrado sozinho. Com séries feitas
   ele vai para o histórico (com a duração travada em 2h); sem nenhuma, some. */
function encerrarTreinoPorTempo() {
  const a = S.active;
  if (!a || !treinoEsquecido()) return false;
  const feitas = a.exercises.some((e) => e.sets.some((s) => s.done));
  if (!feitas) {
    cancelSession(); REST = null; atualizarBarraDescanso(); ajustarTravaTela();
    irParaAba('hoje');
    toast('Treino encerrado após 2h sem séries feitas');
    return true;
  }
  const dia = fmtDate(inicioDoTreino(a));
  salvarTreinoEAbrir(true);
  toast(dia === 'Hoje' ? 'Treino encerrado automaticamente após 2h' : 'Treino encerrado e salvo no dia dele: ' + dia);
  return true;
}

const fmtHora = (ts) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/* "Termina por volta de 19:40", e quanto antes acabaria sem os opcionais. */
function pintarPrevisao(raiz) {
  const alvo = raiz.querySelector('.previsao');
  if (!alvo) return;
  const p = previsaoTermino();
  const txt = !p ? '' : 'Termina por volta de ' + fmtHora(p.fim)
    + (p.semOpcionais ? ' · sem os opcionais, ' + fmtHora(p.semOpcionais) : '')
    + (p.passaDoLimite ? ' · passa de 2h' : '');
  if (alvo.textContent !== txt) alvo.textContent = txt;
  alvo.classList.toggle('limite', !!(p && p.passaDoLimite));
}

/* Muitos dias sem treinar: avisa que as sugestões vieram mais leves. */
function avisoPausa() {
  const dias = diasSemTreino();
  const corte = dias == null ? 0 : cortePorPausa(dias);
  if (!corte) return null;
  return h(`<div class="aviso-pausa">
    <svg viewBox="0 0 24 24" ${TRACO}><path d="${SETA_SUGESTAO.pausa}"/></svg>
    <div><b>${dias} dias desde o último treino</b><span>As sugestões de carga estão cerca de ${Math.round(corte * 100)}% mais leves para você voltar sem se machucar. Abra cada exercício para ver.</span></div>
  </div>`);
}

/* Marcar a última série do último exercício é o fim natural do treino. Os
   opcionais do fim não contam: terminado o último obrigatório, já pergunta, e
   pergunta de novo se a pessoa ficar e fizer os opcionais até o fim. */
function ofereceFinalizar(e, set) {
  const a = S.active;
  if (!a || !set.done) return;
  const obrigatorios = a.exercises.filter((x) => !x.opcional);
  const gatilhos = [obrigatorios[obrigatorios.length - 1], a.exercises[a.exercises.length - 1]];
  if (!gatilhos.some((x) => x && x.uid === e.uid && x.sets[x.sets.length - 1] === set)) return;
  setTimeout(() => finishFlow(), 250);
}

/* cronômetro global: atualiza cronômetro e descanso na tela visível */
function globalTick() {
  const sc = currentScreen();
  if (S.active && encerrarTreinoPorTempo()) return;
  if (!sc) return;

  if (S.active && S.active.running) {
    const txt = fmtClock(activeElapsedMs() / 1000);
    sc.el.querySelectorAll('.relogio').forEach((t) => { t.textContent = txt; });
    pintarPrevisao(sc.el);
  }

  if (REST) {
    if (REST.endsAt - Date.now() <= 0) {
      REST = null; beep(); haptic();
      toast('Descanso terminado');
    }
    atualizarBarraDescanso();
  }
}

/* A barra de descanso vive fora das telas, presa ao app.
   Antes ela era montada dentro de cada tela, e o relógio precisava reconstruir
   a tela para atualizar — o que, na biblioteca, destruía a busca em foco e
   fechava o teclado a cada segundo. Sendo global, ela só troca o próprio texto
   e acompanha o usuário para qualquer tela. */
function atualizarBarraDescanso() {
  let bar = APP.querySelector('.rest-bar');

  if (!REST) {
    if (bar) bar.remove();
    return;
  }

  const falta = Math.max(0, (REST.endsAt - Date.now()) / 1000);
  if (!bar) {
    bar = h(`<div class="rest-bar">
      <b></b>
      <span></span>
      <button data-act="mais">+30s</button>
      <button data-act="skip">Pular</button>
    </div>`);
    acts(bar, {
      mais: () => { if (REST) { REST.endsAt += 30000; haptic(); atualizarBarraDescanso(); } },
      skip: () => { REST = null; atualizarBarraDescanso(); },
    });
    APP.appendChild(bar);
  }
  setAccent(S.active ? S.active.color : contextAccent(), bar);
  bar.classList.toggle('baixa', stack.length > 1);
  bar.querySelector('b').textContent = fmtClock(falta);
  bar.querySelector('span').textContent = REST.label;   /* a barra sobrevive ao exercício que a criou */
}

/* =========================================================
   DETALHE DO EXERCÍCIO (séries)
   ========================================================= */

function openExercise(workoutId, uid, inSession) {
  pushScreen((el, screen) => {
    const w = getWorkout(workoutId);
    /* sai do estado, não do parâmetro: a sessão pode começar com a tela aberta */
    const live = !!(S.active && S.active.workoutId === workoutId);
    const src = live ? S.active.exercises : (w ? w.exercises : []);
    const e = src.find((x) => x.uid === uid);
    if (!w || !e) { popScreen(); return; }
    setAccent(w.color, el);
    const tituloEx = e.nome + (e.equip && e.equip !== 'Sem equipamento' ? ` (${e.equip})` : '');

    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('back')}</button>
      <div class="title${tituloEx.length > 22 ? ' long' : ''}">${esc(tituloEx)}</div>
      ${exThumbVivo(e.exId, e.grupo)}
    </div>`);
    acts(nav, { back: () => popScreen(), movimento: () => folhaMovimento(e.exId, e.nome, w.color) });
    el.appendChild(nav);
    bonecoVivo.mexer();

    const scroll = h('<div class="scroll"></div>');

    /* o que foi feito da última vez, série válida a série válida */
    const anterior = ultimaExecucao(e.exId);
    if (anterior) {
      const resumo = anterior.sets
        .map((x) => `${fmtWeight(x.peso)}×${x.reps}`).join('  ·  ');
      const barra = h(`<button class="prev-bar">
        <span><b>${esc(fmtDate(anterior.date))}</b> ${esc(resumo)}</span>
        <em>Usar</em>
      </button>`);
      barra.addEventListener('click', () => {
        let n = 0;
        const validas = e.sets.filter(ehValida);
        validas.forEach((alvo, k) => {
          const ref = anterior.sets[k];
          if (!ref) return;
          alvo.peso = ref.peso; alvo.reps = ref.reps; n += 1;
        });
        if (!n) { toast('Nenhuma série válida para preencher'); return; }
        haptic(); save(); screen.refresh();
        toast('Preenchido com o treino anterior');
      });
      scroll.appendChild(barra);
    }

    /* e o que tentar hoje. Com tudo feito a sugestão já não serve para nada */
    const sug = sugerirCarga(e);
    if (sug && !e.sets.filter(ehValida).every((st) => st.done)) {
      /* a sessão pode ter começado depois que esta tela foi montada */
      const atual = (S.active && S.active.workoutId === workoutId && S.active.exercises.find((x) => x.uid === uid)) || e;
      scroll.appendChild(cartaoSugestao(atual, sug, () => screen.refresh(),
        () => ajustarProgressao(e, w.color, () => screen.refresh())));
    }

    /* cabeçalho das colunas */
    scroll.appendChild(h(`<div class="sets-head">
      <div class="sp"></div><div class="h peso">Peso</div><div class="h reps">Reps</div><div class="h">Descanso</div><div class="sp-end"></div>
    </div>`));

    /* séries */
    let nValida = 0;
    const camposPeso = [];
    const ultimaFeita = e.sets.filter((x) => x.done && ehValida(x)).pop();
    e.sets.forEach((st, i) => {
      const tipo = tipoSet(st);
      const valida = tipo === 'v';
      if (valida) nValida += 1;
      /* referência: a n-ésima série válida do treino anterior */
      const ref = valida && anterior ? anterior.sets[nValida - 1] : null;
      const marca = valida ? String(nValida) : infoTipo(tipo).curto;

      const row = h(`<div class="set-row${st.done ? ' done' : ''}${valida ? '' : ' aux'}">
        <button class="check sm${st.done ? ' on' : ''}" data-act="done">${icon('check')}</button>
        <button class="set-tipo${valida ? '' : ' aux'}" data-act="tipo">${esc(marca)}</button>
        <div class="field campo-peso"><input type="number" inputmode="decimal" step="0.5" value="${st.peso || ''}" placeholder="${ref ? fmtWeight(ref.peso) : '0'}" data-f="peso"/><u>kg</u></div>
        <div class="field campo-reps"><input type="number" inputmode="numeric" value="${st.reps || ''}" placeholder="${ref ? ref.reps : '0'}" data-f="reps"/></div>
        <div class="field campo-desc"><input type="number" inputmode="decimal" step="0.5" value="${st.desc || ''}" placeholder="${S.settings.restDefault}" data-f="desc"/><u>m</u></div>
        <button class="kebab" data-act="menu">${icon('dots')}</button>
      </div>`);

      /* A sessão pode começar com a tela já aberta, e aí `st` passa a apontar
         para o molde do treino em vez da série da sessão. Resolver o alvo na
         hora da escrita evita reconstruir a tela — o que no iPhone fecharia e
         reabriria o teclado no meio da digitação. */
      camposPeso[i] = row.querySelector('[data-f="peso"]');

      const alvoEx = () => {
        const lista = (S.active && S.active.workoutId === workoutId) ? S.active.exercises : src;
        return lista.find((x) => x.uid === e.uid) || e;
      };
      const alvoSet = () => alvoEx().sets[i] || st;

      on(row, 'input[data-f]', 'change', (ev) => {
        const f = ev.target.dataset.f;
        const ex = alvoEx();
        const antes = f === 'peso' ? cargaNaTela(ex) : 0;
        alvoSet()[f] = Number(String(ev.target.value).replace(',', '.')) || 0;
        /* mexeu na carga de trabalho: a preparação acompanha */
        if (f === 'peso' && ehValida(alvoSet())) {
          const mudou = reajustarPreparacao(ex, antes);
          pintarPreparacao(camposPeso, mudou);
          avisarPreparacao(mudou);
        }
        save();
      });
      on(row, 'input[data-f]', 'focus', (ev) => {
        ev.target.select();
        const campo = ev.target.dataset.f;
        if (live || S.active || (campo !== 'peso' && campo !== 'reps')) return;
        /* nada é reconstruído aqui: o cursor e o teclado ficam onde estão, e
           o que for digitado já cai na sessão por causa de alvoSet() */
        iniciarAoAnotar(workoutId);
      });

      acts(row, {
        done: () => {
          if (!live && !S.active) iniciarAoAnotar(workoutId);
          const marcado = alvoSet();
          marcado.done = !marcado.done;
          if (!marcado.done) delete marcado.rir;
          haptic(); save();
          if (marcado.done) {
            if (valida) checarRecorde(e, marcado);
            if (S.active && marcado.desc > 0) {
              REST = { endsAt: Date.now() + Math.round(marcado.desc * 60) * 1000, label: e.nome };
              atualizarBarraDescanso();
            }
          }
          screen.refresh();
          if (marcado.done) ofereceFinalizar(alvoEx(), marcado);
        },
        tipo: () => escolherTipo(st, () => { save(); screen.refresh(); }),
        menu: () => actionSheet(valida ? 'Série ' + nValida : infoTipo(tipo).nome, [
          { label: 'Tipo da série', icon: 'repeat', onClick: () => escolherTipo(st, () => { save(); screen.refresh(); }) },
          { label: 'Duplicar série', icon: 'copy', onClick: () => { e.sets.splice(i + 1, 0, { ...st, done: false, rir: undefined }); save(); screen.refresh(); } },
          { label: 'Repetir da última vez', icon: 'upload', onClick: () => {
            if (!ref) { toast('Sem histórico para esta série'); return; }
            st.peso = ref.peso; st.reps = ref.reps; save(); screen.refresh();
          } },
          { label: 'Remover série', icon: 'trash', danger: true, onClick: () => { e.sets.splice(i, 1); save(); screen.refresh(); } },
        ]),
      });
      scroll.appendChild(row);
      const esforco = live && linhaEsforco(st, st === ultimaFeita, () => screen.refresh());
      if (esforco) scroll.appendChild(esforco);
    });

    /* adicionar série */
    const add = h(`<button class="add-row" style="width:100%">
      <span class="add-circle filled">+</span><span class="name" style="text-align:left">Adicionar Série</span></button>`);
    add.addEventListener('click', () => {
      const ult = e.sets[e.sets.length - 1];
      e.sets.push(ult
        ? { peso: ult.peso, reps: ult.reps, desc: ult.desc, tipo: tipoSet(ult), done: false }
        : { peso: 0, reps: 0, desc: S.settings.restDefault, tipo: 'v', done: false });
      save(); haptic(); screen.refresh();
    });
    scroll.appendChild(add);

    /* calculadora de aquecimento e feeder */
    const calc = h(`<button class="calc-abrir">
      ${iconO('alvo')}
      <span>Calcular preparação da série</span>
      ${icon('chev').replace('<svg', '<svg class="chev"')}
    </button>`);
    calc.addEventListener('click', () => calculadoraAquecimento(e, () => { save(); screen.refresh(); }, w.color));
    scroll.appendChild(calc);

    if (usaAnilha(e)) {
      const anilhas = h(`<button class="calc-abrir">
        ${iconO('haltere')}
        <span>Montar a carga com anilhas</span>
        ${icon('chev').replace('<svg', '<svg class="chev"')}
      </button>`);
      anilhas.addEventListener('click', () => folhaAnilhas(e, w.color));
      scroll.appendChild(anilhas);
    }

    /* na sessão, o caminho natural: daqui para o próximo que falta */
    if (live) scroll.appendChild(botaoProximo(workoutId, e));

    /* anotações */
    const notes = h(`<textarea class="notes" placeholder="Adicione anotações sobre o exercício...">${esc(e.notas || '')}</textarea>`);
    notes.addEventListener('input', () => { e.notas = notes.value; save(); });
    scroll.appendChild(notes);

    /* a curva fica no fim: quem está com o halter na mão veio anotar série */
    scroll.appendChild(h('<div class="section-title">Evolução</div>'));
    scroll.appendChild(graficoCarga(e.exId));

    el.appendChild(scroll);
  }, { name: 'exercise' });
}

/* Leva ao próximo exercício com série aberta, dando a volta na lista: quem
   pulou o segundo porque o aparelho estava ocupado volta a ele no fim. Sem mais
   nenhum, o botão vira a conclusão do treino. */
function botaoProximo(workoutId, e) {
  const exs = S.active.exercises;
  const i = exs.findIndex((x) => x.uid === e.uid);
  const prox = exs.slice(i + 1).concat(exs.slice(0, i)).find((x) => x.sets.some((s) => !s.done));
  const pronto = e.sets.length > 0 && e.sets.every((s) => s.done);
  const b = h(`<button class="pill-btn largo proximo${pronto ? '' : ' grey'}">
    <span>${prox ? 'Próximo: ' + esc(prox.nome) : 'Concluir treino'}</span>${prox ? icon('chev') : ''}</button>`);
  b.addEventListener('click', () => {
    haptic();
    if (!prox) { finishFlow(); return; }
    /* troca a tela em vez de empilhar: voltar leva à lista do treino */
    stack.pop().el.remove();
    openExercise(workoutId, prox.uid, true);
  });
  return b;
}

/* Folha para escolher o tipo da série. */
function escolherTipo(st, aoMudar) {
  const atual = tipoSet(st);
  const box = h('<div><h3>Tipo da série</h3></div>');
  let ov;
  SET_TIPOS.forEach((t) => {
    const b = h(`<button class="sheet-item">
      <span class="set-tipo${t.id === 'v' ? '' : ' aux'}" style="pointer-events:none">${esc(t.curto || '•')}</span>
      <span style="flex:1">${esc(t.nome)}<i style="display:block;font-style:normal;font-size:13px;color:var(--txt-3)">${esc(t.desc)}</i></span>
      ${t.id === atual ? icon('check').replace('<svg', '<svg style="fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"') : ''}
    </button>`);
    b.addEventListener('click', () => {
      st.tipo = t.id; haptic();
      ov.close();
      setTimeout(aoMudar, 120);
    });
    box.appendChild(b);
  });
  ov = openSheet(box);
}

/* Avisa na hora quando a série bate o melhor 1RM estimado do exercício. */
function checarRecorde(e, st) {
  const peso = Number(st.peso) || 0;
  const reps = Number(st.reps) || 0;
  if (peso <= 0 || reps <= 0) return;
  const anterior = melhorRM(e.exId);
  if (anterior <= 0) return;                 // sem histórico: nada a bater
  const agora = peso * (1 + reps / 30);
  if (agora <= anterior * 1.001) return;     // margem para erro de arredondamento
  toast('Recorde em ' + e.nome + ' — ' + fmtWeight(peso) + ' kg × ' + reps);
}

/* =========================================================
   BIBLIOTECA DE EXERCÍCIOS
   ========================================================= */

function openLibrary(workoutId, onDone, opts) {
  const o = opts || {};
  const substituindo = !!o.substituirUid;
  let query = '';
  let filtro = 'Todos';
  const escolhas = {};   // exId -> { equip, sets }

  pushScreen((el, screen) => {
    const w = getWorkout(workoutId);
    /* a biblioteca é catálogo, não treino: fica neutra */
    setAccent(contextAccent(), el);

    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('back')}</button>
      <div class="title${substituindo ? ' long' : ''}">${substituindo ? 'Substituir ' + esc(o.nomeAtual || 'exercício') : 'Adicionar Exercício'}</div>
      <button class="icon-btn" data-act="novo">${icon('plus')}</button>
    </div>`);
    acts(nav, {
      back: () => { if (onDone) onDone(); popScreen(); },
      novo: () => novoExercicio(screen),
    });
    el.appendChild(nav);

    /* busca */
    const search = h(`<div class="search">
      ${icon('search')}
      <input placeholder="Buscar exercício..." value="${esc(query)}"/>
      <button class="search-limpar${query ? '' : ' oculto'}" aria-label="Limpar busca">${icon('fechar')}</button>
    </div>`);
    const input = search.querySelector('input');
    const limpar = search.querySelector('.search-limpar');
    const sincronizar = () => limpar.classList.toggle('oculto', !input.value);
    input.addEventListener('input', () => {
      query = input.value;
      sincronizar();
      renderList();
    });
    limpar.addEventListener('click', () => {
      input.value = '';
      query = '';
      sincronizar();
      renderList();
      input.focus();
    });
    el.appendChild(search);

    /* filtros */
    const chips = h('<div class="chips"></div>');
    ['Todos', 'Meus Exercícios'].concat(GRUPOS).forEach((g) => {
      const c = h(`<button class="chip${filtro === g ? ' on' : ''}">${esc(g)}</button>`);
      c.addEventListener('click', () => { filtro = g; screen.refresh(); });
      chips.appendChild(c);
    });
    el.appendChild(chips);

    const scroll = h('<div class="scroll"><div class="exlist"></div></div>');
    el.appendChild(scroll);
    const list = scroll.querySelector('.exlist');

    function renderList() {
      const q = query.trim().toLowerCase()
        .normalize('NFD').replace(new RegExp('[\u0300-\u036f]', 'g'), '');
      let itens = allExercises();
      if (filtro === 'Meus Exercícios') itens = itens.filter((x) => x.custom);
      else if (filtro !== 'Todos') itens = itens.filter((x) => x.grupo === filtro);
      if (q) {
        itens = itens.filter((x) => x.nome.toLowerCase()
          .normalize('NFD').replace(new RegExp('[\u0300-\u036f]', 'g'), '').includes(q));
      }
      itens = itens.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

      list.innerHTML = '';
      if (!itens.length) {
        list.appendChild(h(`<div class="empty">${icon('search')}<b>Nada encontrado</b>Toque em + no topo para criar um exercício seu.</div>`));
        return;
      }
      itens.forEach((ex) => list.appendChild(libRow(ex)));
    }

    function libRow(ex) {
      const sel = escolhas[ex.id] || (escolhas[ex.id] = { equip: ex.equip, sets: 3 });
      const row = h(`<div class="exrow">
        <div class="exrow-top">
          ${exThumb(ex.id, ex.grupo)}
          <div class="exrow-name"><b>${esc(ex.nome)}</b><span>${esc(ex.grupo)}</span></div>
          <button class="add-circle" data-act="add">+</button>
        </div>
        <div class="exrow-opts${substituindo ? ' so-equip' : ''}">
          <div class="opt">
            <svg class="lead" viewBox="0 0 24 24">${ICONS.halter}</svg>
            <label>${esc(sel.equip)}</label>
            ${icon('caret')}
            <select data-f="equip">${equipsDe(ex).map((q) => `<option${q === sel.equip ? ' selected' : ''}>${esc(q)}</option>`).join('')}</select>
          </div>
          <div class="opt">
            <svg class="lead" viewBox="0 0 24 24">${I.repeat.replace(/<\/?svg[^>]*>/g, '')}</svg>
            <label>${sel.sets} séries</label>
            ${icon('caret')}
            <select data-f="sets">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}"${n === sel.sets ? ' selected' : ''}>${n} série${n > 1 ? 's' : ''}</option>`).join('')}</select>
          </div>
        </div>
      </div>`);

      on(row, 'select[data-f="equip"]', 'change', (ev) => {
        sel.equip = ev.target.value;
        row.querySelectorAll('.opt label')[0].textContent = sel.equip;
      });
      on(row, 'select[data-f="sets"]', 'change', (ev) => {
        sel.sets = Number(ev.target.value);
        row.querySelectorAll('.opt label')[1].textContent = sel.sets + ' séries';
      });

      acts(row, {
        add: (btn) => {
          if (substituindo) {
            substituirExercicio(workoutId, o.substituirUid, ex, sel.equip);
            haptic();
            if (onDone) onDone();
            popScreen();
            toast('Trocado para ' + ex.nome);
            return;
          }
          addExerciseToWorkout(workoutId, ex, sel.sets, sel.equip);
          if (S.active && S.active.workoutId === workoutId) {
            const w2 = getWorkout(workoutId);
            S.active.exercises.push(structuredClone(w2.exercises[w2.exercises.length - 1]));
            save();
          }
          haptic();
          btn.classList.add('filled');
          btn.textContent = '✓';
          setTimeout(() => { btn.classList.remove('filled'); btn.textContent = '+'; }, 900);
          toast(ex.nome + ' adicionado');
        },
      });
      return row;
    }

    renderList();
  }, { name: 'library' });
}

function grupoIcon(g) {
  const map = {
    'Peito': 'banco', 'Costas': 'costas', 'Pernas': 'perna', 'Glúteos': 'perna',
    'Panturrilha': 'perna', 'Ombros': 'halter', 'Bíceps': 'kettle', 'Tríceps': 'kettle',
    'Antebraço': 'kettle', 'Abdômen': 'alvo', 'Cardio': 'coracao',
  };
  return map[g] || 'halter';
}

function novoExercicio(screen) {
  const box = h(`<div>
    <h3>Novo exercício</h3>
    <input class="text-input" id="ne-nome" placeholder="Nome do exercício"/>
    <div style="display:flex;gap:12px;margin:0 20px 16px">
      <select class="text-input" id="ne-grupo" style="margin:0;flex:1;width:auto">${GRUPOS.map((g) => `<option>${esc(g)}</option>`).join('')}</select>
      <select class="text-input" id="ne-equip" style="margin:0;flex:1;width:auto">${EQUIPAMENTOS.map((q) => `<option>${esc(q)}</option>`).join('')}</select>
    </div>
    <div class="sheet-actions">
      <button class="pill-btn grey" data-x="no">Cancelar</button>
      <button class="pill-btn" data-x="yes">Criar</button>
    </div></div>`);
  const r = openSheet(box, { center: true });
  box.querySelector('[data-x="no"]').addEventListener('click', r.close);
  box.querySelector('[data-x="yes"]').addEventListener('click', () => {
    const nome = box.querySelector('#ne-nome').value.trim();
    if (!nome) { toast('Dê um nome ao exercício'); return; }
    addCustomExercise(nome, box.querySelector('#ne-grupo').value, box.querySelector('#ne-equip').value);
    r.close();
    setTimeout(() => { screen.refresh(); toast('Exercício criado'); }, 120);
  });
}

/* =========================================================
   DETALHE DE UM REGISTRO
   ========================================================= */

function openSessionDetail(id) {
  let editando = false;
  /* A correção mexe numa cópia: só o Salvar leva para o registro, e sair pela
     seta descarta. */
  let rascunho = null;
  let notaRascunho = '';

  pushScreen((el, screen) => {
    const s = S.sessions.find((x) => x.id === id);
    if (!s) { popScreen(); return; }
    setAccent(s.color, el);

    const nav = h(`<div class="nav">
      <button class="icon-btn stroke" data-act="back">${icon('back')}</button>
      <div class="title">${esc(s.name)}</div>
      ${editando
        ? `<button class="pill-btn sm" data-act="salvar">Salvar</button>`
        : `<button class="icon-btn" data-act="menu">${icon('dots')}</button>`}
    </div>`);
    acts(nav, {
      back: () => { if (editando) { editando = false; rascunho = null; screen.refresh(); } else popScreen(); },
      salvar: () => {
        s.exercises = rascunho.filter((e) => e.sets.length);
        if (notaRascunho.trim()) s.nota = notaRascunho.trim(); else delete s.nota;
        recalcSession(s); saveNow();
        editando = false; rascunho = null; screen.refresh();
        toast('Registro atualizado');
      },
      menu: () => actionSheet(s.name, [
        { label: 'Corrigir este registro', icon: 'pencil', onClick: () => { editando = true; rascunho = structuredClone(s.exercises); notaRascunho = s.nota || ''; screen.refresh(); } },
        { label: 'Compartilhar', icon: 'upload', onClick: () => compartilharTreino(s) },
        { label: 'Repetir este treino', icon: 'repeat', onClick: () => iniciarTreino(s.workoutId) },
        { label: 'Apagar registro', icon: 'trash', danger: true, onClick: () => confirmSheet('Apagar registro?', '', 'Apagar', () => { S.sessions = S.sessions.filter((x) => x.id !== id); saveNow(); popScreen(); }) },
      ]),
    });
    el.appendChild(nav);

    if (!editando) prepararImagem(s);
    const scroll = h('<div class="scroll"></div>');
    scroll.appendChild(h(`<div class="timer" data-static>${fmtClock(s.durationSec)}</div>`));
    scroll.appendChild(h(`<div class="hint" style="text-align:center;margin-top:-14px;padding-bottom:18px">${fmtDate(s.date)} • ${new Date(s.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>`));

    const box = h('<div class="rings"></div>');
    box.innerHTML =
      ring('Calorias', fmtNum(s.calorias), 1, '') +
      ring('Volume', fmtNum(s.volume), 1, 'kg') +
      ring('Séries', String(s.sets), 1, '') +
      ring('Repetições', String(s.reps), 1, '');
    scroll.appendChild(box);

    if (editando) {
      const nota = h(`<div class="nota-treino"><label for="nota-reg">Nota do treino</label>
        <textarea id="nota-reg" rows="2" placeholder="Como foi o treino?"></textarea></div>`);
      const campo = nota.querySelector('textarea');
      campo.value = notaRascunho;
      campo.addEventListener('input', () => { notaRascunho = campo.value; });
      scroll.appendChild(nota);
    } else if (s.nota) {
      scroll.appendChild(h(`<div class="nota-registro">${esc(s.nota)}</div>`));
    }

    /* comparação com o treino anterior do mesmo molde */
    const comp = editando ? null : compararComAnterior(s);
    if (comp) {
      const sinal = (n, sufixo) => (n > 0 ? '+' : '') + fmtWeight(n) + (sufixo || '');
      const classe = (n) => (n > 0 ? 'sobe' : (n < 0 ? 'desce' : 'igual'));
      const subiram = comp.porExercicio.filter((x) => x.delta > 0);
      const cairam = comp.porExercicio.filter((x) => x.delta < 0);

      const caixa = h(`<div class="card comparacao">
        <div class="comp-topo">Comparado com ${esc(fmtDate(comp.anterior.date))}</div>
        <div class="comp-linha">${[
          [comp.volume, ' kg de volume'],
          [comp.sets, ' séries'],
          [comp.reps, ' repetições'],
        ]
          .filter(([n]) => n !== 0)   /* zero não é informação, é ruído */
          .map(([n, rotulo]) => `<span class="${classe(n)}">${esc(sinal(n))}</span>${esc(rotulo)}`)
          .join(' · ') || 'Mesmos números do treino anterior'}</div>
        ${subiram.length ? `<div class="comp-ex sobe">↑ ${subiram.map((x) => esc(x.nome) + ' ' + sinal(x.delta, ' kg')).join(' · ')}</div>` : ''}
        ${cairam.length ? `<div class="comp-ex desce">↓ ${cairam.map((x) => esc(x.nome) + ' ' + sinal(x.delta, ' kg')).join(' · ')}</div>` : ''}
        ${!subiram.length && !cairam.length ? '<div class="comp-ex igual">Mesmas cargas do treino anterior</div>' : ''}
      </div>`);
      scroll.appendChild(caixa);
    }

    if (editando) {
      scroll.appendChild(h('<div class="hint" style="padding:0 16px 12px">Ajuste peso e repetições. As estatísticas são recalculadas ao salvar.</div>'));
    }

    (editando ? rascunho : s.exercises).forEach((e) => {
      scroll.appendChild(h(`<div class="section-title" style="color:var(--txt)">${esc(e.nome)}</div>`));
      let nv = 0;
      e.sets.forEach((st, i) => {
        const tipo = tipoSet(st);
        const valida = tipo === 'v';
        if (valida) nv += 1;
        const marca = valida ? String(nv) : infoTipo(tipo).curto;

        if (!editando) {
          scroll.appendChild(h(`<div class="ex-item${valida ? '' : ' aux'}" style="padding:10px 16px">
            <div class="set-tipo${valida ? '' : ' aux'}" style="pointer-events:none">${esc(marca)}</div>
            <div class="name">${fmtWeight(st.peso)} kg × ${st.reps}${st.rir != null ? `<small>${textoRir(st.rir)}</small>` : ''}</div>
            <div style="color:var(--txt-2);font-size:15px">${valida ? fmtWeight(st.peso * st.reps) + ' kg' : esc(infoTipo(tipo).nome)}</div>
          </div>`));
          return;
        }

        const row = h(`<div class="set-row${valida ? '' : ' aux'}">
          <button class="set-tipo${valida ? '' : ' aux'}" data-act="tipo">${esc(marca)}</button>
          <div class="field campo-peso"><input type="number" inputmode="decimal" step="0.5" value="${st.peso || ''}" placeholder="0" data-f="peso"/><u>kg</u></div>
          <div class="field campo-reps"><input type="number" inputmode="numeric" value="${st.reps || ''}" placeholder="0" data-f="reps"/></div>
          <button class="kebab" data-act="remover">${icon('trash')}</button>
        </div>`);
        /* Aqui é a correção de um registro já feito, e o ajuste automático da
           preparação **não** entra: corrigir o que ficou anotado errado tem de
           mudar exatamente o que se digita. Reescrever o aquecimento de um
           treino que já aconteceu seria inventar um peso que ninguém levantou. */
        on(row, 'input[data-f]', 'change', (ev) => {
          st[ev.target.dataset.f] = Number(String(ev.target.value).replace(',', '.')) || 0;
        });
        /* só seleciona: corrigir um registro não começa treino nenhum */
        on(row, 'input[data-f]', 'focus', (ev) => ev.target.select());
        acts(row, {
          tipo: () => escolherTipo(st, () => screen.refresh()),
          remover: () => { e.sets.splice(i, 1); screen.refresh(); },
        });
        scroll.appendChild(row);
      });
      if (e.notas && !editando) scroll.appendChild(h(`<div class="hint" style="padding:8px 16px 4px">${esc(e.notas)}</div>`));
    });

    el.appendChild(scroll);
  }, { name: 'session' });
}

/* =========================================================
   BOOT
   ========================================================= */

function boot() {
  aplicarTema(S.settings.tema);
  setAccent(corMarca());
  aplicarLateral();
  ajustarTravaTela();   /* treino retomado depois de fechar o app */
  replaceRoot(buildRoot, 'root');
  montarLateral();

  clearInterval(TICK);
  TICK = setInterval(globalTick, 1000);

  /* mantém o cronômetro coerente ao voltar do segundo plano */
  document.addEventListener('visibilitychange', () => {
    ajustarTravaTela();   /* o sistema solta a trava ao esconder o app */
    /* Sair do app é o momento certo de subir: o estado acabou de parar de
       mudar. Antes só o fim de um treino enviava, e mexer no
       plano ou nos treinos ficava sem backup nenhum. */
    /* Os dois momentos que importam: sair do app é quando o estado acabou de
       parar de mudar, e voltar para ele é quando o outro aparelho pode ter
       mexido enquanto isso. */
    if (document.hidden) sincronizarNuvem('saindo');
    if (!document.hidden) {
      const sc = currentScreen();
      if (sc) sc.refresh();
      sincronizarNuvem('voltando');
    }
  });

  /* evita zoom por duplo toque */
  let lastTouch = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouch < 300) e.preventDefault();
    lastTouch = now;
  }, { passive: false });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}

document.addEventListener('DOMContentLoaded', boot);
