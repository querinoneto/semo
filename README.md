# Semo

Jogo gratuito, em português, para aprender Esperanto brincando.

Cada planta é uma palavra simples, substantivo ou verbo, sem afixos. A pessoa cultiva 40 plantas em 10 canteiros, conhece os afixos aos poucos durante os exercícios, descobre as palavras que nascem de cada raiz e, no fim, emite um certificado.

## Como jogar

- **Cultivar:** toque na planta da vez para aprender palavras novas.
- **Praticar:** Pares, Montar, Memória, Frases e Chuva usam tudo o que já foi aprendido.
- **Enfeitar:** a partir do canteiro 2, conquistas rendem enfeites e cenários para o jardim. Toque em um enfeite para trocar.
- **Mapa:** mostra a trajetória pelos canteiros.

## Progressão

Cada planta se faz numa lição só, que rende 5 sementes. Ela traz um afixo ou uma regra de frase; quatro plantas trazem dois afixos, e o segundo só aparece depois de três perguntas sobre o primeiro. `PLANO` guarda a ordem dos afixos: cada um chega quando já há três palavras, de raízes cultivadas, em que se aplica. `QTD` e `QTA` definem quantas perguntas há ao plantar e ao rever. A primeira revisão da planta fixa o que ela ensinou. Até dezembro de 2026 havia uma segunda lição, a de adubar, que rendia a quinta semente; `semAdubo` acerta o progresso de quem parou no meio.

Nada é cobrado sem ter sido ensinado: quando uma frase para completar ou montar traz palavra que a pessoa ainda não viu, `dica()` mostra o sentido dela antes da tarefa. O botão ? fica amarelo depois de um erro, e um balão o aponta no segundo erro da partida.

Em todos os canteiros, as 4 plantas rendem 20 sementes, e as que faltam vêm das práticas e dos dias de sol. Rever ou regar uma planta não rende. Para abrir um canteiro novo é preciso ter as 4 plantas do anterior, as sementes que ele custa e nenhuma planta com sede. O preço fica em `CUSTO`: 25 sementes para os canteiros 2 e 3, 30 para o 4 e o 5, 35 para o 6, o 7 e o 8 e 40 para o 9 e o 10. `PAGOU()` soma o que já se gastou, para a junção entre dois aparelhos. Nos canteiros já abertos, nada disso impede de seguir plantando. No último, plantar as 4 conclui o curso.

## Práticas, enfeites, dias de sol e desafios

Pares e Montar rendem 1 semente; Memória e Frases, 3 até o canteiro 4 e 2 a partir do 5 (`vale()`). A prática que acaba de ser feita descansa 30 minutos e volta antes se a pessoa fizer outra ou abrir um canteiro (`S.pr`, `fechada()`).

A chuva abre três vezes por dia (`JAN`), das 6h às 8h, das 12h às 14h e das 18h às 20h, no horário de Brasília, seja qual for o fuso do aparelho, com uma partida em cada vez. A entrada custa 5 sementes e sai no começo da partida (`entra()`): quem vence recebe as 5 de volta e mais 5; quem perde ou sai no meio fica sem elas. `S.ct.pe` soma o que se deixou na chuva, para a junção entre dois aparelhos não devolver, e `S.ct.cd` guarda o dia e a vez da última partida. Para o admin (`dono()`), ela não fecha nem cobra. A janela da chuva oferece um lembrete diário: nos aparelhos da Apple, abre um arquivo de `lembretes/`; nos outros, a Agenda do Google já preenchida.

Com o certificado emitido (`livre()`), as sementes deixam de existir para a pessoa: o contador some, nada custa nem rende, as práticas não descansam e a Chuva fica sempre aberta, sem entrada. Enfeites e desafios seguem como antes. Quem apaga o próprio progresso perde também o certificado e recomeça do zero, com sementes: o servidor reconhece o recomeço por `estado.r` (`banco/27-recomeco.sql`).

Enfeites, dias de sol e desafios ficam no bloco `JARDIM`, em `index.html`. Enfeites e desafios não rendem sementes. Dos dias de sol, rendem o 2º (1 semente), o 3º (2) e o 7º (3), conforme `SOLS`.

- **Enfeites (`ENF`) e cenários (`CEN`):** cada um tem o canteiro a partir do qual vale (`c`, do 2 ao 9) e a conquista que o libera (`q`: abrir o canteiro, dias de sol, desafios terminados, partidas sem erro ou vitórias na Chuva, contadas em `S.ct.vc`; o Pavão só é dado pelo admin a quem colabora, em Pessoas). O admin usa todos, sem precisar da conquista. Há quatro lugares (cenário, céu, jardim e cerca), e só cabe um enfeite em cada, para a tela não ficar cheia. `arruma()` mede o espaço livre em cada tela e põe cada coisa no lugar dela: o enfeite do jardim pisa na crista do morro, à esquerda; avião, pipa e balão atravessam o céu por uma rota calculada (`rota()`), que passa embaixo do sol; o arco-íris (`arco()`) fica no meio e é o maior que cabe atrás do morro; o que é do cenário (barco, coqueiro, pinheiros) vai à direita. No celular em pé, o sol fica na linha do logotipo, e o céu inteiro sobra para os enfeites. Quem não tem o Pavão pode vê-lo no próprio jardim (`noJardim()`), sem que nada seja salvo. Toda vez que a camada é redesenhada, `assenta()` precisa rodar em seguida: sem medida, o enfeite não aparece. Um toque no pavão do jardim abre a apresentação em tela cheia (`exibe()`), e outro toque encerra a imagem e o som. No buquê, o do jardim fica no chão, ao lado do vaso. O enfeite novo entra sozinho se o lugar estiver vazio. Os nomes em Esperanto são gravados por `ferramentas/grava-enfeites.py`.
- **Dias de sol:** `S.di` guarda os dias em que se jogou, e `solDe()` deduz a sequência. A pessoa começa com um guarda-chuva e ganha outro a cada 7 dias (no máximo dois); cada um protege um dia de falta. Para quem tem menos de 14 anos, os dias só se somam e nada se perde.
- **Desafio do dia:** trazido pelo Querino (`PES.querino`, com cabeça própria em `cabEu()`) e sorteado por `visita()` entre os que a pessoa pode cumprir naquele dia.
- **Chuva (`K.chuva`):** vence quem salva o total de gotas antes de perder as três vidas; cada resposta errada ou gota que cai leva uma, e as gotas caem cada vez mais depressa. Nenhuma palavra cai duas vezes na mesma partida; quem ainda conhece poucas palavras joga com menos gotas. As gotas são salvas na ordem em que caíram: só vale a mais antiga (`.vez`, em amarelo), e tocar na resposta de uma posterior não resolve nem custa vida. Quem perde vê “Quase lá!” em fundo vermelho e laranja (`#lesson.perdeu`, `.quase9`), com o som `quase`. A cada gota nova, `sorteia()` troca de uma vez todas as respostas que não são de nenhuma gota no ar e põe a certa em um lugar qualquer entre elas: não há ordem a decorar, e o botão que muda não entrega a resposta.

`S.en` são os enfeites ganhos, `S.us` os escolhidos, `S.ct` os contadores, `S.vi` o desafio do dia e `S.pr` a última prática. `junta()` diz como cada um se combina entre dois aparelhos.

## Frases, textos e memória de erros

As frases crescem com o jardim. Do terceiro canteiro em diante, parte dos exercícios dá lugar a `TEXTOS`: textos de duas ou três frases com uma lacuna (canteiros 3 a 5), conversas em que falta uma palavra e, depois, uma fala inteira (6 a 8), e parágrafos e cartas com duas ou três lacunas (9 e 10). São dois por planta: um aparece ao plantar e o outro, na primeira revisão da planta. Tocar em uma palavra mostra o sentido dela; a tradução completa só vem depois da resposta. Quem erra recebe outro texto, e não o mesmo.

O jogo acompanha o que cada pessoa erra. `S.k` guarda, por palavra, afixo, regra e frase, a quantidade de respostas, a dificuldade (os erros recentes pesam mais) e a hora de revisar. `culpa()` compara a resposta com a certa para saber se o erro foi da palavra, do afixo ou da regra. `peso()` ordena os exercícios: primeiro o que a pessoa mais erra, depois o que está na hora de revisar, e só então o resto. O que ela acertou volta em intervalos cada vez maiores. O erro volta na mesma lição de outro jeito, no máximo duas vezes, ou três se a palavra ainda não foi aprendida.

## Contas e privacidade

As contas usam o Supabase Auth, com e-mail e senha ou com a conta Google. O progresso fica na tabela `progresso`, e as regras do banco (`banco/01-progresso.sql`) só deixam cada pessoa ler e gravar a própria linha. O site não recebe nem guarda a senha: ela vai direto ao Supabase, que armazena só o hash.

O navegador mantém uma cópia do progresso para dar para jogar sem internet. Quando a conexão volta, as duas versões são juntadas. A pessoa pode apagar o progresso ou a conta inteira no próprio jogo.

O cadastro pede o Estado e a cidade (ou o país e a cidade, fora do Brasil), guardados com o nome, nos dados da conta. A lista de municípios está em `cidades.json`, e a pessoa corrige os dela, o nome e a idade em “Dados pessoais”. A data de nascimento não é guardada: corrigi-la muda só a faixa de idade (`banco/25-corrige-idade.sql`). Quem tem menos de 14 anos não muda a própria faixa.

Quem tem menos de 14 anos precisa da autorização do responsável, no modelo que o Duolingo usa para menores de 13. O cadastro pede a data (que não sai do aparelho) e, nesse caso, o e-mail do responsável; a pessoa entra com nome de usuário, guardado como `jogador+nome@semo.app.br`, endereço que não recebe nada. A função `responsavel` envia o link da página `responsavel.html`, em que o adulto autoriza, acompanha, muda o limite por dia ou apaga a conta. Tudo fica em `banco/20-menores.sql` e `banco/21-quatorze.sql`: a tabela `menores` manda, e não os dados da conta; sem autorização, o banco não aceita progresso, e em 7 dias a conta é apagada. De 14 a 17 anos, a conta abre na hora, sem responsável nem limite de tempo. Todas as contas de menores de 18 ficam fora das novidades, da planilha da Liga e da oferta do livro; nas de menores de 14, as plantas também não murcham. O e-mail de quem tem menos de 18 anos não chega à área do admin, às planilhas nem à cópia externa (`banco/22-email-do-menor.sql`): fica só na conta, para entrar e recuperar a senha.

Por enquanto, a página inicial mostra só “Entrar”: a criação de contas é por convite. Quem foi convidado chega ao cadastro pelo link do e-mail (`?criar`) ou por “Entrar” e “Tenho um convite”, e o banco recusa os demais. Para o botão “Criar conta” voltar, troque `SO_CONVITE` por `false` em `index.html`.

As novidades por e-mail só chegam a quem autoriza, em uma caixa separada do cadastro (sempre desmarcada), no menu da conta ou no campo de e-mail da página inicial. A tabela `novidades` (`banco/05-novidades.sql`) guarda a data, a origem e a versão do texto aceito. Toda mensagem deve levar o link `emails.html?c=CHAVE` da pessoa, que confirma ou cancela a inscrição sem precisar entrar.

A chave que aparece em `index.html` é a pública (`sb_publishable_`), feita para ficar no navegador.

A [Política de Privacidade](privacidade.html), os [Termos de Uso](termos.html) e a página [Excluir conta](excluir-conta.html) fazem parte do site. Ao mudar a política ou os termos, atualize a data nas páginas e a constante `TERMS` em `index.html`.

## Cópia de segurança e e-mails

O banco guarda uma cópia diária das contas e do progresso (`banco/07-copia.sql`). `select copia.restaurar()` traz de volta só o que falta, sem mexer no que existe. Quem apaga a conta sai também dessa cópia.

A área do admin fica em `painel.js` e `painel.css`, carregados só quando ela é aberta. Abre no Início, com os números do dia, o que está esperando o admin, dois gráficos e quem jogou por último; no celular, o Início fica na mesma tela do menu. As outras telas são Pessoas (busca, filtros, ordem e uma ficha para cada conta, onde também se dá o Pavão aos colaboradores), Dados, Relatos, E-mails, Recado no jogo, Bilhete e Livro, mais duas chaves (jogo no ar e criação de contas). Tudo passa por funções do banco que conferem quem está pedindo (`banco/10` e `15` a `19`).

A tela Dados fica em `dados.js`. O banco manda uma linha por conta (`admin_base`), e o aparelho do admin filtra, cruza e desenha: resumo, lugares, uso, retorno, curso, dificuldades, cruzamento livre e planilha. Todo quadro pode ser baixado em CSV. A planilha para a Liga Brasileira de Esperanto traz só quem aceitou a versão 4.0 dos Termos, com as colunas previstas na cláusula 8.9 da Política.

Os e-mails automáticos (7 dias sem jogar, repetido a cada semana, e o agradecimento pelo certificado) são escolhidos pelo banco e enviados por `banco/funcoes/automaticos.ts`. O relógio do banco chama a função de hora em hora, com uma senha que serve uma vez só. Só recebe quem autorizou as novidades, e toda mensagem leva o link de cancelamento.

A lista de inscritos fica na área do admin, em “E-mails” e “Inscritos”, com busca, filtro por origem, retirada e planilha (`admin_novidades`). As novidades são enviadas pela área do admin, por meio da função `banco/funcoes/novidades.ts` e do Brevo (`banco/08-envio.sql`). As chaves do serviço ficam nos segredos do Supabase, nunca aqui.

“Esqueci minha senha” usa a função `banco/funcoes/senha.ts`, com os limites de pedidos em `banco/14-senha.sql`. O modelo visual de todos os e-mails está em `banco/funcoes/carta.ts`, publicado junto com cada função.

## Código

É uma página estática, sem etapa de compilação: basta abrir `index.html` por um servidor web.

As fontes Baloo 2 têm licenças próprias, na pasta `fonts`.

O trecho de *La Vojo*, de L. L. Zamenhof (1896), está em domínio público.

Os efeitos sonoros são criados pelo próprio navegador.

As palavras e as frases são faladas pela voz Spomenka, em Esperanto, do sintetizador livre [RHVoice](https://github.com/RHVoice/RHVoice). A voz foi feita a partir das gravações de Spomenka Štimec, com áudio de Sergey Parshakov e Tomasz Bilecki e treinamento de Zvonimir Stanecic ([licença GPL v3](https://github.com/RHVoice/spomenka-epo)). Os arquivos ficam em `voz/`: um por palavra e um por frase.

## Autoria

Projeto criado e mantido por José Querino de Macêdo Neto.

## Voz: a sílaba forte

Os áudios de `voz/` saem do RHVoice (voz Spomenka) com a correção de `ferramentas/voz-acento.patch`. No original, a regra de sílabas não reconhece as vogais do Esperanto: cada palavra vira uma sílaba só, e a força cai na primeira. A correção divide as sílabas e, com `SEMO_ACENTO="4.5,5,1.7,2.5,0.8"`, deixa a penúltima mais aguda, mais longa e mais intensa do que as outras.

Os textos e as conversas são gravados por `ferramentas/grava-textos.py`, em arquivos como `voz/g_amikt0.mp3`. Nas conversas, a voz é a mesma, com um tom um pouco diferente para cada personagem.

## Páginas /livro e /doe

`livro/index.html` apresenta o livro digital e leva ao pagamento; `doe/index.html` recebe doações. As duas usam `loja.css` e `loja.js` e leem do banco (`vitrine()`) o que o admin salvou em Livro e em Doações. Sem endereço de compra ou sem chave Pix, a página oferece uma inscrição de aviso por e-mail. O código Pix é montado no próprio aparelho, no padrão do Banco Central, e vira QR Code com `qr.js` (qrcode-generator, licença MIT).

### Doações (`banco/29-doacoes.sql`)

Quem doa cria uma doação pendente (`doacao_criar`) e recebe um código, que segue no identificador do Pix. Só as pagas entram na meta, e só aparece na lista quem autorizou. A página busca a meta de novo sozinha. Uma doação vira paga de dois jeitos: o admin toca em "Recebi", ou o serviço de pagamento avisa a função `doacao` (`banco/funcoes/doacao.ts`).

Para ligar a API de pagamento:

1. em `banco/funcoes/doacao.ts`, acrescentar o serviço em `PROVEDORES`: `cobra` cria a cobrança e `le` confere a assinatura e traduz o aviso. Publicar sem verificação de JWT;
2. gravar os segredos da função: `DOACAO_PROVEDOR`, `DOACAO_SEGREDO` (24 caracteres ou mais) e as chaves do serviço;
3. cadastrar no serviço o endereço de aviso `https://pxnztbxmgfixhxekggvt.supabase.co/functions/v1/doacao/aviso`;
4. gravar `doar.api = true` nos ajustes do jogo, para a página passar a usar a cobrança do serviço.
