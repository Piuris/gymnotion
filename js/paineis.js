/* GymNotion — telas e painéis de acompanhamento: sugestão de carga, esforço da
   série, montagem da barra, resumo do treino, calendário e mapa do corpo. */

/* ---------- sugestão de carga ---------- */

const SETA_SUGESTAO = {
  subir: 'M12 19V5M5.5 11.5L12 5l6.5 6.5',
  reps: 'M5 12h14M12 5v14',
  baixar: 'M12 5v14M5.5 12.5L12 19l6.5-6.5',
  pausa: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5V12l3 2',
  parado: 'M5 9h14M5 15h14',
};

function cartaoSugestao(e, sug, aoUsar, aoAjustar) {
  const pendentes = [];
  let n = 0;
  e.sets.forEach((st) => {
    if (!ehValida(st)) return;
    if (!st.done) pendentes.push({ st, alvo: sugestaoDaSerie(sug, n) });
    n += 1;
  });
  const pronto = pendentes.every((x) => Number(x.st.peso) === x.alvo.peso && Number(x.st.reps) === x.alvo.reps);

  /* pausa e estagnação explicam o porquê: são as que mandam fazer menos */
  const c = h(`<div class="sugestao${sug.detalhe ? ' alerta' : ''}">
    <div class="sug-linha">
      <svg viewBox="0 0 24 24" ${TRACO}><path d="${SETA_SUGESTAO[sug.tipo]}"/></svg>
      <button class="sug-txt" data-act="ajustar"><b>${esc(sug.titulo)}</b><span>${esc(sug.motivo)}</span></button>
      ${pendentes.length ? `<button class="sug-usar" data-act="usar"${pronto ? ' disabled' : ''}>${pronto ? 'Aplicada' : 'Usar'}</button>` : ''}
    </div>
    ${sug.detalhe ? `<p class="sug-detalhe">${esc(sug.detalhe)}</p>` : ''}
  </div>`);
  acts(c, {
    ajustar: aoAjustar,
    usar: () => {
      if (pronto) return;
      const antes = cargaNaTela(e);
      pendentes.forEach((x) => { x.st.peso = x.alvo.peso; x.st.reps = x.alvo.reps; });
      const mudou = reajustarPreparacao(e, antes);
      haptic(); save(); aoUsar();
      if (mudou.length) avisarPreparacao(mudou);
      else toast('Sugestão aplicada');
    },
  });
  return c;
}

/* Fileira de opções em que uma só fica acesa. */
function fileiraChips(opcoes, atual, aoEscolher) {
  const box = h('<div class="chips quebra"></div>');
  opcoes.forEach((o) => {
    const b = h(`<button class="chip">${esc(o.nome)}</button>`);
    b.classList.toggle('on', o.valor === atual);
    b.addEventListener('click', () => {
      box.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b));
      haptic(); aoEscolher(o.valor);
    });
    box.appendChild(b);
  });
  return box;
}

function ajustarProgressao(e, cor, aoMudar) {
  const p = progressaoDe(e);
  const box = h(`<div>
    <h3>Progressão</h3>
    <p class="desc">${esc(e.nome)}: quando todas as séries chegam ao topo da faixa, a sugestão é subir a carga.</p>
  </div>`);
  box.appendChild(h('<div class="folha-rot">Repetições</div>'));
  const faixas = FAIXAS_REPS.map((f) => f.join('-'));
  if (!faixas.includes(p.min + '-' + p.max)) faixas.push(p.min + '-' + p.max);
  box.appendChild(fileiraChips(faixas.map((f) => ({ nome: f.replace('-', ' a '), valor: f })), p.min + '-' + p.max, (v) => {
    const [min, max] = v.split('-').map(Number);
    definirProgressao(e, { min, max });
  }));
  box.appendChild(h('<div class="folha-rot">Aumento de carga</div>'));
  box.appendChild(fileiraChips(
    [{ nome: 'Automático', valor: null }].concat(PASSOS_CARGA.map((v) => ({ nome: fmtWeight(v) + ' kg', valor: v }))),
    p.passo, (passo) => definirProgressao(e, { passo })));
  const ok = h('<div class="sheet-actions" style="padding-top:18px"><button class="pill-btn">Pronto</button></div>');
  box.appendChild(ok);
  setAccent(cor, box);
  const ov = openSheet(box);
  ok.querySelector('button').addEventListener('click', () => { ov.close(); setTimeout(aoMudar, 120); });
}

/* ---------- esforço da série ----------
   Quantas repetições ainda sobravam. A pergunta aparece só na última série
   marcada e some ao ser respondida: responder é opcional, e uma fileira aberta
   em cada série viraria ruído. */

const ROTULO_RIR = ['nenhuma', '1', '2', '3', '4 ou mais'];
const textoRir = (rir) => (rir === 0 ? 'Até a falha' : (rir === 1 ? 'Sobrou 1' : 'Sobraram ' + ROTULO_RIR[rir]));

function linhaEsforco(st, ultimaFeita, aoMudar) {
  if (!S.settings.esforco || !st.done || !ehValida(st)) return null;
  const perguntar = () => {
    const box = h(`<div class="esforco"><span>Sobravam quantas?</span>${ROTULO_RIR.map((r, i) => `<button data-n="${i}"${st.rir === i ? ' class="on"' : ''}>${i === 4 ? '4+' : i}</button>`).join('')}</div>`);
    on(box, '[data-n]', 'click', (ev) => {
      const v = Number(ev.currentTarget.dataset.n);
      if (st.rir === v) delete st.rir; else st.rir = v;
      haptic(); save(); aoMudar();
    });
    return box;
  };
  if (st.rir == null) return ultimaFeita ? perguntar() : null;
  const nota = h(`<button class="esforco-nota">${textoRir(st.rir)}</button>`);
  nota.addEventListener('click', () => nota.replaceWith(perguntar()));
  return nota;
}

/* ---------- montar a barra ---------- */

const fmtAnilha = (v) => String(v).replace('.', ',');

function folhaAnilhas(e, cor) {
  const conf = S.settings.anilhas;
  const equip = e.equip || '';
  let barra = conf.barras[equip] == null ? barraPadrao(equip) : conf.barras[equip];

  const box = h(`<div>
    <h3>Montar a carga</h3>
    <div class="calc-peso">
      <span>Peso total</span>
      <div class="field"><input type="number" inputmode="decimal" step="0.5" value="${pesoDeTrabalho(e) || ''}" placeholder="0"/><u>kg</u></div>
    </div>
    <div class="barra-desenho"></div>
    <div class="barra-lado"></div>
  </div>`);
  const campo = box.querySelector('input');

  const desenhar = () => {
    const total = Number(String(campo.value).replace(',', '.')) || 0;
    const alvo = (total - barra) / 2;
    const { lado, total: porLado } = montarLado(alvo, conf.tem);
    box.querySelector('.barra-desenho').innerHTML = '<i class="eixo"></i>'
      + lado.map((a) => `<u style="height:${34 + Math.sqrt(a / 25) * 52}px;width:${9 + a * 0.36}px"></u>`).join('') + '<i class="ponta"></i>';

    const conta = [];
    lado.forEach((a) => {
      const u = conta[conta.length - 1];
      if (u && u.a === a) u.n += 1; else conta.push({ a, n: 1 });
    });
    const montado = barra + porLado * 2;
    let nota = '';
    if (total <= 0) nota = 'Informe o peso total.';
    else if (alvo < 0) nota = `A barra sozinha já pesa ${barra} kg.`;
    else if (montado < total - 0.001) nota = `Com estas anilhas dá para chegar a ${fmtAnilha(montado)} kg.`;
    box.querySelector('.barra-lado').innerHTML = `<b>${conta.length ? conta.map((x) => `${x.n} × ${fmtAnilha(x.a)} kg`).join(' &nbsp;+&nbsp; ') : (alvo === 0 && barra ? 'Só a barra' : '—')}</b>
      <span>${conta.length ? 'de cada lado' : ''}${nota ? (conta.length ? '. ' : '') + nota : ''}</span>`;
  };

  box.appendChild(h('<div class="folha-rot">Barra</div>'));
  box.appendChild(fileiraChips(BARRAS.map((v) => ({ nome: v ? v + ' kg' : 'Não contar', valor: v })), barra, (v) => {
    barra = v; conf.barras[equip] = v; save(); desenhar();
  }));

  box.appendChild(h('<div class="folha-rot">Anilhas que a academia tem</div>'));
  const chips = h('<div class="chips quebra"></div>');
  ANILHAS.forEach((a) => {
    const b = h(`<button class="chip${conf.tem.includes(a) ? ' on' : ''}">${fmtAnilha(a)}</button>`);
    b.addEventListener('click', () => {
      conf.tem = conf.tem.includes(a) ? conf.tem.filter((x) => x !== a) : conf.tem.concat(a);
      b.classList.toggle('on', conf.tem.includes(a));
      haptic(); save(); desenhar();
    });
    chips.appendChild(b);
  });
  box.appendChild(chips);
  const pe = h('<div class="sheet-actions" style="padding-top:16px"><button class="pill-btn">Pronto</button></div>');
  box.appendChild(pe);

  campo.addEventListener('input', desenhar);
  desenhar();
  setAccent(cor, box);
  const ov = openSheet(box);
  pe.querySelector('button').addEventListener('click', ov.close);
}

/* ---------- mapa do corpo ----------
   Frente e costas em blocos arredondados, um por músculo. A cor é a do treino
   que mais trabalhou aquele grupo; a força da cor é o volume. */

const CORPO = (() => {
  const r = (x, y, w, a, raio, giro) => `<rect x="${x}" y="${y}" width="${w}" height="${a}" rx="${raio}"${giro ? ` transform="rotate(${giro} ${x + w / 2} ${y})"` : ''}/>`;
  /* desenha um lado e espelha no outro, em volta de x = 60 */
  const par = (x, y, w, a, raio, giro) => r(x, y, w, a, raio, giro) + r(120 - x - w, y, w, a, raio, giro ? -giro : 0);
  const cabeca = '<circle cx="60" cy="16" r="11"/>';
  const ombros = par(28, 34, 15, 19, 7.5);
  const antebraco = par(20, 85, 10.5, 28, 5.2, 7);
  return {
    frente: [
      [null, cabeca],
      ['Ombros', ombros],
      ['Peito', par(45, 36, 14, 23, 6)],
      ['Abdômen', par(48, 62, 11, 9.5, 3.5) + par(48, 73.5, 11, 9.5, 3.5) + par(49, 85, 10, 11, 4)],
      ['Bíceps', par(25, 55, 12, 27, 6, 7)],
      ['Antebraço', antebraco],
      ['Pernas', par(42.5, 100, 16, 47, 8)],
      ['Panturrilha', par(45, 150, 12, 38, 6)],
    ],
    costas: [
      [null, cabeca],
      ['Ombros', ombros],
      ['Costas', '<path d="M50 36h9v46h-5q-4 0-5-4l-4-35q-.6-7 5-7zM70 36h-9v46h5q4 0 5-4l4-35q.6-7-5-7z"/>'],
      ['Tríceps', par(25, 55, 12, 27, 6, 7)],
      ['Antebraço', antebraco],
      ['Glúteos', par(43, 85, 16, 19, 8)],
      ['Pernas', par(42.5, 107, 16, 40, 8)],
      ['Panturrilha', par(45, 150, 12, 38, 6)],
    ],
  };
})();

/* `cheio` é quantas séries deixam a cor no máximo. */
function mapaCorpo(grupos, cheio) {
  const de = {};
  grupos.forEach((g) => { de[g.grupo] = g; });
  const lado = (partes, dx) => `<g transform="translate(${dx} 0)">${partes.map(([grupo, d]) => {
    const g = de[grupo];
    if (!g) return `<g class="vazio">${d}</g>`;
    return `<g data-grupo="${esc(grupo)}" fill="${g.cor}" fill-opacity="${(0.35 + 0.65 * Math.min(1, g.series / cheio)).toFixed(2)}">${d}</g>`;
  }).join('')}</g>`;
  const txt = grupos.map((g) => g.grupo + ' ' + g.series).join(', ');
  return `<svg class="corpo" viewBox="0 0 250 192" role="img" aria-label="Séries por músculo: ${esc(txt || 'nenhuma')}">${lado(CORPO.frente, 0)}${lado(CORPO.costas, 130)}</svg>`;
}

/* O mapa com a lista embaixo: a figura mostra o que ficou de fora, a lista dá
   o número exato. */
function blocoCorpo(porGrupo) {
  return h(`<div class="bloco bloco-corpo">
    ${mapaCorpo(porGrupo, SERIES_MIN)}
    <div class="grupos">${porGrupo.map((g) => {
    const nivel = g.series < SERIES_MIN ? 'baixo' : (g.series > SERIES_MAX ? 'alto' : 'ok');
    const rotulo = { baixo: 'abaixo da faixa', ok: 'na faixa', alto: 'acima da faixa' }[nivel];
    return `<div class="grupo-row"><i style="background:${g.cor}"></i>
        <div class="grupo-nome">${esc(g.grupo)}<small>${g.frequencia}× na semana</small></div>
        <div class="grupo-n ${nivel}" title="${rotulo}">${g.series}</div></div>`;
  }).join('')}</div>
  </div>`);
}

/* ---------- calendário ---------- */

let CAL_MES = null;   // primeiro dia do mês à mostra; nulo é o mês corrente

function blocoCalendario(aoMudar) {
  const hoje = new Date();
  const mes = CAL_MES || new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const ano = mes.getFullYear();
  const m = mes.getMonth();
  const corrente = ano === hoje.getFullYear() && m === hoje.getMonth();

  const doMes = {};
  let treinos = 0;
  S.sessions.forEach((s) => {
    const d = new Date(s.date);
    if (d.getFullYear() !== ano || d.getMonth() !== m) return;
    (doMes[d.getDate()] = doMes[d.getDate()] || []).unshift(s);   // do primeiro para o último do dia
    treinos += 1;
  });

  const dias = new Date(ano, m + 1, 0).getDate();
  const celulas = Array.from({ length: mes.getDay() }, () => '<span></span>');
  for (let d = 1; d <= dias; d++) {
    const lista = doMes[d];
    const ehHoje = corrente && d === hoje.getDate();
    if (!lista) {
      const futuro = new Date(ano, m, d) > hoje;
      celulas.push(`<span class="cal-dia${ehHoje ? ' hoje' : ''}${futuro ? ' futuro' : ''}">${d}</span>`);
      continue;
    }
    const cores = Array.from(new Set(lista.map((s) => s.color)));
    const fundo = cores.length === 1 ? cores[0]
      : `linear-gradient(135deg, ${cores.map((c, i) => `${c} ${(i / cores.length) * 100}% ${((i + 1) / cores.length) * 100}%`).join(', ')})`;
    celulas.push(`<button class="cal-dia treinou${ehHoje ? ' hoje' : ''}" data-d="${d}" aria-label="${d}: ${esc(lista.map((s) => s.name).join(', '))}"
      style="background:${fundo};color:${luminance(cores[0]) > 0.45 ? '#000' : '#fff'}">${d}</button>`);
  }

  const nome = mes.toLocaleDateString('pt-BR', { month: 'long' }) + (ano === hoje.getFullYear() ? '' : ' de ' + ano);
  const box = h(`<div class="bloco calendario">
    <div class="cal-topo">
      <div><b>${esc(nome.charAt(0).toUpperCase() + nome.slice(1))}</b><span>${treinos === 1 ? '1 treino' : treinos + ' treinos'}</span></div>
      <button class="icon-btn stroke" data-act="ant" aria-label="Mês anterior">${icon('back')}</button>
      <button class="icon-btn stroke vira" data-act="prox" aria-label="Próximo mês"${corrente ? ' disabled' : ''}>${icon('back')}</button>
    </div>
    <div class="cal-grade">${DIAS_CURTO.map((d) => `<i>${d}</i>`).join('')}${celulas.join('')}</div>
  </div>`);
  const mudar = (n) => { CAL_MES = new Date(ano, m + n, 1); haptic(); aoMudar(); };
  acts(box, { ant: () => mudar(-1), prox: () => { if (!corrente) mudar(1); } });
  on(box, '[data-d]', 'click', (ev) => {
    const lista = doMes[ev.currentTarget.dataset.d];
    haptic();
    if (lista.length === 1) { openSessionDetail(lista[0].id); return; }
    actionSheet(fmtDataLonga(lista[0].date), lista.map((s) => ({
      label: s.name, icon: 'chart', onClick: () => openSessionDetail(s.id),
    })));
  });
  return box;
}

/* ---------- compartilhar como imagem ----------

   Um cartão 4:5, o formato que o feed e o story aceitam sem cortar. A imagem é
   feita assim que a tela abre: no iPhone o compartilhamento só sai se for
   chamado no próprio toque, e esperar o desenho ali faria o sistema recusar. */

const IMAGENS = new Map();   // id do registro -> { blob, pronta }

function desenharCartaoTreino(s) {
  const W = 1080, H = 1350, M = 80;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const fonte = (peso, px) => `${peso} ${px}px -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif`;
  const caber = (txt, peso, px, minimo, largura) => {
    let t = txt;
    while (px > minimo) { c.font = fonte(peso, px); if (c.measureText(t).width <= largura) return t; px -= 4; }
    c.font = fonte(peso, minimo);
    while (t.length > 1 && c.measureText(t + '…').width > largura) t = t.slice(0, -1);
    return t === txt ? t : t + '…';
  };
  const caixa = (x, y, w, a, r) => { c.beginPath(); c.roundRect(x, y, w, a, r); c.fill(); };
  const cor = s.color || '#0A84FF';

  c.fillStyle = '#0B0B0D'; c.fillRect(0, 0, W, H);
  const brilho = c.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, 900);
  brilho.addColorStop(0, cor + '55'); brilho.addColorStop(1, cor + '00');
  c.fillStyle = brilho; c.fillRect(0, 0, W, H);

  c.textBaseline = 'alphabetic';
  c.fillStyle = cor; c.font = fonte(700, 34);
  c.fillText('TREINO CONCLUÍDO', M, 170);
  c.fillStyle = '#fff';
  c.fillText(caber(s.name, 800, 104, 60, W - 2 * M), M, 290);
  c.fillStyle = 'rgba(255,255,255,.6)'; c.font = fonte(500, 40);
  c.fillText(fmtDataLonga(s.date) + ' · ' + new Date(s.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), M, 356);

  const stats = [['Tempo', Math.round(s.durationSec / 60) + ' min'], ['Volume', Math.round(s.volume).toLocaleString('pt-BR') + ' kg'], ['Séries', String(s.sets)]];
  const gap = 24, bw = (W - 2 * M - gap * 2) / 3, by = 430, bh = 210;
  stats.forEach(([rot, val], i) => {
    const x = M + i * (bw + gap);
    c.fillStyle = 'rgba(255,255,255,.07)'; caixa(x, by, bw, bh, 36);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.font = fonte(600, 32);
    c.fillText(rot, x + 32, by + 66);
    c.fillStyle = '#fff';
    c.fillText(caber(val, 750, 64, 36, bw - 64), x + 32, by + 160);
  });

  const recordes = recordesDoRegistro(s);
  let y = 760;
  const linha = (esq, dir, destaque) => {
    c.fillStyle = destaque ? '#fff' : 'rgba(255,255,255,.82)';
    const dirTxt = dir || '';
    c.font = fonte(700, 38);
    const wd = dirTxt ? c.measureText(dirTxt).width : 0;
    c.fillText(caber(esq, 500, 40, 30, W - 2 * M - wd - 30), M, y);
    if (dirTxt) { c.fillStyle = destaque ? cor : 'rgba(255,255,255,.55)'; c.font = fonte(700, 38); c.fillText(dirTxt, W - M - wd, y); }
    y += 72;
  };
  c.fillStyle = 'rgba(255,255,255,.55)'; c.font = fonte(700, 32);
  if (recordes.length) {
    c.fillText(recordes.length === 1 ? 'NOVO RECORDE' : recordes.length + ' NOVOS RECORDES', M, y); y += 76;
    recordes.slice(0, 5).forEach((r) => linha(r.nome, fmtWeight(r.peso) + ' kg × ' + r.reps, true));
  } else {
    c.fillText('EXERCÍCIOS', M, y); y += 76;
    const exs = s.exercises.slice(0, 5);
    exs.forEach((e) => {
      const top = e.sets.filter(ehValida).reduce((m, st) => Math.max(m, Number(st.peso) || 0), 0);
      linha(e.nome, top ? fmtWeight(top) + ' kg' : e.sets.length + ' séries', false);
    });
    if (s.exercises.length > 5) { c.fillStyle = 'rgba(255,255,255,.45)'; c.font = fonte(500, 34); c.fillText('+' + (s.exercises.length - 5) + ' exercícios', M, y); }
  }

  c.fillStyle = cor; c.beginPath(); c.arc(M + 12, H - 92, 12, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; c.font = fonte(700, 36);
  c.fillText('GymNotion', M + 38, H - 79);
  return cv;
}

function prepararImagem(s) {
  const chave = s.id + '|' + s.volume + '|' + s.sets + '|' + s.name;
  let item = IMAGENS.get(s.id);
  if (item && item.chave === chave) return item;
  item = { chave, blob: null };
  item.pronta = new Promise((ok) => {
    try { desenharCartaoTreino(s).toBlob((b) => { item.blob = b; ok(b); }, 'image/png'); } catch (e) { ok(null); }
  });
  IMAGENS.set(s.id, item);
  return item;
}

function compartilharTreino(s) {
  const item = prepararImagem(s);
  const enviar = (blob) => {
    if (!blob) { toast('Não deu para gerar a imagem'); return; }
    const nome = 'treino-' + dayKey(s.date) + '.png';
    const arq = new File([blob], nome, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) {
      navigator.share({ files: [arq] }).catch(() => { /* fechou a folha */ });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Imagem salva');
  };
  if (item.blob) enviar(item.blob); else item.pronta.then(enviar);
}

/* ---------- resumo do treino ---------- */

const COMEMORA = [[32, 20], ['32 29 32 44', '20 10 20 25 32 29 44 25 44 10', '25 60 32 44 39 60'], '<path d="M4 10h56M10 3v14M54 3v14"/>'];

function telaResumo(id) {
  pushScreen((el) => {
    const s = S.sessions.find((x) => x.id === id);
    if (!s) { popScreen(); return; }
    setAccent(s.color, el);
    const comp = compararComAnterior(s);
    const recordes = recordesDoRegistro(s);
    const scroll = h('<div class="scroll resumo"></div>');

    scroll.appendChild(h(`<div class="resumo-topo">
      <div class="resumo-boneco">${desenharBoneco(COMEMORA)}</div>
      <h2>Treino concluído</h2>
      <p>${esc(s.name)} · ${esc(fmtDate(s.date))}</p>
      <button class="pill-btn grey sm resumo-compartilhar" data-act="compartilhar">${icon('upload')}<span>Compartilhar</span></button>
    </div>`));
    prepararImagem(s);
    acts(scroll, { compartilhar: () => compartilharTreino(s) });

    const dif = (n, sufixo) => (n ? (n > 0 ? '+' : '−') + fmtNum(Math.abs(n)) + sufixo : 'igual ao último');
    const min = Math.round(s.durationSec / 60);
    scroll.appendChild(h(`<div class="stats">
      ${cartaoStat('Tempo', min + ' min', comp ? dif(min - Math.round(comp.anterior.durationSec / 60), ' min') : 'de treino')}
      ${cartaoStat('Volume', fmtNum(s.volume), comp ? dif(comp.volume, ' kg') : 'kg levantados')}
      ${cartaoStat('Séries', String(s.sets), comp ? dif(comp.sets, Math.abs(comp.sets) === 1 ? ' série' : ' séries') : 'válidas')}
    </div>`));
    if (comp) scroll.appendChild(h(`<div class="hint resumo-nota">Comparado com o ${esc(s.name)} de ${esc(fmtDate(comp.anterior.date).toLowerCase())}</div>`));

    if (recordes.length) {
      scroll.appendChild(h(`<div class="section-title">${recordes.length === 1 ? 'Novo recorde' : recordes.length + ' novos recordes'}</div>`));
      const caixa = h('<div class="bloco resumo-lista"></div>');
      recordes.forEach((r) => caixa.appendChild(h(`<div class="ex-item">
        ${exThumb(r.exId, r.grupo, 'round')}
        <div class="name">${esc(r.nome)}</div>
        <div class="recorde">${fmtWeight(r.peso)} kg × ${r.reps}</div>
      </div>`)));
      scroll.appendChild(caixa);
    }

    /* cargas que mudaram e não foram recorde: o recorde já disse tudo */
    const jaDito = recordes.map((r) => r.nome);
    const mudaram = comp ? comp.porExercicio.filter((x) => x.delta && !jaDito.includes(x.nome)) : [];
    if (mudaram.length) {
      scroll.appendChild(h('<div class="section-title">Cargas que mudaram</div>'));
      scroll.appendChild(h(`<div class="bloco resumo-lista">${mudaram.map((x) => `<div class="ex-item">
        <div class="name">${esc(x.nome)}<small>${fmtWeight(x.antes)} kg → ${fmtWeight(x.agora)} kg</small></div>
        <div class="${x.delta > 0 ? 'sobe' : 'desce'}">${x.delta > 0 ? '+' : '−'}${fmtWeight(Math.abs(x.delta))} kg</div>
      </div>`).join('')}</div>`));
    }

    const grupos = gruposDoRegistro(s);
    if (grupos.length) {
      scroll.appendChild(h('<div class="section-title">Músculos trabalhados</div>'));
      scroll.appendChild(h(`<div class="bloco bloco-corpo">${mapaCorpo(grupos, Math.max(...grupos.map((g) => g.series)))}
        <div class="corpo-leg">${grupos.map((g) => `${esc(g.grupo)} <b>${g.series}</b>`).join(' &nbsp;·&nbsp; ')}</div></div>`));
    }

    const feitos = treinosNaSemana(inicioDaSemana(s.date));
    const meta = metaSemanal();
    scroll.appendChild(h('<div class="section-title">Meta da semana</div>'));
    scroll.appendChild(h(`<div class="bloco resumo-meta">
      <div class="meta-linha">${feitos >= meta ? 'Meta batida' : `${feitos} de ${meta}`}</div>
      <div class="progress mini"><i style="width:${Math.min(100, (feitos / meta) * 100)}%"></i></div>
    </div>`));
    el.appendChild(scroll);

    const pe = h(`<div class="foot-actions">
      <button class="pill-btn grey" data-act="ver">Ver registro</button>
      <button class="pill-btn" data-act="ok">Pronto</button>
    </div>`);
    acts(pe, {
      /* o aviso de backup espera a saída, para não tampar o resumo */
      ok: () => { popScreen(); setTimeout(lembrarBackup, 500); },
      ver: () => { stack.pop().el.remove(); openSessionDetail(id); setTimeout(lembrarBackup, 900); },
    });
    el.appendChild(pe);
  }, { name: 'resumo' });
}
