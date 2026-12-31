/* GymNotion — o movimento dos bonequinhos.

   Cada exercício tem aqui a segunda pose; a primeira é o desenho de
   js/bonecos.js. O boneco vai de uma à outra e volta:

     slug: [cabeça, [linhas do corpo], aparelho, [dx, dy, folga]]

   0 no lugar de qualquer parte quer dizer "igual à primeira pose". O último
   item é opcional: troca o enquadramento quando a segunda pose não cabe no da
   primeira, e a folga aumenta o quadro (quem agacha precisa de altura para
   ficar de pé).

   Uma linha tem de ter os mesmos pontos nas duas poses; só um braço ou perna
   reto, de dois pontos, pode dobrar e virar três. O aparelho tem de ter as
   mesmas peças, na mesma ordem. */

const MOVIMENTOS = (() => {
  const { t, anilha, rolo, hd, hp } = PECAS;
  const banco = t('M14 43h28M19 43v13M37 43v13');

  return {
    /* ---- peito ---- */
    supino_reto: [0, [0, '22 35 30 33 24 27'], banco + anilha(24, 23)],
    supino_inclinado: [0, [0, '20 32 29 33 25 24'], t('M10 30L25 50h14M31 50v8') + anilha(26, 21)],
    supino_declinado: [0, [0, '20 39 29 38 23 31'], t('M15 50L41 36M28 43v15') + anilha(23, 27)],
    supino_fechado: [0, [0, '22 35 25.5 23 22 11'], banco + anilha(22, 7.5)],
    crucifixo_reto: [0, [0, '25 20 20 34 32 42 44 34 39 20', 0], hd(24.5, 16) + hd(39.5, 16) + t('M27 54h10M32 54v6')],
    crucifixo_inclinado: [0, [0, '25 10 20 22 32 29 44 22 39 10', 0], hd(24.5, 6) + hd(39.5, 6) + t('M24 40V11q0-3 3-3h10q3 0 3 3v29M27 52h10M32 52v7')],
    crossover: [0, [0, 0, '29 39 23 29 32 22 41 29 35 39'], t('M6 6v52M58 6v52M6 8L29 39M58 8L35 39')],
    crossover_baixo: [0, [0, 0, '14 36 21.5 29 32 22 42.5 29 50 36'], t('M6 6v52M58 6v52M6 56L14 36M58 56L50 36')],
    pullover: [0, [0, '27 35 27 20 25 9'], t('M20 43h27M25 43v13M42 43v13') + hp(25, 7), [4, 1]],
    flexao_de_braco: [[9, 43], ['18 46 55 51', '19 46 28 44 20 53'], 0],
    flexao_inclinada: [[9, 26], ['17 32 53 54', '18 32 24 36 18 38'], 0],
    flexao_diamante: [[13, 28], ['21 32 55 52', '22 33 30 41 22 53'], 0],
    mergulho: [[39, 7], ['33 15 25 32 37 38 29 50', '33 15 24 25 25 37'], 0, [-1, 0]],

    /* ---- costas ---- */
    puxada_frontal: [0, [0, '17 22 22 36 32 27 42 36 47 22', 0], t('M32 3v17M10 23l5-3h34l5 3M27 50h10')],
    puxada_aberta: [0, [0, '10 22 19 36 32 27 45 36 54 22', 0], t('M32 3v16M4 24l5-5h46l5 5M27 50h10')],
    puxada_supinada: [0, [0, '24 22 23 36 32 28 41 36 40 22', 0], t('M32 3v17M18 20h28M27 50h10')],
    puxada_triangulo: [0, [0, '24 28 28 38 35 28'], t('M37 2L35 20M35 20l5 8H30zM13 51h18M22 51v8')],
    puxada_unilateral: [0, [0, '32 27 42 36 45 23', 0, 0], t('M47 3L45 20M40 20h10M27 50h10')],
    barra_fixa: [[32, 10], ['32 19 32 34', '17 8 18 23 32 19 46 23 47 8', '28 50 32 34 36 50'], 0],
    barra_fixa_supinada: [[32, 11], ['32 20 32 35', '24 8 22 25 32 20 42 25 40 8', '28 50 32 35 36 50'], 0],
    remada_sentada: [0, [0, '23 22 35 28 46 33'], t('M47 33h9M56 14v44M49 40l3 11M10 46h20')],
    remada_baixa: [0, [0, '21 23 15 30 24 32'], t('M25 32L56 36M56 20v38M48 39l3 11M8 47h20')],
    remada_curvada: [0, [0, '37 23 36 34 36 49'], anilha(37, 53)],
    remada_unilateral: [0, [0, 0, '38 23 33 35 30 48'], t('M35 42h22M40 42v15M53 42v15') + hd(31, 52)],
    remada_cavalinho: [0, [0, '37 23 31 28 38 31'], t('M6 56L38 33') + anilha(42, 31)],
    remada_pronada: [0, [0, '41 26 41 39 41 52'], anilha(42, 57)],
    pulldown_reto: [0, [0, '21 22 42 15'], t('M54 5v54M54 8L43 15M38 18l9-6')],
    levantamento_terra: [[38, 4], ['32 11 22 30 28 44 24 58', '32 11 32 34'], anilha(33, 38, 8), [0, 1]],
    terra_romeno: [[34, 4], ['29 11 21 29 26 43 24 58', '29 11 29 26'], anilha(29, 30, 8), [0, 2]],
    hiperextensao_lombar: [[57, 34], ['48 34 28 34 14 52', '48 34 46 22 57 27'], 0],
    good_morning: [[32, 3], ['27 10 22 30 26 44 24 58', '27 10 34 18 24 8'], anilha(20, 8), [0, 2.5]],
    encolhimento: [0, [0, 0, '18 36 20 20 32 22 44 20 46 36'], hd(18, 39) + hd(46, 39)],

    /* ---- ombros ---- */
    desenvolvimento: [0, [0, '25 6 23 18 32 26 41 18 39 6', 0], hd(25, 2) + hd(39, 2), [0, 3]],
    desenvolvimento_arnold: [0, [0, '24 10 21 20 32 28 43 20 40 10', 0], hp(24, 5) + hp(40, 5)],
    elevacao_lateral: [0, [0, '21 37 32 21 43 37', 0], hp(19, 40) + hp(45, 40)],
    elevacao_lateral_inclinada: [0, [0, 0, '11 28 32 22 36 40'], t('M10 6v52') + hp(38, 43)],
    elevacao_frontal: [0, [0, '22 21 30 40'], hp(33, 42)],
    crucifixo_invertido: [0, [0, '39 24 53 32'], hd(55, 35)],
    face_pull: [0, [0, '20 23 32 19 43 14'], t('M54 5v54M54 13H44')],
    remada_alta: [0, [0, 0, '27 47 22 33 32 21 42 33 37 47'], t('M10 48h44M10 42v12M54 42v12')],

    /* ---- bíceps ---- */
    rosca_direta: [0, [0, '26 20 27 32 33 44'], anilha(36, 46, 6)],
    rosca_alternada: [0, [0, 0, '19 40 20 28 32 21', '32 21 44 33 44 20'], hd(19, 43) + hd(44, 16)],
    rosca_martelo: [0, [0, '26 20 27 33 32 46'], hp(35, 47)],
    rosca_scott: [0, [0, '19 22 34 33 47 39'], t('M27 34l12 8M37 41v17M10 47h14') + anilha(50, 41, 6)],
    rosca_concentrada: [0, [0, '31 23 36 37 44 49'], t('M8 46h20M12 46v12M24 46v12') + hd(46, 52)],
    rosca_inversa: [0, [0, '26 20 27 33 34 45'], anilha(37, 48, 6)],
    rosca_spider: [0, [0, '37 19 41 35 44 47'], t('M37 31L26 43M31 38v20M23 58h17') + hd(46, 50)],
    rosca_21: [0, [0, '22 20 23 33 32 24'], anilha(35, 21, 5)],

    /* ---- tríceps ---- */
    triceps_na_polia: [0, [0, '25 20 29 32 41 26'], t('M53 5v54M53 8L42 25M38 30l7-7')],
    triceps_corda: [0, [0, '25 20 30 31 41 25'], t('M52 5v54M52 8L42 21M41 25l1 6')],
    triceps_unilateral: [0, [0, '27 20 32 32 43 26', 0], t('M55 5v54M55 8L44 24')],
    triceps_testa: [0, [0, '22 37 27 22 29 9'], t('M14 45h28M19 45v13M37 45v13') + anilha(29, 5, 6), [5, 3]],
    triceps_frances: [0, [0, '28 30 35 15 36 1'], hp(36, -4), [6, 11, 9]],
    triceps_coice: [0, [0, '39 24 26 20 27 33'], hp(27, 37)],
    triceps_banco: [[27, 8], ['27 17 27 35 42 39 53 55', '27 17 17 26 18 40'], 0],
    triceps_na_maquina: [0, [0, '22 20 28 31 42 34'], t('M13 20l4 27h20M27 47v11M42 34h12M54 10v48')],
    mergulho_nas_paralelas: [[32, 21], ['32 30 32 48', '19 37 18 26 32 30 46 26 45 37', '27 60 32 48 37 60'], 0],

    /* ---- pernas ---- */
    agachamento_livre: [[33, -8], ['29 1 26 21 34 38 31 57', '29 1 37 8 29 2'], anilha(23, -1), [8, 13.5, 10]],
    agachamento_frontal: [[28, -8], ['29 1 26 21 34 38 31 57', '29 1 40 8 36 0'], anilha(41, -2), [4, 13.5, 10]],
    agachamento_hack: [[15.3, 4], ['18 13 25 31 40 36 45 52'], t('M9 13l12 27M36 56h20M5-2l6 13'), [2, 4.5]],
    agachamento_bulgaro: [[31, 2], ['31 11 31 28 43 38 43 57', '31 28 26 43 12 45', '31 11 21 24'], t('M5 49h13M11 49v9') + hd(20, 27), [4, 4]],
    agachamento_sumo: [[32, 2], ['32 11 32 27', '15 57 20 38 32 27 44 38 49 57', '29 34 23 21 32 11 41 21 35 34'], hp(32, 39), [0, 4]],
    agachamento_sissy: [[33, -4], ['34 5 35 22 36 39 32 57', '34 5 49 6'], 0, [3, 10, 9]],
    leg_press: [0, ['16 36 28 48 40 35 51 22'], t('M9 40l20 17M48 10l10 22M53 21l9-5')],
    leg_press_horizontal: [0, ['16 27 19 44 37 40 53 40', 0], t('M8 25l4 26h20M22 51v8M57 26v26M57 39h9'), [-5, -4]],
    cadeira_extensora: [0, ['22 20 24 37 40 37 43 53', 0], t('M14 18l3 26h22M28 44v14M20 58h16') + rolo(48, 50)],
    cadeira_flexora: [0, ['22 20 24 37 43 37 59 41', 0], t('M14 18l3 26h17M22 44v14M14 58h16') + rolo(56, 46), [0, 0]],
    mesa_flexora: [0, ['17 36 34 36 48 36 63 37', 0], t('M15 43h32M21 43v14M41 43v14') + rolo(60, 31), [-3, -5]],
    flexora_em_pe: [0, [0, '27 38 24 48 17 57', 0], t('M47 6v53M20 59h27') + rolo(12, 54)],
    cadeira_adutora: [0, [0, 0, '24 57 26 41 32 36 38 41 40 57'], t('M29 43v9M35 43v9')],
    cadeira_abdutora: [0, [0, 0, '14 57 17 40 32 36 47 40 50 57'], t('M10 42v9M54 42v9')],
    afundo: [[31, 3], ['31 12 30 29 43 39 45 56', '30 29 22 43 10 55', '31 12 21 24'], hd(20, 27) + t('M6 60h52'), [0, 2.2]],
    passada: [[27, 7], ['27 16 26 33 30 45 27 58', '26 33 36 41 30 51', '27 16 17 28'], hd(16, 31)],
    subida_no_banco: [[39, -4], ['39 5 38 21 41 33 41 46', '38 21 34 33 29 45', '39 5 29 17'], hd(28, 20) + t('M32 49h25M36 49v10M53 49v10'), [0, 10, 7]],
    stiff: [[28, -1], ['24 8 22 25 22 42 21 58', '24 8 26 24'], anilha(27, 28, 8), [4, 6.5, 4]],
    levantamento_terra_sumo: [[32, 4], ['32 13 32 28', '14 57 19 39 32 28 45 39 50 57', '26 36 24 19 32 13 40 19 38 36'], t('M4 39h56M8 32v14M56 32v14'), [0, 3]],

    /* ---- glúteos ---- */
    elevacao_pelvica: [[10, 31], ['18 35 34 43 46 36 48 55'], t('M8 40h16M12 40v16') + anilha(34, 35)],
    coice: [0, [0, '28 37 28 48 22 57', 0], t('M55 6v53M55 55L22 57')],
    abducao_de_quadril: [0, [0, '30 37 37 58', 0, 0], t('M8 6v53M8 56L37 57')],
    ponte_de_gluteo: [0, ['16 51 39 50 49 39 49 54', 0], 0],

    /* ---- panturrilha ---- */
    panturrilha_em_pe: [[27, 17], ['27 26 27 43 27 58 33 57', '27 26 34 34 40 27'], t('M22 25h25M47 7v52M29 60h11')],
    panturrilha_sentado: [0, ['22 20 20 40 38 43 38 57 45 57', '22 20 25 32 35 37'], t('M9 47h20M19 47v12M32 37h23v22M39 60h11')],
    panturrilha_no_leg_press: [0, ['16 34 28 47 52 24'], t('M8 39l19 18M45 10l13 23M53 20l9-5')],

    /* ---- abdômen ---- */
    abdominal: [[8, 42], ['16 47 34 50 44 36 53 51', '16 47 21 39 11 37'], 0],
    abdominal_na_polia: [[33, 14], ['27 23 22 39 24 56 9 56', '27 23 38 20 43 10'], t('M55 5v54M55 8L43 9')],
    abdominal_maquina: [[38, 19], ['33 27 21 40 38 40 38 57', '33 27 41 35 44 25'], t('M12 16v31h18M21 47v12M49 15v18M49 24h3v35')],
    abdominal_bicicleta: [0, ['20 38 33 50 49 45 60 45', '33 50 39 35 50 40', 0], 0],
    abdominal_canivete: [[2, 33], ['9 40 32 50 61 40', '9 40 29 34'], 0, [6, 0, 8]],
    abdominal_infra: [0, ['17 51 34 47 31 30 44 27'], 0],
    abdominal_obliquo: [[9, 43], ['17 48 34 51 45 36 54 52', '17 48 26 39 13.5 36'], 0],
    abdominal_remador: [[6, 31], ['12 38 27 50 46 45 60 48', '12 38 30 30'], 0],
    elevacao_de_pernas: [0, ['17 51 36 51 66 43'], 0, [-1, -4, 4]],
    elevacao_de_pernas_suspenso: [0, ['25 27 25 44 27 68', 0], 0, [3, -2, 7]],
    /* as pranchas são paradas: só respiram */
    prancha: [[11, 32.5], ['19 36.5 55 51', '20 37 20 52 29 52'], 0],
    prancha_lateral: [0, [0, 0, '20 31 24.5 11.5'], 0],
    rotacao_russa: [0, [0, '22 29 28 40 39 43'], t('M6 57h52') + anilha(44, 45, 6)],
    roda_abdominal: [[46, 38], ['38 43 23 38 16 53 5 53', '38 43 53 49'], anilha(56, 50, 6) + t('M4 58h56')],
    escalador: [0, ['19 34 39 42 26 45 34 53', '39 42 47.5 47.5 56 53', 0], 0],
    dead_bug: [0, ['17 51 36 51 47 49 57 47', '36 51 37 36 50 36', '19 50 8 36'], 0],

    /* ---- antebraço ---- */
    rosca_de_punho: [0, [0, 0], t('M7 47h20M17 47v11') + anilha(43, 38, 6)],
    rosca_de_punho_inversa: [0, [0, 0], t('M7 47h20M17 47v11') + anilha(43, 28, 6)],
    farmer_walk: [0, [0, '27 56 24 46 32 37 37 47 38 58', 0], 0],

    /* ---- cardio ---- */
    esteira: [0, ['30 19 26 35 22 47 11 46', '26 35 38 40 36 52', '45 21 38 27 30 19 20 23 19 32'], 0],
    bicicleta_ergometrica: [0, ['28 19 22 35 36 31 40 44', 0], 0],
    eliptico: [0, ['27 19 26 36 23 47 15 53', '26 36 36 43 35 54', '27 19 32 28 41 22'], t('M39 17L48 42M9 57h32') + anilha(49, 50, 7)],
    escada: [0, ['26 17 25 31 26 40 23 48', '25 31 37 28 37 38', 0], 0],
    remo_ergometro: [[14, 17], ['16 26 13 43 29.5 44 45 48', '16 26 14 35 23 35'], t('M7 52h43M23 35L54 38M7 48h12') + anilha(54, 43, 7)],
    corda_naval: [0, [0, '20 22 30 29 38 23'], t('M38 23C43 40 47 20 51 42S55 46 60 57')],
    pular_corda: [[32, 18], ['32 27 32 42', '14 33 22 35 32 27 42 35 50 33', '29 55 32 42 35 55'], t('M14 33C-2-14 66-14 50 33'), [1.5, 4, 3]],
    burpee: [[32, 29], ['32 38 32 50', '20 55 22 43 32 38 42 43 44 55', '23 59 21 48 32 50 43 48 41 59'], 0],
  };
})();

/* segundos de uma ida e volta; quem corre é rápido, quem segura é lento */
const RITMO = {
  esteira: 1, pular_corda: 0.9, corda_naval: 0.7, bicicleta_ergometrica: 1.1, escalador: 1.1,
  eliptico: 1.5, escada: 1.6, farmer_walk: 1.4, burpee: 1.8, passada: 2, prancha: 4, prancha_lateral: 4,
};

/* Como a mão ou o pé anda entre as duas poses. O normal é girar na articulação,
   como numa rosca. Quem puxa ou empurra leva a ponta em linha reta, e nestes
   dois, vistos de frente, o antebraço vem na direção de quem olha. */
const EM_LINHA = new Set(`supino_reto supino_inclinado supino_declinado supino_fechado
  puxada_frontal puxada_aberta puxada_supinada puxada_triangulo puxada_unilateral
  remada_sentada remada_baixa remada_curvada remada_unilateral remada_cavalinho remada_pronada
  desenvolvimento desenvolvimento_arnold face_pull remada_alta triceps_na_maquina
  leg_press leg_press_horizontal escalador escada remo_ergometro`.split(/\s+/));
const DE_FRENTE = new Set(['rosca_alternada', 'burpee']);

const bonecoVivo = (() => {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const meio = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const menos = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mais = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const num = (v) => String(Math.round(v * 10) / 10);
  const pt = (p) => num(p[0]) + ' ' + num(p[1]);

  const pontos = (s) => {
    const n = s.split(' ').map(Number);
    const r = [];
    for (let i = 0; i < n.length; i += 2) r.push([n[i], n[i + 1]]);
    return r;
  };

  /* gira e estica um segmento, em vez de levar a ponta em linha reta: é o que
     impede o antebraço de encolher no meio da rosca */
  function girar(a, b, k) {
    const ra = Math.hypot(a[0], a[1]);
    const rb = Math.hypot(b[0], b[1]);
    if (ra < 0.5 || rb < 0.5) return meio(a, b, k);
    const ini = Math.atan2(a[1], a[0]);
    let dif = Math.atan2(b[1], b[0]) - ini;
    if (dif > Math.PI) dif -= 2 * Math.PI;
    if (dif < -Math.PI) dif += 2 * Math.PI;
    const r = ra + (rb - ra) * k;
    return [r * Math.cos(ini + dif * k), r * Math.sin(ini + dif * k)];
  }

  /* do ponto preso para uma das pontas. Mão na barra e pé no chão não saem do
     lugar: a sobra do giro é dividida entre as articulações */
  function ramo(a, b, out, de, passo, k, modo) {
    const idx = [];
    for (let i = de + passo; i >= 0 && i < a.length; i += passo) idx.push(i);
    if (!idx.length) return;
    idx.forEach((i) => { out[i] = mais(out[i - passo], (modo === 'frente' ? meio : girar)(menos(a[i], a[i - passo]), menos(b[i], b[i - passo]), k)); });
    const fim = idx[idx.length - 1];
    if (modo !== 'linha' && dist(a[fim], b[fim]) > 0.6) return;
    const sobra = menos(meio(a[fim], b[fim], k), out[fim]);
    idx.forEach((i, n) => {
      const f = (n + 1) / idx.length;
      out[i] = [out[i][0] + sobra[0] * f, out[i][1] + sobra[1] * f];
    });
  }

  function corpo(A, B, k, modo) {
    const feitos = [];   // [pose 1, pose 2, agora] de cada articulação pronta
    const linhas = A.map((a, n) => {
      const b = B[n];
      let preso = 0;
      let lugar = null;
      if (!n) {
        const u = a.length - 1;
        if (dist(a[u], b[u]) <= 0.6) preso = u;
      } else {
        let melhor = 3.5;
        a.forEach((p, i) => feitos.forEach(([q1, q2, q]) => {
          const d = dist(p, q1);
          if (d < melhor && dist(menos(p, q1), menos(b[i], q2)) <= 2.5) {
            melhor = d; preso = i;
            lugar = mais(q, meio(menos(p, q1), menos(b[i], q2), k));
          }
        }));
      }
      const out = [];
      out[preso] = lugar || meio(a[preso], b[preso], k);
      ramo(a, b, out, preso, 1, k, modo);
      ramo(a, b, out, preso, -1, k, modo);
      a.forEach((p, i) => feitos.push([p, b[i], out[i]]));
      return out;
    });
    return { linhas, feitos };
  }

  /* caminho do aparelho em comandos absolutos: [letra, pontos, resto] */
  function caminho(d) {
    const r = [];
    let x = 0, y = 0, x0 = 0, y0 = 0;
    (d.match(/[a-z][^a-z]*/gi) || []).forEach((trecho) => {
      const c = trecho[0];
      const C = c.toUpperCase();
      const rel = c !== C;
      const n = (trecho.slice(1).match(/-?\d*\.?\d+/g) || []).map(Number);
      const ate = (px, py) => [px + (rel ? x : 0), py + (rel ? y : 0)];
      if (C === 'Z') { r.push(['Z', []]); x = x0; y = y0; return; }
      const por = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, S: 4, A: 7 }[C];
      for (let i = 0; i < n.length; i += por) {
        let pts;
        let resto = '';
        if (C === 'H') pts = [[n[i] + (rel ? x : 0), y]];
        else if (C === 'V') pts = [[x, n[i] + (rel ? y : 0)]];
        else if (C === 'A') { pts = [ate(n[i + 5], n[i + 6])]; resto = n.slice(i, i + 5).join(' ') + ' '; }
        else { pts = []; for (let j = 0; j < por; j += 2) pts.push(ate(n[i + j], n[i + j + 1])); }
        r.push([C === 'H' || C === 'V' ? 'L' : C, pts, resto]);
        [x, y] = pts[pts.length - 1];
        if (C === 'M') { x0 = x; y0 = y; }
      }
    });
    return r;
  }

  /* a articulação que este ponto do aparelho acompanha, se houver uma */
  function guia(p1, p2, feitos) {
    if (dist(p1, p2) < 0.3) return null;
    let melhor = null;
    let nota = 99;
    feitos.forEach((f, i) => {
      const d = dist(p1, f[0]);
      const dif = dist(menos(p1, f[0]), menos(p2, f[1]));
      if (d <= 10 && dif <= 7 && d + dif * 2 < nota) { nota = d + dif * 2; melhor = i; }
    });
    return melhor;
  }
  const levar = (p1, p2, g, feitos, k) => (g === null ? meio(p1, p2, k)
    : mais(feitos[g][2], meio(menos(p1, feitos[g][0]), menos(p2, feitos[g][1]), k)));

  /* peça que só muda de lugar anda inteira; cabo e alavanca, ponto a ponto */
  function guias(c1, c2, feitos) {
    const inteiro = (a, b) => {
      const d0 = menos(b[0], a[0]);
      return a.every((p, i) => dist(menos(b[i], p), d0) < 0.2);
    };
    const centro = (l) => l.reduce((s, p) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]);
    const todos = (c) => c.flatMap((x) => x[1]);
    const partes = [];
    c1.forEach((x, i) => { if (x[0] === 'M' || !partes.length) partes.push([]); partes[partes.length - 1].push(i); });
    const grupos = inteiro(todos(c1), todos(c2)) ? [c1.map((x, i) => i)] : partes;
    const r = c1.map((x) => x[1].map(() => null));
    grupos.forEach((ids) => {
      const a = ids.flatMap((i) => c1[i][1]);
      const b = ids.flatMap((i) => c2[i][1]);
      const g = inteiro(a, b) ? guia(centro(a), centro(b), feitos) : undefined;
      ids.forEach((i) => c1[i][1].forEach((p, j) => {
        r[i][j] = g === undefined ? guia(p, c2[i][1][j], feitos) : g;
      }));
    });
    return r;
  }

  const pecas = (svg) => (svg.match(/<(path|circle)[^>]*>/g) || []).filter((x) => !x.includes('class="seta"'));
  const attr = (el, n) => (el.match(new RegExp(' ' + n + '="([^"]*)"')) || [])[1];

  /* as duas poses prontas para interpolar */
  function poses(slug) {
    const b = BONECOS[slug];
    const m = MOVIMENTOS[slug];
    const A = b[1].map(pontos);
    const B = b[1].map((l, i) => pontos(m[1][i] || l));
    A.forEach((a, i) => {
      if (a.length === 2 && B[i].length === 3) A[i] = [a[0], meio(a[0], a[1], 0.5), a[1]];
    });
    const ap1 = pecas(b[2]);
    const modo = EM_LINHA.has(slug) ? 'linha' : DE_FRENTE.has(slug) ? 'frente' : '';
    return { modo, A, B, c1: b[0], c2: m[0] || b[0], ap1, ap2: m[2] ? pecas(m[2]) : ap1, quadro: m[3] || b[3] || [0, 0] };
  }

  /* um quadro do movimento: k vai de 0 (primeira pose) a 1 (segunda) */
  function quadro(p, k) {
    const { linhas, feitos } = corpo(p.A, p.B, k, p.modo);
    const cab = mais(linhas[0][0], girar(menos(p.c1, p.A[0][0]), menos(p.c2, p.B[0][0]), k));
    const ap = p.ap1.map((e1, i) => {
      const e2 = p.ap2[i];
      if (e1.startsWith('<circle')) {
        const c1 = [Number(attr(e1, 'cx')), Number(attr(e1, 'cy'))];
        const c2 = [Number(attr(e2, 'cx')), Number(attr(e2, 'cy'))];
        return levar(c1, c2, guia(c1, c2, feitos), feitos, k);
      }
      const c1 = caminho(attr(e1, 'd'));
      const c2 = caminho(attr(e2, 'd'));
      const g = guias(c1, c2, feitos);
      return c1.map(([l, pts, resto], n) => l + (resto || '')
        + pts.map((q, j) => pt(levar(q, c2[n][1][j], g[n][j], feitos, k))).join(' ')).join('');
    });
    return { cab, linhas: linhas.map((l) => 'M' + l.map(pt).join('L')), ap };
  }

  const prontas = {};   // as poses de cada exercício já aberto

  /* o boneco que se mexe, na primeira pose; quem dá o movimento é mexer() */
  function vivo(slug) {
    const parado = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (parado || !MOVIMENTOS[slug]) return bonecoSvg(slug);
    prontas[slug] = prontas[slug] || poses(slug);
    const p = prontas[slug];
    const q = quadro(p, 0);
    const bola = (c, r, classe) => `<circle${classe ? ` class="${classe}"` : ''} cx="${num(c[0])}" cy="${num(c[1])}" r="${r}"/>`;
    const ap = p.ap1.map((e, i) => (e.startsWith('<circle')
      ? bola(q.ap[i], attr(e, 'r'), attr(e, 'class')) : `<path d="${q.ap[i]}"/>`)).join('');
    const [dx, dy, folga] = p.quadro;
    const lado = 64 + (folga || 0);
    return `<svg class="boneco vivo" data-mov="${slug}" viewBox="${-dx} ${-dy} ${lado} ${lado}" aria-hidden="true"><g class="ap">${ap}</g>`
      + `<g class="cp">${bola(q.cab, 4.6)}${q.linhas.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`;
  }

  function pintar(svg, k) {
    const q = quadro(prontas[svg.dataset.mov], k);
    const [ap, cp] = svg.children;
    const por = (el, v) => {
      if (typeof v === 'string') { el.setAttribute('d', v); return; }
      el.setAttribute('cx', num(v[0])); el.setAttribute('cy', num(v[1]));
    };
    q.ap.forEach((v, i) => por(ap.children[i], v));
    [q.cab, ...q.linhas].forEach((v, i) => por(cp.children[i], v));
  }

  /* Um relógio só para todos, que para quando não sobra boneco na tela. A
     animação embutida do SVG seria mais curta, mas o Chrome a deixa congelada
     quando o desenho é inserido de novo, o que acontece a cada série marcada.
     Como a hora é a do aparelho, a tela refeita segue de onde estava. */
  let andando = false;
  function tique(agora) {
    const lista = document.querySelectorAll('.boneco.vivo');
    if (!lista.length) { andando = false; return; }
    lista.forEach((svg) => {
      const dur = RITMO[svg.dataset.mov] || 2.6;
      pintar(svg, (1 - Math.cos((2 * Math.PI * agora) / 1000 / dur)) / 2);
    });
    requestAnimationFrame(tique);
  }
  vivo.mexer = () => { if (!andando) { andando = true; requestAnimationFrame(tique); } };
  vivo.pintar = pintar;
  vivo.poses = poses;     // para os testes
  vivo.quadro = quadro;
  return vivo;
})();
