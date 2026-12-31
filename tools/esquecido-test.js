/* Testa em que dia o treino conta: sempre no que ele começou, não importa quando
   o app volta a abrir.
   Uso: node tools/esquecido-test.js [saida]   (GYM_URL opcional) */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, '..', '__shots');
const BASE = (process.env.GYM_URL || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9372;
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

  const DIA = 86400000;
  await ev(`
    var w = newWorkout(); w.name = 'Push';
    addExerciseToWorkout(w.id, findExercise('ex_supino_reto'), 2);
    w.exercises[0].sets.forEach(function (x) { x.peso = 60; x.reps = 10; });
    saveNow(); 'ok';
  `);

  /* Começa um treino, recua o relógio dele e fecha o app: é o que o aparelho
     guarda quando o treino fica esquecido por esse tempo. */
  const esquecer = async (msAtras, { feitas = 1, pausado = false, antigo = false } = {}) => {
    await ev(`(function () {
      S.sessions = []; S.active = null;
      startSession(S.workouts[0].id);
      for (var i = 0; i < ${feitas}; i++) S.active.exercises[0].sets[i].done = true;
      if (${pausado}) pauseSession();
      S.active.inicio -= ${msAtras}; S.active.startedAt -= ${msAtras};
      if (S.active.pausadoEm) S.active.pausadoEm -= ${msAtras};
      if (${antigo}) delete S.active.inicio;
      saveNow();
      window.__inicio = Date.now() - ${msAtras};
      localStorage.setItem('__inicio', String(window.__inicio));
    })()`);
    await send('Page.navigate', { url: BASE + '/index.html' }); await sleep(2800);
  };
  const noDiaCerto = "S.sessions.length === 1 && dayKey(S.sessions[0].date) === dayKey(Number(localStorage.getItem('__inicio')))";

  console.log('esquecido aberto e reaberto um mês depois:');
  await esquecer(30 * DIA);
  ck(await ev('S.active === null'), 'o treino é encerrado ao abrir');
  ck(await ev(noDiaCerto), 'e conta no dia em que começou');
  ck(await ev('sessionsOn(Date.now()).length === 0'), 'sem nada no dia de hoje');
  ck(await ev('S.sessions[0].durationSec === 7200'), 'com a duração travada em 2h');
  await shot('es1-um-mes');

  console.log('\nvariações:');
  await esquecer(30 * DIA, { antigo: true });
  ck(await ev(noDiaCerto), 'sessão guardada por uma versão antiga do app também');
  await esquecer(30 * DIA, { feitas: 0 });
  ck(await ev('S.active === null && S.sessions.length === 0'), 'sem nenhuma série feita, some em vez de virar registro');
  await esquecer(30 * DIA, { pausado: true });
  ck(await ev('S.active === null'), 'pausado e esquecido também é encerrado');
  ck(await ev(noDiaCerto), 'no dia em que começou');
  ck(await ev('S.sessions[0].durationSec < 60'), 'contando só o tempo antes da pausa');

  console.log('\no que não pode mudar:');
  await esquecer(3600000);
  ck(await ev('!!S.active && S.sessions.length === 0'), 'reabrir depois de 1h continua o treino');

  await esquecer(3600000, { pausado: true });
  ck(await ev('!!S.active && S.sessions.length === 0'), 'uma pausa de 1h também não encerra');

  console.log('\nvirada da meia-noite:');
  const datas = await ev(`(function () {
    /* 23:30 de ontem, concluído 00:40 */
    var real = Date.now, base = new Date(); base.setHours(23, 30, 0, 0);
    var ini = base.getTime() - 86400000;
    S.active = null; S.sessions = [];
    try {
      Date.now = function () { return ini; };
      startSession(S.workouts[0].id);
      S.active.exercises[0].sets[0].done = true;
      Date.now = function () { return ini + 70 * 60000; };
      var s = finishSession();
      return dayKey(s.date) === dayKey(ini) && s.durationSec === 4200;
    } finally { Date.now = real; }
  })()`);
  ck(datas, 'começou 23:30 e terminou 00:40: conta no dia em que começou');

  console.log('\nproblemas:', bad.length);
  bad.forEach((b) => console.log('  !', b));
  ws.close(); chrome.kill();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(2); });
