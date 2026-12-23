# Semo

Jogo gratuito, em português, para aprender Esperanto brincando.

Cada raiz do idioma é uma semente. A pessoa cultiva 40 plantas em 10 canteiros, descobre as palavras que nascem de cada raiz e, no fim, emite um certificado.

## Como jogar

- **Cultivar:** toque na planta da vez para aprender palavras novas.
- **Praticar:** Pares, Montar, Memória e Frases usam tudo o que já foi aprendido.
- **Mapa:** mostra a trajetória pelos canteiros.

## Contas e privacidade

As contas usam o Supabase Auth, com e-mail e senha ou com a conta Google. O progresso fica na tabela `progresso`, e as regras do banco (`banco/01-progresso.sql`) só deixam cada pessoa ler e gravar a própria linha. O site não recebe nem guarda a senha: ela vai direto ao Supabase, que armazena só o hash.

O navegador mantém uma cópia do progresso para dar para jogar sem internet. Quando a conexão volta, as duas versões são juntadas. A pessoa pode apagar o progresso ou a conta inteira no próprio jogo.

A chave que aparece em `index.html` é a pública (`sb_publishable_`), feita para ficar no navegador.

A [Política de Privacidade](privacidade.html), os [Termos de Uso](termos.html) e a página [Excluir conta](excluir-conta.html) fazem parte do site. Ao mudar a política ou os termos, atualize a data nas páginas e a constante `TERMS` em `index.html`.

## Código

É uma página estática, sem etapa de compilação: basta abrir `index.html` por um servidor web.

As fontes Baloo 2 e Atkinson Hyperlegible têm licenças próprias, na pasta `fonts`.

O trecho de *La Vojo*, de L. L. Zamenhof (1896), está em domínio público.

## Autoria

Projeto mantido pela Liga Brasileira de Esperanto (BEL). Criado por José Querino de Macêdo Neto, fundador do Semo.
