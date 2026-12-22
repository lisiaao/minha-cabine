# Minha Cabine

Aplicativo web de cabine fotográfica. Captura três fotos pela câmera do navegador, permite ajustar o enquadramento, personalizar a moldura e exportar a composição em PNG. As imagens são processadas localmente no navegador.

## Arquivos

- `index.html` — estrutura e controles da aplicação.
- `styles.css` — identidade visual e layout responsivo.
- `app.js` — câmera, captura, editor, modelos, posicionamento e exportação.

## Executar localmente

O acesso à câmera exige contexto seguro (`https://`) ou `localhost`. Não abra o arquivo HTML diretamente com `file://` para testar a câmera.

Com Python instalado, dentro da pasta do projeto execute:

```bash
python -m http.server 8000
```

Abra `http://localhost:8000` no navegador. Para testar em outro dispositivo, publique no GitHub Pages ou use um túnel HTTPS.

## Publicar gratuitamente no GitHub Pages

1. Crie um repositório público chamado `minha-cabine` em https://github.com/new.
2. Envie `index.html`, `styles.css`, `app.js` e `README.md` para a raiz do repositório.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**.
5. Escolha a branch `main` e a pasta `/ (root)`, depois clique em **Save**.
6. Aguarde a publicação. O endereço será `https://SEU-USUARIO.github.io/minha-cabine/`.

O navegador pedirá permissão para usar a câmera na primeira vez. A permissão deve ser concedida pelo usuário. A câmera depende de HTTPS no endereço publicado.

## Recursos desta versão

- Captura de três fotografias com contagem regressiva.
- Refazer qualquer uma das três fotos.
- Arrastar cada fotografia dentro da moldura para ajustar o enquadramento.
- Controle de zoom individual e botão para centralizar a foto selecionada.
- Modelos: clássico, momentos especiais, ingresso de cinema, teatro, Natal, aniversário, Páscoa, Dia dos Namorados e retrô.
- Formatos de moldura: tira clássica, ingresso/ticket, cartaz de cinema e Polaroid.
- Orientação vertical e horizontal.
- Personalização de cores, título, mensagem, fonte, tamanho e espaçamento.
- Emojis e textos livres que podem ser adicionados, arrastados, redimensionados e excluídos.
- Exportação da tira completa em PNG.

## Privacidade e observações

- As fotos ficam na memória da página e não são enviadas a um servidor.
- Ao fechar ou atualizar a página, as fotos capturadas são perdidas; salve a imagem antes de sair.
- A qualidade final depende da câmera e da resolução capturada pelo dispositivo.
- As fontes do Google Fonts são carregadas pela internet; se estiver offline, o navegador usará fontes substitutas.


## Minha Cabine 3.0

Novidades:
- Biblioteca visual de modelos com filtros por categoria: clássicas, comemorações, românticas e cinema/retrô.
- Cartões de modelos com aplicação imediata e descrição do tema.
- Importação de moldura PNG transparente, processada localmente no navegador.
- Controle de opacidade da moldura personalizada.
- A moldura PNG é composta por cima das fotografias e dos elementos, permitindo criar bordas decorativas com áreas vazadas.

### Como usar a moldura PNG
1. Prepare uma arte PNG com fundo transparente.
2. Deixe transparentes as áreas em que as fotografias devem aparecer.
3. No editor, escolha **Escolher moldura PNG**.
4. Ajuste a opacidade e confira a prévia.
5. Baixe a tira normalmente. A moldura será incorporada ao PNG final.

Recomendação: crie a moldura na mesma proporção da composição final (vertical 760 × 1500 ou horizontal 1500 × 760) para obter o melhor encaixe. A imagem é carregada no próprio navegador e não é enviada para servidor.


## Minha Cabine 4.0 — atualização visual e importação de imagens

- Cada tema ganhou decoração própria: Hollywood, ticket, Natal, aniversário, Páscoa, Dia dos Namorados, retrô, rosa e clássico.
- O seletor de moldura agora aceita imagens do dispositivo em vez de filtrar somente PNG.
- Formatos comuns como PNG, JPG/JPEG, WEBP, GIF, BMP e AVIF são aceitos quando o navegador consegue decodificá-los. HEIC/HEIF depende do suporte do navegador/dispositivo.
- O arquivo é processado localmente no navegador e não é enviado a um servidor.
- A arte importada mantém sua proporção e é centralizada sobre a composição.
- PNG/WEBP com transparência são recomendados para molduras com janelas; JPG funciona como uma imagem completa sobre a tira.

### Atualizar o deploy
Substitua `index.html`, `styles.css`, `app.js` e `README.md` no repositório conectado à Vercel e aguarde a nova implantação.
