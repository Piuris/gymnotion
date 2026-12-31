/* Testa a sugestão de carga, o esforço da série, a conta das anilhas, o resumo
   do treino, o calendário e o mapa do corpo.
   Uso: node tools/progressao-test.js [saida]   (GYM_URL opcional) */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, '..', '__shots');
const BASE = (process.env.GYM_URL || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9374;
const PROFILE = path.join(os.tmpdir(), 'gymnotion-chrome');

const CHROME = [
  process.env.CHROME,
  '/opt/pw-browsers/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => p && fs.existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run',
    '--user-data-dir=' + PROFILE, '--remote-debugging-port=' + PORT,
    '--window-size=390,844', 'about:blank',
  ], { stdio: 'ignore' });

  let alvo = null;
  for (let i = 0; i < 40 && !alvo; i++) {
    await sleep(250);
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      alvo = lista.find((t) => t.type === 'page');
    } catch (e) { /* subindo */ }
  }
  if (!alvo) throw new Error('Chrome não respondeu ao CDP');

  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(); const bad = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      const p = pend.get(m.id); pend.delete(m.id);
      m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      bad.push('EXCEÇÃO: ' + ((d.exception && d.exception.description) || d.text));
    }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
      bad.push(m.params.type + ': ' + m.params.args.map((a) => a.description || a.value).join(' '));
    }
  };
  const send = (metodo, params) => new Promise((resolve, reject) => {
    const i = ++id; pend.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method: metodo, params: params || {} }));
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  /* Sem isso o documento fica sem foco no headless e .focus() muda o
     activeElement sem disparar o evento focus. */
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      bad.push('AVALIAÇÃO: ' + ((d.exception && d.exception.description) || d.text));
    }
    return r.result && r.result.value;
  };
  const shot = async (n) => {
    await sleep(450);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(data, 'base64'));
  };
  const ck = (cond, msg) => {
    console.log((cond ? '  ok    ' : '  FALHA ') + msg);
    if (!cond) bad.push('VERIFICAÇÃO: ' + msg);
  };
  const naTela = (sel) => `currentScreen().el.querySelector('${sel}')`;

  await send('Page.navigate', { url: BASE + '/index.html' });
  await sleep(1500);
  await ev('localStorage.clear()');
  await send('Page.reload'); await sleep(1200);

  /* um treino com o exercício já feito, com as séries dadas, há `dias` */
  await ev(`
    window.montar = function (exId, equip, vezes) {
      S = structuredClone(DEFAULT_STATE);
      var w = newWorkout(); w.name = 'Push'; w.color = '#A020F0';
      addExerciseToWorkout(w.id, findExercise(exId), 3, equip);
      vezes.forEach(function (sets, i) {
        startSession(w.id);
        S.active.inicio = Date.now() - (vezes.length - i) * 2 * 86400000;
        S.active.exercises[0].sets = sets.map(function (s) { return { peso: s[0], reps: s[1], rir: s[2], desc: 1, tipo: 'v', done: true }; });
        finishSession();
      });
      saveNow();
      return S.workouts[0].exercises[0];
    }; 0`);
  const sug = async (exId, equip, vezes) => JSON.parse(await ev(
    `(function () { var r = sugerirCarga(montar('${exId}', '${equip}', ${JSON.stringify(vezes)})); return JSON.stringify(r && { t: r.tipo, s: r.sets.map(function (x) { return [x.peso, x.reps]; }) }); })()`));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  console.log('sugestão de carga:');
  let r = await sug('ex_supino_reto', 'Barra', [[[60, 12], [60, 12], [60, 12]]]);
  ck(igual(r, { t: 'subir', s: [[62.5, 8], [62.5, 8], [62.5, 8]] }), 'topo da faixa em todas: sobe 2,5 kg na barra e volta para 8');
  r = await sug('ex_supino_reto', 'Halteres', [[[22, 12], [22, 12]]]);
  ck(igual(r, { t: 'subir', s: [[24, 8], [24, 8]] }), 'no halter o aumento é de 2 kg');
  r = await sug('ex_supino_reto', 'Barra', [[[60, 12], [60, 10], [60, 9]]]);
  ck(igual(r, { t: 'reps', s: [[60, 12], [60, 11], [60, 10]] }), 'faltando repetição: mesma carga, uma a mais onde falta');
  r = await sug('ex_supino_reto', 'Barra', [[[60, 9, 4], [60, 9, 3], [60, 9]]]);
  ck(r.t === 'subir' && igual(r.s[0], [62.5, 9]), 'sobrando 3 ou mais, sobe antes do topo e mantém as repetições');
  r = await sug('ex_supino_reto', 'Barra', [[[60, 9, 4], [60, 9], [60, 9]]]);
  ck(r.t === 'reps', 'uma série anotada em três não basta para subir');
  r = await sug('ex_supino_reto', 'Barra', [[[60, 6], [60, 5]]]);
  ck(r.t === 'reps', 'abaixo da faixa uma vez só: mantém');
  r = await sug('ex_supino_reto', 'Barra', [[[60, 6], [60, 5]], [[60, 7], [60, 5]]]);
  ck(igual(r, { t: 'baixar', s: [[57.5, 8], [57.5, 8]] }), 'abaixo da faixa duas vezes seguidas: baixa');
  r = await sug('ex_flexao_de_braco', 'Peso corporal', [[[0, 10], [0, 9]]]);
  ck(igual(r, { t: 'reps', s: [[0, 11], [0, 10]] }), 'sem carga, sugere repetição');
  ck(await sug('ex_esteira', 'Máquina', [[[0, 10]]]) === null, 'cardio não tem sugestão');
  ck(await sug('ex_supino_reto', 'Barra', []) === null, 'sem histórico também não');
  ck(await ev(`(function () { var e = montar('ex_supino_reto', 'Barra', [[[60, 12]]]); e.equip = 'Halteres'; return sugerirCarga(e) === null; })()`),
    'o que foi feito na barra não vira sugestão para halteres');
  ck(await ev(`(function () {
    var e = montar('ex_supino_reto', 'Barra', [[[60, 12]]]);
    definirProgressao(e, { min: 12, max: 15 }); definirProgressao(e, { passo: 5 });
    var a = sugerirCarga(e).tipo;
    definirProgressao(e, { min: 6, max: 10 });
    return a === 'reps' && sugerirCarga(e).sets[0].peso === 65;
  })()`), 'faixa e aumento escolhidos valem na conta');
  ck(await ev("Object.keys(DEFAULT_STATE.settings.progressao).length === 0"), 'e não vazam para o estado padrão');

  console.log('\nna tela do exercício:');
  await ev(`montar('ex_supino_reto', 'Barra', [[[60, 12], [60, 12], [60, 12]]]); popToRoot(); irParaAba('hoje');
    startSession(S.workouts[0].id); openExercise(S.workouts[0].id, S.active.exercises[0].uid, true);`);
  await sleep(600);
  ck(await ev(naTela('.sugestao b') + ".textContent === 'Suba para 62,5 kg'"), 'o cartão diz para quanto subir');
  await ev(naTela('.sug-usar') + '.click()'); await sleep(300);
  ck(await ev("S.active.exercises[0].sets.every(function (s) { return s.peso === 62.5 && s.reps === 8; })"), 'Usar preenche as séries');
  ck(await ev(naTela('.sug-usar') + '.disabled'), 'e o botão mostra que já foi aplicada');
  ck(await ev('!' + naTela('.esforco')), 'antes de marcar, nada pergunta o esforço');
  await ev(naTela('.set-row [data-act=done]') + '.click()'); await sleep(300);
  ck(await ev(naTela('.esforco') + ".querySelectorAll('button').length === 5"), 'marcou a série, aparece a pergunta');
  await shot('p1-exercicio');
  await ev(naTela('.esforco [data-n="2"]') + '.click()'); await sleep(300);
  ck(await ev("S.active.exercises[0].sets[0].rir === 2 && !" + naTela('.esforco') + " && " + naTela('.esforco-nota') + ".textContent === 'Sobraram 2'"),
    'respondida, a pergunta vira uma linha pequena');
  await ev(naTela('.set-row [data-act=done]') + '.click()'); await sleep(300);
  ck(await ev("S.active.exercises[0].sets[0].rir === undefined"), 'desmarcar a série apaga o esforço');
  await ev("S.settings.esforco = false; " + naTela('.set-row [data-act=done]') + '.click()'); await sleep(300);
  ck(await ev('!' + naTela('.esforco')), 'desligada nos Ajustes, não pergunta');

  console.log('\nanilhas:');
  const lado = async (alvo, tem) => JSON.parse(await ev(`JSON.stringify(montarLado(${alvo}, ${JSON.stringify(tem)}))`));
  const todas = [20, 15, 10, 5, 2.5, 1.25];
  ck(igual(await lado(30, todas), { lado: [20, 10], total: 30 }), '30 por lado: 20 + 10');
  ck(igual(await lado(30, [20, 15]), { lado: [15, 15], total: 30 }), 'sem a de 10, acha 15 + 15');
  ck(igual(await lado(21.25, todas), { lado: [20, 1.25], total: 21.25 }), 'fração não se perde');
  ck((await lado(27, todas)).total === 26.25, 'não dando exato, fica no mais perto por baixo');
  ck(igual(await lado(10, []), { lado: [], total: 0 }), 'sem anilha nenhuma não quebra');
  await ev("folhaAnilhas(S.active.exercises[0], '#A020F0')"); await sleep(400);
  ck(await ev("document.querySelector('.barra-lado b').textContent.includes('1 × 20 kg')"), '62,5 kg na barra de 20: 20 + 1,25 de cada lado');
  ck(await ev(`(function () {
    REST = { endsAt: Date.now() + 60000, label: 'x' }; atualizarBarraDescanso();
    var r = document.querySelector('.sheet-actions .pill-btn').getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('.sheet') !== null;
  })()`), 'a barra de descanso não cobre o botão da folha');
  await shot('p2-anilhas');
  await ev("document.querySelectorAll('.backdrop').forEach(function (b) { b.remove(); })");

  console.log('\nresumo do treino:');
  await ev("S.active.exercises[0].sets.forEach(function (s) { s.done = true; s.reps = 12; }); salvarTreinoEAbrir();");
  await sleep(900);
  ck(await ev("currentScreen().name === 'resumo' || !!" + naTela('.resumo-topo')), 'concluir abre o resumo');
  ck(await ev(naTela('.resumo-lista .recorde') + ".textContent === '62,5 kg × 12'"), 'com o recorde batido');
  ck(await ev("currentScreen().el.querySelectorAll('.corpo [data-grupo=\"Peito\"]').length === 1"), 'e o músculo trabalhado aceso');
  await shot('p3-resumo');
  await ev(naTela('[data-act=ver]') + '.click()'); await sleep(400);
  ck(await ev("!!" + naTela('.rings') + " && stack.length === 2"), 'Ver registro troca de tela sem empilhar');
  ck(await ev("recordesDoRegistro(S.sessions[S.sessions.length - 1]).length === 0"), 'a primeira vez de um exercício não é recorde');

  console.log('\ncalendário e mapa:');
  await ev(`(function () {
    var a = new Date(); var b = structuredClone(S.sessions[0]);
    b.id = 's_dois'; b.color = '#FF5A1E'; b.name = 'Pull'; b.exercises[0].grupo = 'Costas';
    b.exercises[0].sets = b.exercises[0].sets.concat(b.exercises[0].sets, b.exercises[0].sets, b.exercises[0].sets);
    S.sessions.unshift(b); saveNow(); popToRoot(); irParaAba('evolucao');
  })()`); await sleep(500);
  ck(await ev(naTela('.cal-dia.hoje') + ".style.background.includes('gradient')"), 'dois treinos no dia dividem a cor');
  await shot('p4-evolucao');
  await ev(naTela('.cal-dia.hoje') + '.click()'); await sleep(400);
  ck(await ev("document.querySelectorAll('.sheet-item').length === 2"), 'e o toque pergunta qual abrir');
  await ev("document.querySelectorAll('.backdrop').forEach(function (b) { b.remove(); })");
  ck(await ev(naTela('.calendario [data-act=prox]') + '.disabled'), 'não dá para passar do mês atual');
  const mesAtual = await ev(naTela('.cal-topo b') + '.textContent');
  await ev(naTela('.calendario [data-act=ant]') + '.click()'); await sleep(200);
  ck(await ev(naTela('.cal-topo b') + '.textContent') !== mesAtual && await ev('!' + naTela('.calendario [data-act=prox]') + '.disabled'), 'a seta volta um mês');
  const op = async (g) => Number(await ev(`${naTela('.bloco-corpo [data-grupo="' + g + '"]')}.getAttribute('fill-opacity')`));
  ck(await op('Costas') === 1 && await op('Peito') < 0.8, 'mais séries, cor mais forte');
  ck(await ev(naTela('.bloco-corpo [data-grupo="Costas"]') + ".getAttribute('fill') === '#FF5A1E'"), 'na cor do treino que trabalhou o músculo');
  ck(await ev(`(function () {
    var tem = CORPO.frente.concat(CORPO.costas).map(function (p) { return p[0]; });
    return EXERCISES.every(function (e) { return e.grupo === 'Cardio' || tem.indexOf(e.grupo) >= 0; });
  })()`), 'todo grupo do catálogo tem lugar no corpo');

  console.log('\nproblemas:', bad.length);
  bad.forEach((b) => console.log('  !', b));
  ws.close(); chrome.kill();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(2); });
