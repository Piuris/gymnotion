/* GymNotion — as contas por trás da sugestão de carga, das anilhas e dos
   recordes. Só cálculo: quem desenha é js/paineis.js e js/app.js. */

/* ---------- sugestão de carga ----------

   Progressão dupla, que é como quase todo treino de musculação sobe: há uma
   faixa de repetições; primeiro se ganha repetição com a mesma carga e, quando
   todas as séries chegam ao topo da faixa, a carga sobe e as repetições voltam
   para o começo.

   A faixa e o aumento são guardados por exercício **e aparelho**: 2,5 kg numa
   barra não são 2,5 kg num halter. */

const FAIXAS_REPS = [[4, 6], [6, 10], [8, 12], [12, 15], [15, 20]];
const PASSOS_CARGA = [1, 2, 2.5, 5, 10];
const GRUPOS_REPS_ALTAS = ['Panturrilha', 'Abdômen', 'Antebraço'];

/* nestes, a "repetição" é tempo ou distância: não há o que sugerir */
const SEM_SUGESTAO = ['ex_prancha', 'ex_prancha_lateral', 'ex_farmer_walk'];

const chaveProgressao = (e) => e.exId + '|' + (e.equip || '');

function passoAutomatico(equip, peso) {
  if (equip === 'Halteres' || equip === 'Kettlebell') return peso < 10 ? 1 : 2;
  if (equip === 'Máquina' || equip === 'Cabo') return peso < 40 ? 2.5 : 5;
  return 2.5;
}

/* `passo` nulo quer dizer automático: acompanha o aparelho e a carga. */
function progressaoDe(e) {
  const salvo = S.settings.progressao[chaveProgressao(e)] || {};
  const padrao = GRUPOS_REPS_ALTAS.includes(e.grupo) ? [12, 20] : [8, 12];
  return { min: salvo.min || padrao[0], max: salvo.max || padrao[1], passo: salvo.passo || null };
}

function definirProgressao(e, valor) {
  S.settings.progressao[chaveProgressao(e)] = Object.assign({}, S.settings.progressao[chaveProgressao(e)], valor);
  save();
}

/* As últimas `n` vezes do exercício **no mesmo aparelho**, só séries válidas
   com repetição anotada, da mais nova para a mais velha. */
function ultimasNoAparelho(e, n) {
  const out = [];
  for (const sess of S.sessions) {
    const x = sess.exercises.find((y) => y.exId === e.exId && (y.equip || '') === (e.equip || ''));
    const sets = x ? x.sets.filter((st) => ehValida(st) && Number(st.reps) > 0) : [];
    if (sets.length) out.push({ date: sess.date, sets });
    if (out.length === n) break;
  }
  return out;
}

const maiorPeso = (sets) => Math.max(0, ...sets.map((st) => Number(st.peso) || 0));

/* ---------- tempo parado ----------

   Força cai devagar, mas tendão e articulação desacostumam antes do músculo:
   voltar direto na carga de antes é como se costuma lesionar. Dez dias não
   mudam nada; daí em diante a sugestão começa mais leve, e quanto mais tempo
   parado, mais leve. */

const DIA_MS = 86400000;
const CORTES_PAUSA = [[43, 0.3], [21, 0.2], [11, 0.1]];   // a partir de N dias sem o exercício, tira tanto

const diasDesde = (ts) => Math.floor((Date.now() - ts) / DIA_MS);
const cortePorPausa = (dias) => (CORTES_PAUSA.find(([d]) => dias >= d) || [0, 0])[1];

/* Dias desde o último treino de qualquer coisa; nulo sem histórico. */
const diasSemTreino = () => (S.sessions.length ? diasDesde(S.sessions[0].date) : null);

/* Para baixo, no passo do aparelho, sem zerar uma carga que existia. */
const arredondarCarga = (v, passo) => Math.max(passo, Math.floor(v / passo + 1e-6) * passo);

const rmDe = (sets) => Math.max(0, ...sets.map((st) => (Number(st.peso) || 0) * (1 + (Number(st.reps) || 0) / 30)));

/* Três treinos sem passar a melhor marca de antes deles é estagnação. Uma
   semana leve no meio não conta como treino parado: depois dela, a carga
   precisa de três treinos normais para ser chamada de parada de novo. */
function estagnado(e) {
  const vezes = ultimasNoAparelho(e, 4);
  if (vezes.length < 4) return false;
  const [ref, ...recentes] = [vezes[3], vezes[0], vezes[1], vezes[2]];
  const topoRef = maiorPeso(ref.sets);
  if (!topoRef || recentes.some((v) => maiorPeso(v.sets) < topoRef * 0.95)) return false;
  return recentes.every((v) => rmDe(v.sets) <= rmDe(ref.sets) * 1.001);
}

/* Devolve { tipo, titulo, motivo, sets } ou null quando não há o que dizer. */
function sugerirCarga(e) {
  if (e.grupo === 'Cardio' || SEM_SUGESTAO.includes(e.exId)) return null;
  const [ultima, penultima] = ultimasNoAparelho(e, 2);
  if (!ultima) return null;

  const { min, max, passo: fixo } = progressaoDe(e);
  const sets = ultima.sets.map((st) => ({ peso: Number(st.peso) || 0, reps: Number(st.reps), rir: st.rir }));
  const topo = maiorPeso(sets);
  const passo = fixo || passoAutomatico(e.equip, topo);
  const kg = (v) => fmtWeight(v) + ' kg';

  /* tempo parado vem antes de tudo: é a única regra que existe para evitar lesão */
  const dias = diasDesde(ultima.date);
  const corte = cortePorPausa(dias);
  if (corte) {
    const pct = Math.round(corte * 100) + '%';
    const motivo = dias + ' dias sem este exercício';
    if (!topo) {
      return {
        tipo: 'pausa', titulo: 'Volte com menos repetições', motivo,
        detalhe: `Faça ${pct} menos repetições hoje. Se ficar fácil, o próximo treino já volta ao normal.`,
        sets: sets.map((st) => ({ peso: 0, reps: Math.max(1, Math.round(st.reps * (1 - corte))) })),
      };
    }
    const novos = sets.map((st) => ({ peso: st.peso ? arredondarCarga(st.peso * (1 - corte), passo) : 0, reps: st.reps }));
    return {
      tipo: 'pausa', titulo: 'Volte com ' + kg(maiorPeso(novos)), motivo,
      detalhe: `Comece ${pct} mais leve para tendões e articulações se readaptarem. Se sobrar fôlego, a carga volta a subir no próximo treino.`,
      sets: novos,
    };
  }

  const noTopo = sets.every((st) => st.reps >= max);
  const maisUma = sets.map((st) => ({ peso: st.peso, reps: st.reps < max ? st.reps + 1 : st.reps }));

  if (!topo) {
    return noTopo
      ? { tipo: 'reps', titulo: 'Já dá para colocar carga', motivo: `Você fez ${max} ou mais em todas`, sets: sets.map(({ reps }) => ({ peso: 0, reps })) }
      : { tipo: 'reps', titulo: 'Tente +1 rep em cada série', motivo: `Faixa de ${min} a ${max} repetições`, sets: maisUma };
  }

  /* Sobrar 3 ou mais em quase tudo é carga leve, mesmo sem chegar ao topo.
     Pede pelo menos metade das séries anotadas para não decidir por uma só. */
  const anotadas = sets.filter((st) => st.rir != null);
  const folgado = anotadas.length * 2 >= sets.length
    && anotadas.every((st) => st.rir >= 3) && sets.every((st) => st.reps >= min);

  if (noTopo || folgado) {
    return {
      tipo: 'subir',
      titulo: 'Suba para ' + kg(topo + passo),
      motivo: noTopo ? `Você fez ${max} ou mais em todas` : 'Sobravam 3 ou mais por série',
      sets: sets.map((st) => ({ peso: st.peso ? st.peso + passo : 0, reps: noTopo ? min : st.reps })),
    };
  }

  const falhou = (x) => Number(x.sets[0].reps) < min;
  if (penultima && falhou(ultima) && falhou(penultima)
    && maiorPeso(penultima.sets) === topo && topo - passo > 0) {
    return {
      tipo: 'baixar',
      titulo: 'Baixe para ' + kg(topo - passo),
      motivo: `2 treinos seguidos abaixo de ${min} reps`,
      sets: sets.map((st) => ({ peso: Math.max(0, st.peso - passo), reps: min })),
    };
  }

  if (estagnado(e)) {
    const leves = sets.map((st) => ({ peso: st.peso ? arredondarCarga(st.peso * 0.9, passo) : 0, reps: st.reps }));
    return {
      tipo: 'parado', titulo: 'Semana leve: ' + kg(maiorPeso(leves)), motivo: '3 treinos sem progresso',
      detalhe: 'Faça hoje 10% mais leve, com as mesmas repetições, e volte à carga de antes no próximo. Se continuar parado, troque a variação ou o aparelho.',
      sets: leves,
    };
  }

  return {
    tipo: 'reps',
    titulo: 'Mantenha ' + kg(topo) + ', +1 rep',
    motivo: `Com ${max} em todas, a carga sobe`,
    sets: maisUma,
  };
}

/* A sugestão da n-ésima série; séries a mais que da última vez repetem a última. */
const sugestaoDaSerie = (sug, n) => sug.sets[Math.min(n, sug.sets.length - 1)];

/* ---------- anilhas ---------- */

const ANILHAS = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1];
const BARRAS = [20, 15, 10, 0];
const USA_ANILHA = ['ex_leg_press', 'ex_leg_press_horizontal', 'ex_agachamento_hack', 'ex_remada_cavalinho', 'ex_panturrilha_no_leg_press'];

const usaAnilha = (e) => e.equip === 'Barra' || e.equip === 'Smith' || USA_ANILHA.includes(e.exId);
const barraPadrao = (equip) => (equip === 'Barra' ? 20 : 0);

/* Menor número de anilhas para chegar em `alvo` de um lado; não dando exato, o
   mais perto por baixo. Pegar sempre a maior que cabe falha com conjuntos
   incompletos: com 20 e 15, 30 viraria um 20 e nada mais.
   As contas são em quartos de quilo para não somar fração. */
function montarLado(alvo, tem) {
  const n = Math.max(0, Math.floor(alvo * 4 + 1e-6));
  const melhor = [0];
  const veio = [0];
  for (let i = 1; i <= n; i++) {
    melhor[i] = Infinity;
    tem.forEach((a) => {
      const q = a * 4;
      if (q <= i && melhor[i - q] + 1 < melhor[i]) { melhor[i] = melhor[i - q] + 1; veio[i] = q; }
    });
  }
  let i = n;
  while (i > 0 && melhor[i] === Infinity) i -= 1;
  const total = i / 4;
  const lado = [];
  while (i > 0) { lado.push(veio[i] / 4); i -= veio[i]; }
  return { lado: lado.sort((a, b) => b - a), total };
}

/* ---------- recordes de um treino ---------- */

/* Exercícios em que este registro bateu o melhor 1RM estimado de tudo o que
   veio antes dele. Sem histórico não há recorde: a primeira vez não bate nada. */
function recordesDoRegistro(sess) {
  const rm = (st) => (Number(st.peso) || 0) * (1 + (Number(st.reps) || 0) / 30);
  const validas = (e) => e.sets.filter((st) => ehValida(st) && Number(st.peso) > 0 && Number(st.reps) > 0);
  const antes = {};
  S.sessions.forEach((s) => {
    if (s.id === sess.id || s.date >= sess.date) return;
    s.exercises.forEach((e) => validas(e).forEach((st) => { antes[e.exId] = Math.max(antes[e.exId] || 0, rm(st)); }));
  });
  const out = new Map();
  sess.exercises.forEach((e) => validas(e).forEach((st) => {
    if (!antes[e.exId] || rm(st) <= antes[e.exId] * 1.001) return;
    const atual = out.get(e.exId);
    if (!atual || rm(st) > atual.rm) out.set(e.exId, { exId: e.exId, nome: e.nome, grupo: e.grupo, peso: Number(st.peso), reps: Number(st.reps), rm: rm(st) });
  }));
  return Array.from(out.values());
}
