# GymNotion

Caderno de treinos de academia em PWA (web app instalável). Roda no iPhone em
tela cheia, sem App Store, sem conta de desenvolvedor e sem custo. Os dados ficam
guardados no próprio aparelho (`localStorage`) e o app funciona offline.

São quatro abas, e nada além delas:

| Aba | Para quê |
| --- | --- |
| **Hoje** | O treino do dia, com um toque para começar, a semana e a meta |
| **Treinos** | Os treinos montados e o plano da semana |
| **Evolução** | Calendário, constância, mapa do corpo, registros e recordes de carga |
| **Ajustes** | Meta, descanso, peso, aparência, conta e backup |

No celular elas ficam na cápsula flutuante de baixo; **a partir de 900px de
largura viram uma coluna fixa à esquerda**. Ver
[Quatro abas, duas navegações](#quatro-abas-duas-navegações).

## Só a academia

O app já foi um assistente pessoal com cronograma, água, financeiro, jogos,
metas, estudos e cadernos. Na prática só a academia era usada, e cada módulo a
mais era um toque a mais entre abrir o app e anotar a série. Eles saíram: telas,
regras, estilos e testes.

**Os dados deles não foram apagados.** O que já estava guardado (`tarefas`,
`gastos`, `agua`...) continua no estado, só que sem tela: passa intacto por abrir,
salvar, exportar, importar e sincronizar. Se um módulo voltar um dia, encontra
tudo onde deixou. Só *Apagar tudo* leva embora, e a confirmação avisa. O código
antigo está no histórico do Git.

## Quatro abas, duas navegações

`ABAS`, em [js/app.js](js/app.js), é a única lista: ela desenha a cápsula no
celular e a coluna no computador. Trocar de aba troca a **raiz** da pilha
(`irParaAba()`), nunca empilha; o botão de voltar só existe dentro de um treino,
de um exercício ou de uma lista.

**Hoje** é um cartão só, que muda de papel conforme o estado: treino rolando,
treino registrado ou plano à espera. O botão dele começa ou retoma a sessão com
um toque. O treino vem da troca feita para aquele dia, senão do plano da semana,
senão do rodízio, que sugere o que está há mais tempo parado
(`treinoSugerido()`). A faixa da semana navega: tocar num dia passado mostra os
números e o registro dele; arrastar troca de semana; dias futuros não respondem.
Virou o dia com o app aberto, a aba volta sozinha para hoje.

**Dentro do treino**, a barra do topo mostra as séries feitas, o exercício da vez
fica destacado e a tela do exercício termina em *Próximo*, que abre o seguinte
**no lugar** do atual. O gráfico de evolução fica no fim: durante a série, o que
importa é o campo de carga.

**Um treino em andamento nunca some de vista.** Fora da aba Hoje, uma faixa no
topo mostra o nome e o tempo, e leva de volta. Iniciar outro treino pergunta
antes de descartar o atual.

**No computador** a coluna vive fora da pilha de telas, então sobrevive a
empilhar e desempilhar. O conteúdo fica numa faixa de 820px, centrada com recuo
no container e não com `margin: auto` nos filhos: quase todo cartão traz o próprio
`margin: 0 16px`, que vence o `auto` e o deixaria fora do eixo do título. A barra
de descanso, que mora fora das telas, segue o mesmo eixo.

## A meta da semana e os dias de descanso

A sequência de dias saiu da tela: contar dias seguidos é inútil para quem treina
três ou quatro vezes por semana — o número ficava sempre em 1 e não dizia nada.
**O que a aba Hoje mostra é a meta semanal**: quantos treinos foram feitos de
quantos. Tocar nela muda a meta.

O descanso é **automático**: um dia sem treino já é descanso, não há nada a
marcar. Quem decide se ele conta é a **meta semanal** (`metaSemanal`, padrão 2,
ajustável também nos *Ajustes*): os dias vazios de uma semana só valem como
descanso se aquela semana tiver batido a meta.

Dois cuidados na interface:

- **Hoje não é descanso.** O dia ainda pode virar treino, então não recebe a
  marca nem é chamado assim; o pé da semana olha para a frente ("Faltam N
  treinos"). Dias futuros também não são marcados.
- **A semana em curso é poupada** da regra da meta, porque ela ainda pode bater.

Na faixa da semana, ponto cheio é dia treinado — na cor do treino daquele dia — e
anel vazado é descanso coberto.

## O sistema visual: escuro, liso e quieto

O fundo é quase preto (`#0B0B0C`) e os cartões são um cinza neutro (`#171719`).
**O que separa um do outro é o tom**, sem borda, sem sombra e sem linha entre os
itens das listas. Quatro raios e mais nada: `22px` no cartão, `14px` em campo e
quadro de exercício, `9999px` na pílula, `6px` no selo.

O título de cada tela é grande e pesado (34px, 700); todo o resto fica em 510 ou
menos, com o apoio em cinza. Rótulo é texto normal, não caixa-alta espaçada.

**A cor fica na ação e no dado.** O cartão do treino do dia é neutro como os
outros, e a cor do treino aparece no botão de iniciar, nos gráficos, nas
marcações e no plano da semana.

Os tamanhos de texto vêm da fonte do sistema (SF Pro no iPhone). Uma fonte de
rede quebraria o app offline, que é a única promessa que ele não pode furar.

## Neutro fora do treino

Botões, navegação e gráficos gerais são brancos no escuro e pretos no claro
(`neutro`, em `TEMAS`). Assim a cor significa sempre a mesma coisa: isto pertence
a este treino. A escolha de "cor do app" que existia antes saiu por isso.

### Recolher a coluna

Numa tela de notebook, 232px de nomes é o que separa o conteúdo de caber. O
botão ao lado da marca recolhe a coluna a um trilho de 64px: os ícones ficam, os
nomes saem.

O estado mora num atributo do documento (`data-lateral`) e não numa classe da
coluna, porque quem precisa saber a largura é o CSS inteiro — `--lateral` empurra
as telas, o fundo dos painéis e o recuo da barra de topo. Uma classe na própria
coluna não alcançaria nada disso.

## A regra da cor

Cada treino tem uma cor. Essa cor vira a variável CSS `--accent` do bloco em que
o treino aparece — e **tudo** que é colorido deriva dela: botões, cronômetro,
marcadores de série, anéis de estatística, gráficos, chips de filtro e a
faixa da pasta. Um cartão de treino roxo desenha seu próprio gráfico em roxo ao
lado de um cartão verde, na mesma tela.

Onde isso está implementado:

- [ui.js:setAccent](js/ui.js) grava `--accent` e os componentes RGB no elemento.
- [style.css](css/style.css) define `--a10 … --a60` num seletor universal, para
  que cada elemento recalcule os tons a partir do `--accent` que ele herdou.
- `--on-accent` é preto ou branco conforme a luminância da cor, para o texto
  dentro de botões preenchidos continuar legível em amarelo ou verde-limão.

Fora do treino vale o neutro do tema. Nos painéis, a cor sai **do dia que está sendo
visto**, não do último treino registrado (`accentPainel(quando)`). E um gráfico
que junta treinos diferentes não tem uma cor só: no *Volume por treino* a linha
fica neutra e **cada ponto leva a cor do seu treino**.

## Como usar no iPhone

O app precisa ser servido por **HTTPS** (ou `localhost`) para instalar e ficar
offline. Duas opções gratuitas:

**GitHub Pages**

```bash
git init && git add . && git commit -m "GymNotion"
git branch -M main
git remote add origin https://github.com/<seu-usuario>/gymnotion.git
git push -u origin main
```

Em *Settings → Pages*, escolha a branch `main` e a pasta `/ (root)`. O endereço
sai como `https://<seu-usuario>.github.io/gymnotion/`.

**Netlify Drop** — arraste a pasta inteira em <https://app.netlify.com/drop>.

Depois, no iPhone: abra o endereço no **Safari** (não funciona pelo Chrome),
toque em *Compartilhar* → **Adicionar à Tela de Início**. O app abre em tela
cheia, com ícone próprio e sem a barra do navegador.

### Teste na rede local

```bash
python -m http.server 8099
```

e acesse `http://<ip-do-pc>:8099` pelo celular. Nesse modo o service worker não
registra (não é HTTPS), mas a interface toda funciona.

## Backup na nuvem (Firebase)

Opcional e desligado por padrão. Sem configurar, o app funciona exatamente como
antes: tudo local, sem conta, sem rede. Com configurado, o estado inteiro vai e
volta sozinho do Firestore — sobe quando você anota, desce quando o outro
aparelho anotou — e entrar com a mesma conta em qualquer lugar traz tudo.

**Não usa o SDK do Firebase.** O SDK modular pesaria 300–400 KB e exigiria
empacotador ou script de CDN — que quebraria o funcionamento offline. Para
backup, a API REST faz o mesmo com zero dependência: veja [js/cloud.js](js/cloud.js).

O estado é compactado com gzip antes de subir (cerca de 10x menor), porque um
documento do Firestore tem teto de 1 MiB e alguns anos de treino chegariam perto
disso sem compactar.

### Entrar num aparelho novo tem de falar

Entrar com a mesma conta no computador e não ver nada era o comportamento antigo,
e ele mentia por omissão: `ofertaRestaurar()` devolvia calada tanto quando a
leitura falhava quanto quando a conta estava vazia. Como as duas coisas parecem
iguais na tela — nada acontece —, não dava para saber se o problema era a conta,
a rede ou as regras do banco.

Agora ela fala nos três casos: **achou** (pergunta se quer substituir, dizendo
quantos treinos e registros deste aparelho serão trocados), **conta
vazia** (avisa que não há backup e manda enviar do aparelho que tem os dados) e
**erro** (mostra o motivo — quase sempre `firestore.rules` ainda não publicado).
O aviso fica na tela até ser lido, e não some sozinho como um `toast`: é
justamente a explicação que diz o que fazer em seguida.

### Sincronização automática

**Backup é mão única**: o aparelho manda uma cópia e pronto. **Sincronizar é mão
dupla**, e mão dupla precisa responder a uma pergunta que backup nenhum faz —
quem está mais novo. São quatro casos, e um deles não tem resposta automática:

| nuvem | este aparelho | o que acontece |
|---|---|---|
| parada | parado | nada |
| parada | com novidade | sobe |
| com novidade | parado | baixa e aplica, com um aviso |
| com novidade | com novidade | **pergunta** |

Quem coordena é `sincronizarNuvem()`, em [js/app.js](js/app.js) — decidir entre
subir, baixar e perguntar mexe em tela, então não é assunto de `cloud.js`.

**Quando ela roda:** ao abrir o app, ao sair dele, ao voltar para ele, a cada
cinco minutos com o app aberto, e doze segundos depois da última gravação. A
espera de doze segundos existe porque anotar uma série grava várias vezes
seguidas — subir a cada gravação seria uma requisição por tecla. Sem SDK não há
escuta em tempo real; a checagem é por relógio, e cinco minutos é o intervalo
que não pesa e ainda pega o aparelho do lado antes de alguém desistir e conferir
na mão.

**Como ela sabe se a nuvem mudou:** pelo `updateTime` que o próprio Firestore
devolve, guardado em `CLOUD.updateTime`. Comparar carimbos de hora que cada
aparelho escreve seria refém do relógio de cada um; o `updateTime` é do
servidor.

**O que impede dois aparelhos de se apagarem:** todo envio automático vai com
`currentDocument.updateTime` na URL — o Firestore só grava se o documento ainda
estiver na versão que este aparelho viu. Se o outro escreveu no meio do caminho,
a escrita é recusada (`FAILED_PRECONDITION`), o app percebe e cai no caso do
conflito em vez de sobrescrever em silêncio. O botão **Enviar para a nuvem**
continua sem pré-condição: ali a pessoa está mandando na mão, e mandar na mão é
justamente dizer "a minha vale".

**Três coisas que ela nunca faz:**

- **Não sobe até este aparelho ter enviado ou restaurado uma vez**
  (`cloudJaSincronizou()`). Sem isso, entrar com a conta num computador vazio e
  trocar de aba subiria o vazio por cima do backup feito no celular.
- **Não aplica nada durante um treino.** O estado que vem de fora apagaria a
  sessão que está correndo, com séries já anotadas dentro dela.
- **Não aplica nada com uma folha aberta.** O editor continuaria com o objeto
  antigo na mão e salvaria por cima do que acabou de chegar. Subir é seguro;
  aplicar espera a folha fechar.

### Quando os dois lados mudaram

O estado vai inteiro num documento só, então **não existe juntar as duas
metades**. A folha diz isso com todas as letras e oferece três saídas: ficar com
este aparelho, ficar com o que está na nuvem, ou salvar uma cópia em arquivo
antes de decidir. Ela não volta a perguntar por dez minutos — quem quer decidir
depois precisa poder usar o app até lá.

Dá para desligar tudo em **Ajustes → Sincronização automática**. A mesma
linha diz o estado: "em dia" com a hora do último envio, ou "há mudanças
esperando para subir".

### Como ligar

1. Em <https://console.firebase.google.com>, crie um projeto. Pode recusar o
   Google Analytics. O plano **Spark** é gratuito e não pede cartão.
2. **Authentication → Get started → Sign-in method → Email/Password → Ativar.**
   Só esse: login por Google usa popup ou redirecionamento, e os dois se
   comportam mal em PWA no Safari.
3. **Firestore Database → Criar banco de dados** → modo de produção → escolha a
   região (`southamerica-east1` para São Paulo).
4. **Engrenagem → Configurações do projeto → Seus apps → ícone da Web (`</>`)**,
   registre o app e copie `apiKey` e `projectId`.
5. Cole os dois em [js/firebase-config.js](js/firebase-config.js).
6. Publique as regras de segurança — sem isso o banco fica aberto:
   ```bash
   npm i -g firebase-tools
   firebase login
   # troque o id do projeto em .firebaserc
   firebase deploy --only firestore:rules
   ```
7. No app: **Ajustes → Entrar ou criar conta**.

### Hospedar no próprio Firebase

Faz diferença: se um dia você trocar o login por Google, o domínio
`<projeto>.firebaseapp.com` é o único que **não** sofre com o bloqueio de
armazenamento de terceiros do Safari. Também dispensa repositório público.

```bash
firebase deploy --only hosting
```

O [firebase.json](firebase.json) já está pronto — inclusive mandando `sw.js` e
`index.html` sem cache, para as atualizações chegarem no aparelho.

### Sobre a apiKey ser pública

É assim mesmo: a chave da Web identifica o projeto, não autoriza acesso. Quem
protege os dados são as regras em [firestore.rules](firestore.rules), que só
deixam cada conta ler e escrever o próprio documento. Pode versionar sem medo.

## Estrutura

| Arquivo | O que faz |
| --- | --- |
| [index.html](index.html) | Casca do app e metatags do modo standalone do iOS |
| [css/style.css](css/style.css) | Todo o visual: temas, acento dinâmico, celular e computador |
| [js/exercises.js](js/exercises.js) | 110 movimentos em pt-BR, cada um com suas variações de aparelho |
| [js/bonecos.js](js/bonecos.js) | Os bonequinhos: um desenho por movimento |
| [js/movimentos.js](js/movimentos.js) | A segunda pose de cada boneco e a conta que leva de uma à outra |
| [js/store.js](js/store.js) | Estado, persistência, sessões, estatísticas, meta e plano da semana |
| [js/cloud.js](js/cloud.js) | Backup na nuvem pela API REST do Firebase |
| [js/firebase-config.js](js/firebase-config.js) | Suas chaves do Firebase (vazio = nuvem desligada) |
| [js/progressao.js](js/progressao.js) | As contas da sugestão de carga, das anilhas e dos recordes |
| [js/paineis.js](js/paineis.js) | Sugestão, esforço, montagem da barra, resumo do treino, calendário e mapa do corpo |
| [js/ui.js](js/ui.js) | Ícones, navegação em pilha, gráficos, folhas modais, menu suspenso e as peças visuais |
| [js/app.js](js/app.js) | As quatro abas, a sessão de treino, o exercício, a biblioteca e a conta |
| [sw.js](sw.js) | Cache offline (rede primeiro, cache como reserva). Ao publicar, suba `VERSAO` e o `?v=` de `index.html` juntos |
| [firebase.json](firebase.json) / [firestore.rules](firestore.rules) | Hospedagem e regras de segurança |
| [tools/make-icons.js](tools/make-icons.js) | Recorta `icons/icone.jpeg` e gera os ícones do app |
| [tools/seed.js](tools/seed.js) | Cria `__seed.html` com dados de demonstração |
| [tools/shots.js](tools/shots.js) | Percorre as telas no Chrome headless e salva PNGs |
| [tools/foco-test.js](tools/foco-test.js) | Testa as quatro abas, os dados antigos preservados e o caminho até a série |
| [tools/esquecido-test.js](tools/esquecido-test.js) | Testa em que dia conta o treino esquecido aberto, pausado ou que vira a meia-noite |
| [tools/flow-test.js](tools/flow-test.js) | Teste de fumaça do percurso completo, de app vazio a treino salvo |
| [tools/features-test.js](tools/features-test.js) | Testa tipos de série, última execução, séries por grupo, recorde, correção e backup |
| [tools/cloud-test.js](tools/cloud-test.js) | Testa o backup na nuvem contra um servidor falso, sem tocar num projeto real |
| [tools/theme-test.js](tools/theme-test.js) | Testa a tela de login e os temas, e fotografa todos |
| [tools/gym-test.js](tools/gym-test.js) | Testa tela acesa, substituir exercício, reordenar e as análises |
| [tools/movimento-test.js](tools/movimento-test.js) | Testa o movimento dos bonequinhos, quadro a quadro |
| [tools/progressao-test.js](tools/progressao-test.js) | Testa a sugestão de carga, o esforço, as anilhas, o resumo, o calendário e o mapa |
| [tools/inteligencia-test.js](tools/inteligencia-test.js) | Testa o tempo parado, a estagnação, a previsão de término, a nota e a imagem do treino |
| [tools/catalog-test.js](tools/catalog-test.js) | Testa o catálogo, os bonequinhos, a migração e a cor neutra |
| [tools/logging-test.js](tools/logging-test.js) | Testa limpar a busca e o início automático do treino ao anotar |
| [tools/habits-test.js](tools/habits-test.js) | Testa a cápsula de abas, o descanso automático e a meta da semana |
| [tools/dias-test.js](tools/dias-test.js) | Testa a navegação por dia, o descanso automático e a cor dos painéis |
| [tools/calc-test.js](tools/calc-test.js) | Testa a barra de descanso global e a calculadora de aquecimento |
| [tools/folhas-test.js](tools/folhas-test.js) | Testa as folhas e o menu de cores num iPhone 15 Pro, com e sem teclado |
| [tools/plano-test.js](tools/plano-test.js) | Testa o plano da semana, a troca avulsa de um dia e o rodízio |
| [tools/desktop-test.js](tools/desktop-test.js) | Testa a coluna lateral e o alinhamento do conteúdo em tela larga |

Nenhuma dependência, nenhum build. Editar um arquivo e recarregar já basta.

## Catálogo: movimento e variação

Cada entrada é um **movimento**, não uma combinação de movimento e aparelho.
"Supino Reto" é um só; barra, halteres, máquina e Smith são variações que o
usuário escolhe no seletor. São 110
movimentos e mais de 230 combinações, contra 124 entradas achatadas antes.

Dados de versões anteriores são migrados na abertura (`migrarParaV2` em
[js/store.js](js/store.js)): os `exId` antigos como `ex_supino_reto_com_halteres`
viram `ex_supino_reto` com `equip: 'Halteres'`, e as cargas anotadas continuam
onde estavam.

## A paleta

Doze cores dando a volta no círculo cromático, na ordem do arco-íris, com o
verde em dois tons de propósito: um claro (`#25E36B`) e um escuro (`#0B8F52`).

A paleta antiga tinha o problema oposto — dois verdes quase iguais (`verde` e
`lima`), três laranjas-avermelhados e um cinza-azulado tão apagado que não
identificava nada. Medindo em **CIE Lab**, o par mais próximo dela ficava em
**ΔE 16** (`#FF5A1E` e `#FF3B30`, o mesmo laranja para o olho); na nova, o par
mais próximo está em **ΔE 30**. Matiz sozinho não serve como medida: do
vermelho ao amarelo cabem quatro cores em 45 graus e todas passariam.

[tools/folhas-test.js](tools/folhas-test.js) refaz essa conta e falha se alguém
encostar duas cores de novo, além de conferir que os dois verdes continuam
separados em luminosidade.

O seletor (`pickColor()`) é um menu com o nome de cada cor. Uma cor que saiu da
paleta aparece como *Cor própria*, no fim da lista e já marcada — sem isso o
treino pareceria não ter cor escolhida.

## Como a carga é sugerida

É progressão dupla, sobre a última vez do exercício **no mesmo aparelho**:

| Última vez | Sugestão |
| --- | --- |
| Topo da faixa em todas as séries válidas | Sobe a carga e volta ao começo da faixa |
| Sobravam 3 ou mais repetições, anotadas em pelo menos metade das séries | Sobe antes do topo |
| Dois treinos seguidos com a primeira série abaixo da faixa, na mesma carga | Baixa a carga |
| O resto | Mesma carga, uma repetição a mais onde falta |

A faixa padrão é 8 a 12 (12 a 20 em panturrilha, abdômen e antebraço). O aumento
automático é de 2,5 kg na barra, 2 kg no halter (1 kg abaixo de 10) e 5 kg em
máquina ou cabo (2,5 kg abaixo de 40). Cardio, pranchas e farmer walk ficam de
fora: ali a "repetição" é tempo ou distância.

### Antes da progressão: tempo parado e estagnação

Duas regras passam na frente da tabela, e são as únicas que mandam fazer
**menos**. Por isso o cartão delas fica laranja e explica o porquê.

**Tempo parado** vem primeiro, porque é a que evita lesão. Força cai devagar,
mas tendão e articulação desacostumam antes do músculo. Conta os dias desde a
última vez **daquele exercício no mesmo aparelho**:

| Dias sem o exercício | Sugestão |
| --- | --- |
| Até 10 | Nada muda |
| 11 a 20 | 10% mais leve |
| 21 a 42 | 20% mais leve |
| 43 ou mais | 30% mais leve |

A carga é arredondada **para baixo** no passo do aparelho e nunca vira zero; sem
carga, o corte vai para as repetições. Como a sugestão olha só o último treino,
na volta seguinte o exercício já não está parado e a progressão normal retoma
sozinha. Abrindo um treino depois de 11 dias ou mais sem treinar nada, um aviso
no topo diz que as sugestões vieram mais leves.

**Estagnação**: três treinos seguidos sem passar o melhor 1RM estimado do treino
anterior a eles sugerem uma semana leve, com 10% menos carga e as mesmas
repetições. Um treino já mais leve no meio (5% ou mais abaixo) zera a conta,
senão a semana leve se pediria de novo logo depois dela mesma.

## Previsão de término

Dentro do treino, a barra do topo diz a que horas ele termina e, se houver
opcionais por fazer, a que horas terminaria sem eles. O ritmo é o tempo de
cronômetro dividido pelas séries feitas, a partir de 3 séries; antes disso, a
mediana das últimas 5 vezes daquele treino; sem histórico, o descanso anotado de
cada série mais 40 s. Se a previsão passa das 2h em que o treino se encerra
sozinho, ela fica laranja. Pausado, não há previsão.

## Os bonequinhos

Cada um dos 110 movimentos tem um boneco de palito fazendo o exercício, em
[js/bonecos.js](js/bonecos.js). São desenhos próprios, escritos à mão como
coordenadas numa grade de 64 × 64; o arquivo inteiro pesa menos que três das
fotos que ele substituiu, e funciona offline sem baixar nada.

**O corpo sai na cor do texto e o aparelho na cor do treino.** Fora de um treino,
onde o acento é neutro, o aparelho fica cinza para não se confundir com o corpo.

É um desenho por movimento, não por aparelho: supino com halteres e com barra
mostram a mesma figura, e o aparelho está escrito ao lado. Exercícios criados
por você não têm desenho e usam o ícone do grupo muscular.

Para mudar um desenho, edite a linha dele: posição da cabeça, linhas do corpo,
aparelho e, se precisar, o deslocamento que centraliza. O `catalog-test` falha se
algum exercício ficar sem desenho ou se um deles passar da borda do quadro.

### O movimento

Na tela do exercício o boneco se mexe, e o toque nele abre a versão grande. Nas
listas ele fica parado. Quem liga *Reduzir movimento* no aparelho vê sempre o
desenho parado.

Cada linha de [js/movimentos.js](js/movimentos.js) é só a segunda pose. O meio do
caminho é calculado girando as articulações, para braço e perna não encolherem,
e o aparelho acompanha a mão. `EM_LINHA` lista os exercícios em que a mão anda
reta (remadas, supinos, puxadas) e `RITMO` os que têm velocidade própria. O
`movimento-test` confere os quadros do meio dos 110.

## O que dá para fazer

- Montar treinos com nome, cor e ícone próprios (as pastas da aba *Treinos*).
- Adicionar exercícios da biblioteca escolhendo equipamento e número de séries,
  ou criar exercícios seus.
- **Anotar carga inicia o treino**: tocar no campo de peso ou repetições, ou
  marcar uma série, liga o cronômetro sozinho — quem registra carga está
  treinando. O botão *Iniciar* continua ali para quem quiser começar antes.
- Iniciar o treino: cronômetro, marcar séries feitas, temporizador de descanso
  com aviso sonoro ao terminar. **A tela fica acesa enquanto o treino roda**
  (Wake Lock, Safari 16.4+), e é liberada ao pausar ou concluir.
- Substituir um exercício no meio do treino (máquina ocupada) mantendo a
  quantidade de séries e o descanso; e reordenar exercícios arrastando pela alça
  no modo de edição.
- Anotar peso, repetições e descanso por série, além de observações por exercício.
- **Calculadora de aquecimento e feeder**: a partir da carga de trabalho,
  sugere 35–50% para aquecimento e 60–75% para feeder, e preenche as séries.
- Classificar cada série: **válida**, **aquecimento**, **feeder** ou **PAP**. Só a
  válida entra em volume, calorias, séries, repetições, recordes e no gráfico de
  evolução — as outras ficam no histórico como preparação.
- Ver o que você fez naquele exercício no treino anterior, série a série, como
  sugestão dentro do campo, com um botão para preencher tudo de uma vez.
- **Sugestão de carga** na tela do exercício: subir, manter e ganhar repetição ou
  baixar. A faixa de repetições e o aumento se ajustam tocando no cartão.
- Anotar o **esforço da série** (quantas repetições ainda sobravam). É opcional e
  desliga em *Ajustes*.
- **Montar a carga com anilhas**: quais anilhas pôr de cada lado, conforme a
  barra e as anilhas que a academia tem.
- **Resumo ao concluir**: tempo, volume, recordes, cargas que mudaram, músculos
  trabalhados e a meta da semana.
- **Compartilhar o treino como imagem** (4:5, pronta para feed e story), pelo
  resumo ou pelo menu do registro. A imagem é desenhada quando a tela abre: no
  iPhone o compartilhamento só sai se for chamado no próprio toque.
- **Nota do treino**: um campo no fim do treino em andamento. Ela vai para o
  registro, aparece no histórico e é lembrada na próxima vez daquele treino.
- **Previsão de término** e **cargas mais leves depois de tempo parado** (ver
  [Como a carga é sugerida](#como-a-carga-é-sugerida)).
- **Calendário do mês** com cada dia na cor do treino feito; o toque abre o
  registro.
- **Mapa do corpo** com os músculos treinados na semana, as séries e a
  **frequência** (quantos dias distintos) de cada um.
- Ver, ao abrir um registro, a **comparação com o treino anterior** do mesmo
  molde: diferença de volume, séries, repetições e carga por exercício.
- Ver a **tendência de carga dos últimos 30 dias** no gráfico do exercício.
- Receber aviso na hora em que uma série supera seu melhor 1RM estimado.
- Corrigir um treino já salvo em vez de só apagar; os números são recalculados.
- Ver a evolução da carga estimada de cada exercício em gráfico.
- Histórico com calorias, volume, séries e repetições.
- **Navegar pelos dias**: a faixa da semana seleciona o dia. Dia sem treino
  mostra o treino planejado; dia com treino mostra os números
  e o que foi feito. Arraste a faixa para trocar de semana.
- **Meta semanal com descanso automático**: quantos treinos foram de quantos, e as
  últimas 8 semanas lado a lado na aba *Evolução*.
- **Plano da semana**: um treino para cada dia, com troca avulsa de um dia só.
- Escolher entre seis temas (*Ajustes → Tema*), do preto puro ao claro.
- Exportar e importar backup em `.json` (*Ajustes*).
- Guardar uma cópia na nuvem e restaurá-la em outro aparelho, se o Firebase
  estiver configurado.
- Reconhecer cada exercício pelo bonequinho fazendo o movimento.

O **peso corporal** (*Ajustes*) serve só para escalar a estimativa de calorias
em `sessionStats` — nada mais depende dele. A conta equivale a cerca de 3,8 METs,
próxima do valor de 3,5 que o [Compendium of Physical Activities](https://cdn-links.lww.com/permalink/mss/a/mss_43_8_2011_06_13_ainsworth_202093_sdc1.pdf)
atribui a musculação de 8–15 repetições. Altura, sexo e idade não entram: o
método MET depende de peso, tempo e intensidade.

## Manutenção

```bash
node tools/make-icons.js                 # regerar ícones (suba o ?v= depois)
node tools/seed.js                       # gerar dados de teste em __seed.html
python -m http.server 8099 &             # servidor local
node tools/shots.js ./__shots            # capturar as telas e checar erros
node tools/foco-test.js ./__shots        # quatro abas e dados antigos
node tools/esquecido-test.js ./__shots   # em que dia o treino esquecido conta
node tools/flow-test.js ./__shots        # percurso completo, com verificações
node tools/features-test.js ./__shots    # recursos avançados, com verificações
node tools/cloud-test.js ./__shots       # backup na nuvem, com Firebase simulado
node tools/theme-test.js ./__shots       # login e temas, com fotos de cada tema
node tools/gym-test.js ./__shots         # trio da academia e análises
node tools/movimento-test.js ./__shots  # os bonequinhos se mexendo
node tools/progressao-test.js ./__shots  # sugestão de carga, anilhas, resumo e calendário
node tools/inteligencia-test.js ./__shots  # tempo parado, estagnação, previsão, nota e imagem
node tools/catalog-test.js ./__shots     # catálogo, bonequinhos e migração
node tools/logging-test.js ./__shots     # busca e início automático
node tools/habits-test.js ./__shots      # abas, descanso e meta da semana
node tools/dias-test.js ./__shots        # navegação por dia e cores
node tools/calc-test.js ./__shots        # descanso global e calculadora
node tools/folhas-test.js ./__shots      # folhas com o teclado aberto
node tools/plano-test.js ./__shots       # plano da semana e troca de um dia
node tools/desktop-test.js ./__shots     # coluna lateral e alinhamento em tela larga
```

O Chrome é procurado em `CHROME` (variável de ambiente) e depois nos caminhos
padrão. Cada teste usa a própria porta, então dá para rodar vários ao mesmo
tempo desde que cada um tenha o seu diretório temporário.

Todos usam um perfil do Chrome em caminho curto (`%TEMP%\gymnotion-chrome`)
de propósito: o `CacheStorage` acrescenta cerca de 100 caracteres ao caminho do
perfil e, numa pasta funda, o Windows estoura o limite de 260 — toda escrita em
cache passa a falhar com *"Entry already exists"* e o service worker parece
quebrado sem estar. Se for mudar a pasta do perfil, mantenha o caminho curto.

Todos saem com código diferente de zero se qualquer erro ou aviso aparecer no
console. O `flow-test.js` ainda verifica o comportamento: cria um treino do zero,
busca exercícios, anota 60 kg x 10, conclui o treino e confere que o volume, a
contagem da semana e o `localStorage` bateram.

## Temas

Seis: **Escuro** (padrão), **Preto**, **Grafite**, **Meia-noite**, **Sépia** e **Claro**. O
tema muda só a base — fundo, cartões e texto. A cor de cada treino continua
mandando em botões, cronômetro, anéis, gráficos e marcadores, em qualquer tema.

Cada tema é um bloco `:root[data-tema="..."]` em [css/style.css](css/style.css)
que redefine as variáveis de base. As camadas neutras (`--fill-1` a
`--fill-forte`) são brancos translúcidos nos temas escuros e **pretos**
translúcidos no claro — senão sumiriam sobre fundo claro.

O tema claro tem uma limitação do iOS: o app é instalado com a barra de status
translúcida e texto branco, e isso não muda depois. Sobre fundo claro o relógio
sumiria, então esse tema reserva uma faixa escura na altura da barra de status.

Para adicionar um tema: crie o bloco no CSS e acrescente uma entrada em `TEMAS`
(em [js/store.js](js/store.js)). Para remover, apague os dois.

## O tema padrão

O padrão é o **Escuro** (id interno `ardosia`, mantido para não perder a escolha
de quem já usava). `settings.temaEscolhido` só liga quando alguém escolhe um tema
na mão; até lá, o app acompanha o padrão quando ele muda.

## Barra de abas: o que sobrou de duas correções antigas

Dois problemas diferentes, com causas diferentes, resolvidos quando a barra
ainda era uma faixa colada na borda. As duas correções continuam valendo para a
cápsula que a substituiu.

**O último registro ficava escondido.** A barra é `position: absolute`, logo sai
do fluxo e a lista ia até o fim da tela por baixo dela. A classe `com-abas` nas
telas de aba reserva a altura da barra no `padding-bottom` da lista; só elas
pagam esse espaço. Nas telas empilhadas, que não têm barra, o aviso de
descanso desce para o rodapé (`.rest-bar.baixa`).

**Sobrava uma faixa vazia embaixo, mas só no iPhone.** O `safe-area-inset-bottom`
vale 34px no aparelho e **0 no navegador**, então o defeito era invisível em
teste. Reservar os 34px inteiros empurrava os ícones para cima e deixava a faixa
preta à mostra. Agora `--tabbar-pb` reserva metade disso, o que mantém o
indicador de gesto livre sem o vazio: a barra caiu de 82px para 61px e os ícones
chegaram a 27px da borda, contra 46px antes.

Para ver isso em teste é preciso simular o inset — `habits-test.js` injeta
`--safe-b: 34px` antes de medir, senão a folga daria zero e o teste passaria com
o defeito no lugar.

## O teclado do iOS cobre a tela, não a encolhe

Num PWA em tela cheia, abrir o teclado **não muda o tamanho da página**: o
layout continua achando que tem os 852px do iPhone 15 Pro, e o teclado
simplesmente se deita por cima dos ~336px de baixo. Uma folha centralizada
segue centrada na tela inteira — e some atrás do teclado justamente quando se
está digitando nela.

Medido numa folha alta, antes da correção: o botão *Salvar* ficava em
y=665 com apenas 516px visíveis, ou seja, **149px atrás do teclado**.

A `visualViewport` é a única API que enxerga o que sobrou. Ao abrir qualquer
folha, `seguirTeclado()` prende o fundo escuro a ela (`top`, `height`) e
acompanha `resize`/`scroll`; a folha passa a se centrar no espaço visível, não
na tela. Vale para todas as folhas, inclusive as de ajuste que já existiam.

[tools/folhas-test.js](tools/folhas-test.js) sombreia `visualViewport.height` e
dispara o evento de `resize`, que é exatamente o que o Safari faz, e verifica
que a folha inteira e os botões continuam alcançáveis.

## A preparação segue a carga de trabalho

Aquecimento, feeder e PAP são função da série válida: subiu a carga, eles sobem
junto. Isso era trabalho de abrir a calculadora e apertar Aplicar — e quem
esquecia aquecia para o peso da semana passada. Agora acontece sozinho, no
momento em que a carga de trabalho muda.

**A escala é por razão, não por porcentagem.** Cada série de preparo é
multiplicada pela mesma razão em que a carga mudou, em vez de recalculada pela
porcentagem da receita. É o que faz um ajuste à mão sobreviver: quem baixou o
aquecimento para 35% continua em 35% depois de subir a série de trabalho. Só
quando não há razão de onde partir — a carga era zero, ou a série de preparo
está vazia — é que vale a porcentagem padrão. Isso dá de brinde o caso de
estreia: anotar a carga num exercício com preparo vazio preenche o preparo.

**Três coisas que ela não faz:**

- **Não cria série.** Ela ajusta o preparo que existe. Criar aquecimento do nada
  porque alguém digitou um peso seria a calculadora se abrindo sozinha.
- **Não toca em série marcada como feita.** Reescrever o peso dela seria mentir
  sobre o que foi levantado.
- **Não vale na correção de um registro.** Corrigir o que ficou anotado errado
  tem de mudar exatamente o que se digita; recalcular ali inventaria um peso que
  ninguém fez.

Vale nos dois sentidos. O pedido foi para quando a carga sobe, que é o caso de
todo dia, mas descer e deixar o aquecimento pesado demais é o erro mais caro dos
dois.

Os campos são reescritos **no lugar**, sem redesenhar a tela: isso acontece no
meio da digitação, e reconstruir fecharia o teclado. O campo em foco fica de
fora — ninguém tem o peso trocado embaixo do cursor. As linhas mexidas piscam
uma vez e um aviso curto diz o que aconteceu: número que muda sozinho sem
explicação é o tipo de coisa que faz perder a confiança no app.

Um detalhe que virou bug e voltou: o repintar acerta o campo pela posição na
lista de séries **daquele exercício**, e não pela posição na tela. Procurando
`.set-row` na tela inteira, funcionava na tela do exercício e escreveria na
linha errada em qualquer tela que juntasse exercícios.

## Calculadora de aquecimento e feeder

Na tela do exercício. Pega a carga de trabalho — a maior série válida, ou a do
último treino — e aplica as faixas: **35–50%** para aquecimento, **60–75%** para
feeder.

Com mais de uma série do mesmo tipo, os valores **escalonam dentro da faixa** em
vez de repetir o mesmo número: dois aquecimentos com 100 kg de trabalho viram
35 e 50 kg, três viram 35, 42,5 e 50. As cargas caem no múltiplo de 2,5 kg mais
próximo, que é o menor salto montável com anilhas de 1,25 de cada lado.

**Ela cria as séries, não só preenche.** Na primeira versão o botão apenas
gravava a carga nas séries já marcadas como A ou F — e num exercício recém
montado, onde todas são válidas, ele nascia desabilitado e parecia quebrado: só
funcionava para quem tivesse marcado cada série na mão antes de abrir a
calculadora, que é justamente o trabalho que ela deveria poupar.

São **duas receitas fechadas**, e a decisão que interessa é só quanta
preparação:

| | Aquecimento | Feeder | PAP |
| --- | --- | --- | --- |
| **Completo** | 1 × 12 reps, 35–50% | 1 × 5 reps, 60–75% | 1 × 1 rep, carga de trabalho |
| **Feeder + PAP** | — | 1 × 5 reps, 60–75% | 1 × 1 rep, carga de trabalho |

O PAP sobe com a **carga de trabalho** e uma repetição só: o objetivo dele é
potencializar com a carga real, não somar volume.

*Aplicar* deixa o exercício exatamente com a receita escolhida — cria o que
falta, **tira o que não faz parte dela** e grava cargas e repetições. A nota
acima do botão diz de antemão o que vai acontecer, e a folha veste a cor do
treino: ela nasce fora da tela dele e não herdaria o acento sozinha.

As séries criadas herdam o descanso da série de trabalho e vão para a frente da
lista, na ordem em que se faz: aquecimento, feeder, PAP, trabalho. Essa
reordenação **só acontece com o exercício intocado**: se alguma série já foi
marcada como feita, remexer na ordem do que já passou seria pior que a bagunça,
então a série nova entra no fim.

## As três colunas da série não pedem a mesma largura

Peso, repetições e descanso dividiam a linha em partes iguais, e um peso de três
dígitos com meio quilo — `127,5` — **não cabia**: o texto pedia 42px e o campo
tinha 41. Repetição quase nunca passa de dois dígitos, então a divisão igual
gastava no lugar errado. Agora o peso leva `flex: 1.35` e as repetições `.85`,
com recuo e rótulo de unidade mais apertados.

Os espaçadores do cabeçalho passaram a copiar o que existe antes e depois dos
campos na linha — o check mais a marca do tipo de um lado, o kebab do outro —,
senão os títulos ficavam até 31px fora das colunas que nomeiam.

`logging-test.js` mede a **largura real do texto** num canvas com a fonte do
campo. `scrollWidth` não serve aqui: num input ele nunca fica abaixo do
`clientWidth`, então um texto quase estourando lê igual a um que sobra.

## A barra de descanso vive fora das telas

Ela era montada dentro de cada tela, e o relógio precisava **reconstruir a tela**
para atualizar o número. Na biblioteca não havia barra nenhuma, então o
`globalTick` reconstruía a tela inteira a cada segundo — o que destruía o campo
de busca em foco e fechava o teclado do iPhone no meio da digitação.

Agora ela é um elemento único preso ao `#app`: troca só o próprio texto, nunca
reconstrói nada, e de quebra acompanha o usuário para qualquer tela.

## Início automático ao anotar

Tocar no campo de peso ou de repetições de um exercício, quando não há treino
rodando, inicia a sessão. A sutileza está em **não reconstruir a tela** nesse
momento: no iPhone isso fecharia e reabriria o teclado no meio da digitação. Em
vez disso, a série de destino é resolvida na hora da escrita (`alvoSet` em
[js/app.js](js/app.js)) — se a sessão começou com a tela aberta, o valor cai na
sessão em vez do molde do treino, sem nada piscar.

Não inicia sozinho em dois casos: tocar no campo de **descanso** (não é registro
de esforço) e quando **outro treino** já está em andamento.

Nota para quem for testar: o Chrome headless não dispara o evento `focus` quando
o documento não tem foco — `.focus()` muda o `activeElement` em silêncio. Os
utilitários usam `Emulation.setFocusEmulationEnabled` por causa disso.

## Trocar o ícone

A arte fica em `icons/icone.jpeg`. O gerador detecta o retângulo do desenho e
recorta a margem preta em volta — o iOS aplica a própria máscara arredondada, e
sem o recorte o desenho ficaria pequeno dentro de uma moldura dupla. O
`apple-touch-icon` sai em PNG; os tamanhos grandes, que só o manifest usa, saem
em WebP, porque a arte tem gradiente e o PNG de 512 pesava 179 KB contra 12 KB.

Depois de rodar `node tools/make-icons.js`, **suba o `?v=` em três lugares**: [index.html](index.html), [manifest.webmanifest](manifest.webmanifest)
e a lista `ASSETS` do [sw.js](sw.js). O Safari guarda o `apple-touch-icon` por
muito tempo e ignora `Cache-Control`, então trocar o arquivo sem trocar a URL faz
o iPhone continuar exibindo o ícone antigo ao adicionar à tela de início.

## Limites conhecidos

- Os dados vivem só naquele iPhone: não há conta nem servidor. Trocar de
  aparelho, perdê-lo, limpar os dados de site no Safari ou remover o app da tela
  de início apaga tudo — por isso o backup existe. A regra dos 7 dias do iOS
  (ITP), que apaga `localStorage` de sites parados, **não** se aplica: a Apple
  isenta apps adicionados à tela de início ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)).
- O app instalado tem armazenamento separado do Safari. Anotar pelo navegador e
  depois abrir pelo ícone mostra dados diferentes — use sempre pelo ícone.
- As calorias são estimativa grosseira (tempo de treino ajustado pelo peso
  corporal, mais uma parcela do volume levantado), não medição.
- Os bonequinhos são genéricos: mostram o movimento, não o aparelho da sua
  academia.
