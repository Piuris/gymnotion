/* Testa as cargas mais leves depois de tempo parado, a semana leve por
   estagnação, a previsão de término, a nota do treino e a imagem para
   compartilhar.
   Uso: node tools/inteligencia-test.js [saida]   (GYM_URL opcional) */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, '..', '__shots');
const BASE = (process.env.GYM_URL || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9381;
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
  const sugD = async (exId, equip, vezes, diasAtras) => JSON.parse(await ev(`(function () {
    var e = montar('${exId}', '${equip}', ${JSON.stringify(vezes)});
    var desloc = ${diasAtras} * 86400000 - 2 * 86400000;
    S.sessions.forEach(function (s) { s.date -= desloc; });
    var r = sugerirCarga(e); return JSON.stringify(r && { t: r.tipo, ti: r.titulo, m: r.motivo, d: r.detalhe, s: r.sets.map(function (x) { return [x.peso, x.reps]; }) }); })()`));
  console.log('tempo parado:');
  const s3 = [[60, 12], [60, 12], [60, 12]];
  let r = await sugD('ex_supino_reto', 'Barra', [s3], 9);
  ck(r.t === 'subir', '9 dias: segue a progressão normal (' + r.ti + ')');
  r = await sugD('ex_supino_reto', 'Barra', [s3], 14);
  ck(r.t === 'pausa' && r.s[0][0] === 52.5 && r.s[0][1] === 12, '14 dias: 10% mais leve, arredondado no passo (' + r.ti + ' / ' + r.m + ')');
  r = await sugD('ex_supino_reto', 'Barra', [s3], 25);
  ck(r.t === 'pausa' && r.s[0][0] === 47.5, '25 dias: 20% (' + r.ti + ')');
  r = await sugD('ex_supino_reto', 'Barra', [s3], 60);
  ck(r.t === 'pausa' && r.s[0][0] === 40, '60 dias: 30% (' + r.ti + ')');
  r = await sugD('ex_supino_reto', 'Halteres', [[[8, 10]]], 30);
  ck(r.t === 'pausa' && r.s[0][0] === 6, 'halter leve: passo de 1 kg (' + r.ti + ')');
  r = await sugD('ex_supino_reto', 'Halteres', [[[1, 10]]], 60);
  ck(r.s[0][0] === 1, 'carga mínima não vira zero');
  r = await sugD('ex_flexao_de_braco', 'Peso corporal', [[[0, 10], [0, 10]]], 30);
  ck(r.t === 'pausa' && r.s[0][1] === 8, 'sem carga: menos repetições (' + r.ti + ')');
  console.log('   detalhe:', r.d);

  console.log('estagnação:');
  const v = (p, reps) => [[p, reps], [p, reps], [p, reps]];
  r = await sugD('ex_supino_reto', 'Barra', [v(60, 10), v(60, 10), v(60, 9), v(60, 10)], 2);
  ck(r.t === 'parado' && r.s[0][0] === 52.5, '3 treinos sem passar a marca: semana leve 10% (' + r.ti + ')');
  console.log('   detalhe:', r.d);
  r = await sugD('ex_supino_reto', 'Barra', [v(60, 9), v(60, 10), v(60, 10), v(60, 11)], 2);
  ck(r.t === 'reps', 'progredindo: não acusa');
  r = await sugD('ex_supino_reto', 'Barra', [v(60, 10), v(60, 10), v(52.5, 10), v(60, 10)], 2);
  ck(r.t === 'reps', 'com uma semana leve no meio: não acusa de novo');
  r = await sugD('ex_supino_reto', 'Barra', [v(60, 10), v(60, 10), v(60, 10)], 2);
  ck(r.t === 'reps', 'só 3 registros: cedo para dizer');

  console.log('\nprevisão de término:');
  await ev(`montar('ex_supino_reto', 'Barra', []); var w = S.workouts[0];
    addExerciseToWorkout(w.id, findExercise('ex_crucifixo_reto'), 3, 'Halteres');
    w.exercises[1].opcional = true; saveNow(); popToRoot();
    startSession(w.id); S.active.inicio -= 9 * 60000; S.active.startedAt -= 9 * 60000;
    S.active.exercises[0].sets.forEach(function (s) { s.done = true; s.peso = 60; s.reps = 10; });
    openWorkout(w.id, 'session');`); await sleep(1400);
  const prev = await ev(naTela('.previsao') + '.textContent');
  console.log('   ', prev, ' / séries:', await ev("S.active.exercises.map(function(e){return e.sets.length}).join('+')"));
  const esperado = await ev("fmtHora(Date.now() + 3 * 3 * 60000)");
  ck(prev.startsWith('Termina por volta de ' + esperado) && prev.includes('sem os opcionais, ' + await ev("fmtHora(Date.now())")), 'ritmo de hoje (3 min por série) e horário sem opcionais');
  await ev(`S.active.inicio -= 100 * 60000; S.active.startedAt -= 100 * 60000`); await sleep(1300);
  ck(await ev(naTela('.previsao.limite') + ' !== null'), 'passa de 2h avisa');
  await ev(`S.active.inicio += 100 * 60000; S.active.startedAt += 100 * 60000`);

  console.log('\nnota do treino:');
  await ev(`var t = ${"currentScreen().el.querySelector('#nota-treino')"}; t.value = 'Dormi mal'; t.dispatchEvent(new Event('input'));`);
  ck(await ev("S.active.nota === 'Dormi mal'"), 'digitar grava na sessão');
  await shot('n1-sessao');
  await ev('var s = finishSession(); window.SID = s.id; telaResumo(s.id)'); await sleep(900);
  ck(await ev("S.sessions[0].nota === 'Dormi mal'"), 'vai para o registro');
  ck(await ev(naTela('[data-act=compartilhar]') + ' !== null'), 'resumo tem Compartilhar');
  await sleep(500);
  ck(await ev("IMAGENS.get(SID).blob && IMAGENS.get(SID).blob.size > 20000"), 'imagem pronta antes do toque');
  await shot('n2-resumo');
  const png = await ev("new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result.split(',')[1]); }; r.readAsDataURL(IMAGENS.get(SID).blob); })");
  fs.writeFileSync(path.join(OUT, 'n3-imagem.png'), Buffer.from(png, 'base64'));
  await ev('popToRoot(); openSessionDetail(SID)'); await sleep(700);
  ck(await ev(naTela('.nota-registro') + ".textContent === 'Dormi mal'"), 'registro mostra a nota');
  await ev(`openWorkout(S.workouts[0].id, 'view')`); await sleep(700);
  ck(await ev(naTela('.nota-anterior') + ".textContent.includes('Dormi mal')"), 'próximo treino lembra a nota');

  console.log('\naviso de pausa e cartão:');
  await ev(`popToRoot(); S.sessions.forEach(function (s) { s.date -= 20 * 86400000; }); saveNow(); openWorkout(S.workouts[0].id, 'view')`); await sleep(700);
  ck(await ev(naTela('.aviso-pausa') + ".textContent.includes('20 dias')"), 'treino avisa os dias parado');
  await shot('n4-aviso');
  await ev(`openExercise(S.workouts[0].id, S.workouts[0].exercises[0].uid, false)`); await sleep(700);
  ck(await ev(naTela('.sugestao.alerta .sug-detalhe') + ' !== null'), 'cartão do exercício explica');
  await shot('n5-cartao');

  console.log('\nproblemas:', bad.length); bad.forEach((b) => console.log('  !', b));
  ws.close(); chrome.kill(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(2); });
