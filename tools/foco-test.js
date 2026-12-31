/* Testa o recorte do app só para a academia: quatro abas, nenhum módulo antigo
   em tela, os dados antigos preservados e o caminho curto até a próxima série.
   Uso: node tools/foco-test.js [saida]   (GYM_URL opcional) */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, '..', '__shots');
const BASE = (process.env.GYM_URL || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9371;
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
  const tela = () => 'currentScreen().el';
  const ck = (cond, msg) => {
    console.log((cond ? '  ok    ' : '  FALHA ') + msg);
    if (!cond) bad.push('VERIFICAÇÃO: ' + msg);
  };

  await send('Page.navigate', { url: BASE + '/index.html' });
  await sleep(1500);
  await ev('localStorage.clear()');
  await send('Page.navigate', { url: BASE + '/index.html' });
  await sleep(1700);

  const recarregar = async () => {
    await send('Page.navigate', { url: BASE + '/index.html' }); await sleep(1500);
  };

  console.log('quatro abas:');
  ck(await ev("Array.from(currentScreen().el.querySelectorAll('.tabbar .tab span')).map(function (t) { return t.textContent; }).join()") === 'Hoje,Treinos,Evolução,Ajustes',
    'Hoje, Treinos, Evolução e Ajustes, e só');
  for (const aba of ['treinos', 'evolucao', 'ajustes', 'hoje']) {
    await ev(`currentScreen().el.querySelector('.tab[data-aba=${aba}]').click()`); await sleep(350);
    ck(await ev(`currentScreen().name === '${aba}' && stack.length === 1`), 'tocar em ' + aba + ' troca a raiz, sem empilhar');
  }
  ck(await ev("irParaAba('financeiro') === false && currentScreen().name === 'hoje'"), 'um módulo antigo não abre mais');
  const textos = await ev("ABAS.map(function (a) { irParaAba(a.id); return currentScreen().el.textContent; }).join(' ')");
  const sobrou = (textos.match(/hidrata|água|financeiro|tarefas|cronograma|cadernos|estudos/gi) || []);
  ck(!sobrou.length, 'nenhuma aba fala dos módulos que saíram' + (sobrou.length ? ' (' + sobrou.join() + ')' : ''));
  await ev("irParaAba('hoje')");
  await shot('fo1-vazio');

  console.log('\no que era dos módulos antigos continua guardado:');
  await ev(`(function () {
    var d = JSON.parse(exportJSON());
    d.version = 3;
    d.tarefas = [{ id: 't1', titulo: 'Prova' }];
    d.gastos = [{ id: 'g1', valor: 12.5 }];
    d.agua = { '2026-01-02': 1800 };
    d.settings.metaAgua = 3000;
    /* grava com o app parado, senão o que está na memória passa por cima */
    window.save = function () {}; window.saveNow = function () {};
    localStorage.setItem('gymnotion.v1', JSON.stringify(d));
  })()`);
  await recarregar();
  await ev("newWorkout().name = 'Push'; saveNow();");
  const intactos = "d.tarefas[0].titulo === 'Prova' && d.gastos[0].valor === 12.5 && d.agua['2026-01-02'] === 1800 && d.settings.metaAgua === 3000";
  ck(await ev(`(function () { var d = JSON.parse(localStorage.getItem('gymnotion.v1')); return ${intactos} && d.workouts.length === 1; })()`),
    'abrir e salvar não apaga tarefas, gastos nem água');
  ck(await ev(`(function () { var d = JSON.parse(exportJSON()); return ${intactos}; })()`), 'e eles saem no backup');
  await ev("window.__bk = exportJSON(); S.tarefas = []; S.gastos = []; importJSON(window.__bk); 'ok'");
  ck(await ev(`(function () { var d = S; return ${intactos}; })()`), 'e voltam ao restaurar');

  console.log('\numa versão antiga ainda abre:');
  await ev(`(function () {
    window.save = function () {}; window.saveNow = function () {};
    var d = JSON.parse(localStorage.getItem('gymnotion.v1'));
    d.version = 1;
    localStorage.setItem('gymnotion.v1', JSON.stringify(d));
  })()`);
  await recarregar();
  ck(await ev("S.workouts.length === 1 && S.workouts[0].name === 'Push' && currentScreen().name === 'hoje'"),
    'os treinos de um estado da versão 1 aparecem');

  console.log('\ndo toque à série:');
  await ev(`
    S.workouts = []; S.sessions = [];
    var w = newWorkout(); w.name = 'Push'; w.color = '#FF5A1E';
    addExerciseToWorkout(w.id, findExercise('ex_supino_reto'), 2);
    addExerciseToWorkout(w.id, findExercise('ex_puxada_frontal'), 1);
    w.exercises.forEach(function (e) { e.sets.forEach(function (x) { x.peso = 40; x.reps = 10; }); });
    saveNow(); irParaAba('hoje'); 'ok';
  `); await sleep(400);
  await ev("currentScreen().el.querySelector('.hero-acao').click()"); await sleep(600);
  ck(await ev("!!S.active && S.active.name === 'Push' && stack.length === 2"), 'um toque em Iniciar já abre a sessão');
  ck(await ev("currentScreen().el.textContent.includes('0 de 3 séries')"), 'que mostra o progresso do treino');
  await ev("openExercise(S.workouts[0].id, S.active.exercises[0].uid, true)"); await sleep(600);
  await ev("currentScreen().el.querySelector('.set-row [data-act=done]').click()"); await sleep(400);
  ck(await ev("!!document.querySelector('.rest-bar')"), 'marcar a série dispara o descanso');
  const antes = await ev('REST.endsAt');
  await ev("Array.from(document.querySelectorAll('.rest-bar button')).find(function (b) { return b.textContent.includes('30'); }).click()");
  ck(await ev('REST.endsAt') === antes + 30000, 'e o +30s estica o descanso em 30 segundos');
  ck(await ev("currentScreen().el.querySelector('.proximo').textContent.includes('Puxada')"), 'o botão do fim leva ao próximo exercício');
  await ev("currentScreen().el.querySelector('.proximo').click()"); await sleep(700);
  ck(await ev("currentScreen().el.querySelector('.nav').textContent.includes('Puxada')"), 'que abre no lugar do atual');
  ck(await ev('stack.length === 3'), 'sem empilhar uma tela por exercício');
  await shot('fo2-proximo');

  console.log('\ntrocar de aba no meio do treino:');
  await ev("irParaAba('evolucao')"); await sleep(400);
  ck(await ev("!!currentScreen().el.querySelector('.faixa-ativo')"), 'a faixa do treino em andamento acompanha');
  await ev("currentScreen().el.querySelector('.faixa-ativo').click()"); await sleep(600);
  ck(await ev("currentScreen().el.textContent.includes('1 de 3 séries')"), 'e tocar nela volta ao treino, com o progresso guardado');

  await ev(`var outro = newWorkout(); outro.name = 'Pull';
    addExerciseToWorkout(outro.id, findExercise('ex_puxada_frontal'), 1);
    irParaAba('treinos'); iniciarTreino(outro.id); 'ok'`); await sleep(500);
  ck(await ev("!!document.querySelector('.sheet') && S.active.name === 'Push'"),
    'iniciar outro treino pergunta antes de descartar o atual');
  await ev("document.querySelector('.sheet [data-x=no]').click()"); await sleep(400);

  console.log('\nvirada do dia:');
  await ev("cancelSession(); DIA_SEL = Date.now() - 86400000; DIA_VISTO = dayKey(DIA_SEL); irParaAba('hoje');"); await sleep(400);
  ck(await ev('dayKey(DIA_SEL) === dayKey(Date.now())'), 'app aberto desde ontem mostra hoje, não ontem');

  console.log('\nproblemas:', bad.length);
  bad.forEach((b) => console.log('  !', b));
  ws.close(); chrome.kill();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(2); });
