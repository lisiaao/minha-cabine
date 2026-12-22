# Minha Cabine 5.0

Aplicativo web de cabine fotográfica. Captura três fotos pela câmera do navegador, permite ajustar o enquadramento, personalizar a composição e exportar em PNG. As fotografias são processadas localmente no navegador.

## Arquivos do projeto

- `index.html` — estrutura e controles.
- `styles.css` — identidade visual e layout responsivo.
- `app.js` — câmera, captura, modelos, composição, camadas e exportação.

## Novidades da versão 5.0

- Reservas maiores para cabeçalhos, laterais e rodapés nos temas decorados.
- Ajustes de geometria para que fotografias não cubram os enfeites laterais de Hollywood, tickets e temas comemorativos.
- Remoção de títulos/elementos automáticos duplicados que provocavam textos e emojis sobrepostos.
- Textos de dedicatória passam a ocupar uma faixa inferior reservada, sem disputar o mesmo espaço com os títulos decorativos dos temas.
- Emojis e textos livres continuam sendo adicionados como elementos independentes, arrastáveis e redimensionáveis.
- Molduras importadas são aplicadas em camada frontal e ajustadas ao canvas completo.
- Verificação de transparência na imagem importada. O editor avisa quando o arquivo não tem áreas transparentes detectáveis ou quando sua proporção difere da composição.
- Mantida a captura de três fotos, o ajuste de zoom/posição, os modelos prontos, a orientação vertical/horizontal e a exportação PNG.

## Executar localmente

A câmera exige um contexto seguro (`https://`) ou `localhost`. Não abra o arquivo HTML diretamente com `file://`.

Com Python instalado, dentro da pasta do projeto execute:

```bash
python -m http.server 8000
```

Abra `http://localhost:8000` no navegador.

## Atualizar no GitHub e Vercel

1. Faça backup ou crie uma branch antes de substituir os arquivos.
2. Abra o repositório `minha-cabine` no GitHub.
3. Substitua `index.html`, `app.js`, `styles.css` e `README.md` pelos arquivos desta versão.
4. Faça commit das alterações na branch usada pela Vercel (normalmente `main`).
5. A Vercel iniciará uma nova implantação automaticamente se o repositório estiver conectado.
6. Aguarde o status **Ready** e atualize o site no navegador. Se necessário, faça uma atualização forçada/limpe o cache.

Não é necessário configurar build ou instalar dependências: este é um projeto estático.

## Como usar uma moldura própria do dispositivo

1. Prepare uma moldura em PNG ou WEBP com transparência real.
2. As áreas onde as fotografias devem aparecer precisam estar realmente transparentes (canal alfa igual a zero). Um quadriculado desenhado na imagem não é transparência.
3. Use a mesma proporção da prévia: vertical 760 × 1500 ou horizontal 1500 × 760.
4. No editor, escolha a imagem no campo de moldura personalizada.
5. Confira a mensagem de transparência e proporção exibida pelo aplicativo.
6. Ajuste a opacidade e salve a composição.

**Importante:** imagens JPG não suportam transparência. PNG/WEBP com fundo realmente transparente são recomendados para molduras com janelas. A arte é aplicada por cima das fotos; por isso, a abertura transparente é o que permite enxergar as fotografias.

## Privacidade

- As fotografias e a moldura são processadas localmente no navegador.
- Nenhuma fotografia é enviada a um servidor pelo aplicativo.
- Ao fechar ou atualizar a página, as fotos em memória são perdidas. Salve a composição antes de sair.
- O acesso à câmera depende da permissão concedida pelo usuário e de HTTPS (ou localhost).
