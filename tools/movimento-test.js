/* Testa o movimento dos bonequinhos: as duas poses, os quadros do meio e a tela.
   Uso: node tools/movimento-test.js [saida]   (GYM_URL opcional) */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, '..', '__shots');
const BASE = (process.env.GYM_URL || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9377;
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

  console.log('as duas poses:');
  const lista = async (corpo) => ev(`EXERCISES.map(function (e) { return e.id.slice(3); }).filter(function (k) { ${corpo} }).join(', ')`);
  const nenhum = (r, o) => ck(r === '', o + (r ? ': ' + r : ''));
  nenhum(await lista('return !MOVIMENTOS[k];'), 'todo exercício tem movimento');
  nenhum(await ev("Object.keys(MOVIMENTOS).concat(Object.keys(RITMO), Array.from(EM_LINHA), Array.from(DE_FRENTE)).filter(function (k) { return !BONECOS[k]; }).join(', ')"),
    'e nenhum movimento sobra sem desenho');
  nenhum(await lista(`var p = bonecoVivo.poses(k);
    return p.ap1.length !== p.ap2.length || p.A.some(function (a, i) { return a.length !== p.B[i].length; });`),
    'as duas poses têm os mesmos pontos e as mesmas peças');
  nenhum(await lista(`var p = bonecoVivo.poses(k);
    return JSON.stringify(bonecoVivo.quadro(p, 0)) === JSON.stringify(bonecoVivo.quadro(p, 1));`), 'e são diferentes entre si');

  console.log('\nno meio do caminho:');
  nenhum(await ev(`(function () {
    var caixa = document.createElement('div'); document.body.appendChild(caixa);
    var fora = Object.keys(MOVIMENTOS).filter(function (k) {
      caixa.innerHTML = bonecoVivo(k);
      var svg = caixa.firstChild, v = svg.viewBox.baseVal;
      for (var q = 0; q <= 10; q += 1) {
        bonecoVivo.pintar(svg, q / 10);
        var ruim = Array.from(svg.querySelectorAll('path,circle')).some(function (e) {
          if (/NaN|undefined/.test(e.outerHTML)) return true;
          var c = e.cloneNode(false); e.parentNode.appendChild(c);
          var b = c.getBBox(); c.remove();
          return b.x < v.x || b.y < v.y || b.x + b.width > v.x + v.width || b.y + b.height > v.y + v.height;
        });
        if (ruim) return true;
      }
      return false;
    });
    caixa.remove(); return fora.join(', ');
  })()`), 'nenhum quadro passa da borda');
  nenhum(await lista(`if (DE_FRENTE.has(k)) return false;
    var p = bonecoVivo.poses(k);
    var medir = function (n) {
      return bonecoVivo.quadro(p, n).linhas.reduce(function (r, d) {
        var c = d.slice(1).split('L').map(function (x) { return x.split(' ').map(Number); });
        for (var i = 1; i < c.length; i += 1) r.push(Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
        return r;
      }, []);
    };
    var a = medir(0), m = medir(0.5), b = medir(1);
    return m.some(function (x, i) { return x < Math.min(a[i], b[i]) * 0.6; });`), 'braço e perna não encolhem');
  const mao = await ev(`(function () {
    var p = bonecoVivo.poses('barra_fixa');
    return [0, 0.3, 0.7, 1].map(function (k) { var l = bonecoVivo.quadro(p, k).linhas[1]; return l.slice(1).split('L')[0] + '|' + l.split('L').pop(); }).join('/');
  })()`);
  ck(new Set(mao.split('/')).size === 1, 'na barra fixa a mão não solta da barra (' + mao.split('/')[0] + ')');

  console.log('\nna tela:');
  await ev(`(function () {
    var w = newWorkout(); w.name = 'Pull'; w.color = '#A020F0';
    addExerciseToWorkout(w.id, findExercise('ex_rosca_direta'), 3, 'Barra');
    addExerciseToWorkout(w.id, findExercise('ex_crucifixo_invertido'), 3, 'Halteres');
    saveNow(); openWorkout(w.id);
  })()`); await sleep(600);
  ck(await ev("!!" + naTela('.boneco') + " && !" + naTela('.boneco.vivo')), 'na lista do treino o boneco fica parado');
  await ev("openExercise(S.workouts[0].id, S.workouts[0].exercises[0].uid)"); await sleep(600);
  const onde = () => ev(naTela('.nav .boneco .ap circle') + '.cy.baseVal.value');
  /* várias medidas: o movimento vai e volta, e duas podem cair na mesma altura */
  const curso = async () => {
    const v = [];
    for (let i = 0; i < 5; i += 1) { v.push(await onde()); await sleep(230); }
    return v;
  };
  const anda = (v) => Math.max(...v) - Math.min(...v) > 3;
  const diz = (v) => ' (' + v.map((x) => x.toFixed(0)).join(' ') + ')';
  const v1 = await curso();
  ck(anda(v1), 'na tela do exercício ele se mexe' + diz(v1));
  await ev('currentScreen().refresh()'); await sleep(200);
  const v2 = await curso();
  ck(anda(v2), 'e continua se mexendo quando a tela é refeita' + diz(v2));
  await ev(naTela('.nav [data-act=movimento]') + '.click()'); await sleep(700);
  ck(await ev("document.querySelector('.sheet .mov-quadro .vivo').getBoundingClientRect().width > 200"), 'o toque abre ele grande');
  const v3 = await ev(`(async function () {
    var c = document.querySelector('.mov-quadro .ap circle'), v = [];
    for (var i = 0; i < 5; i += 1) { v.push(c.cy.baseVal.value); await new Promise(function (r) { setTimeout(r, 230); }); }
    return JSON.stringify(v);
  })()`);
  ck(anda(JSON.parse(v3)), 'e grande também se mexe' + diz(JSON.parse(v3)));
  await shot('m1-movimento');
  await ev("document.querySelector('.sheet .pill-btn').click()"); await sleep(400);
  ck(await ev("!document.querySelector('.sheet')"), 'e Pronto fecha');
  await ev('popToRoot()'); await sleep(200);
  ck(await ev(`(async function () {
    var n = 0, raf = window.requestAnimationFrame;
    window.requestAnimationFrame = function (f) { n += 1; return raf.call(window, f); };
    await new Promise(function (r) { setTimeout(r, 300); });
    window.requestAnimationFrame = raf;
    return n === 0 && !document.querySelector('.boneco.vivo');
  })()`), 'fora da tela do exercício o relógio para, sem gastar bateria');
  ck(await ev("!exThumbVivo('my_1', 'Peito').includes('button')"), 'exercício criado por você não tem movimento para abrir');
  ck(await ev("bonecoSvg('crucifixo_invertido').includes('seta') && !bonecoVivo('crucifixo_invertido').includes('seta')"),
    'a seta só aparece no desenho parado');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  ck(await ev("!bonecoVivo('rosca_direta').includes('vivo')"), 'com "reduzir movimento" ligado no aparelho, fica parado');

  console.log('\nproblemas:', bad.length);
  bad.forEach((b) => console.log('  !', b));
  ws.close(); chrome.kill();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(2); });
