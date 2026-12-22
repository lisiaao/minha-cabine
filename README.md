# Minha Cabine — atualização corretiva 5.1

Aplicativo web de cabine fotográfica. Captura três fotos pela câmera do navegador, permite ajustar o enquadramento, personalizar a composição e exportar em PNG. As fotografias são processadas localmente no navegador.

## Arquivos
- `index.html` — estrutura e controles.
- `styles.css` — identidade visual e layout responsivo.
- `app.js` — câmera, captura, composição, modelos, camadas e exportação.

## Correções desta atualização
- Corrigido o redesenho ao alterar seletores: os controles agora respondem a `input` e `change`, inclusive em navegadores móveis.
- O título, a mensagem, o texto pequeno e o emoji são desenhados em áreas reservadas da tira, sem depender de um único tema.
- Removida a duplicação de títulos entre a decoração do tema e o desenho geral.
- Os modelos mantêm suas decorações, mas usam as cores selecionadas pelo usuário em bordas e detalhes principais.
- Os formatos Tira clássica, Ticket, Cartaz de cinema e Polaroid agora alteram margens, espaçamento e posicionamento das três fotos, além da decoração.
- Textos e emojis adicionados livremente ficam na camada superior, inclusive quando há uma moldura importada.
- Mantidos captura de três fotos, reenquadramento, zoom, câmera, modelos temáticos e exportação PNG.

## Como testar
1. Ative a câmera e capture as três fotos.
2. Altere o título e confira a prévia.
3. Digite uma mensagem e um emoji e confira se aparecem no rodapé.
4. Adicione um texto livre e um emoji livre; arraste-os para posições diferentes.
5. Alterne entre Tira clássica, Ticket, Cartaz de cinema e Polaroid. A área das fotos e a composição devem mudar.
6. Alterne vertical/horizontal e teste cores, fonte, tamanho e espaçamento.
7. Baixe o PNG e compare com a prévia.

## Executar localmente
A câmera exige HTTPS ou `localhost`. Dentro da pasta do projeto, execute:

```bash
python -m http.server 8000
```

Abra `http://localhost:8000`.

## Publicar na Vercel via GitHub
1. Baixe e extraia o ZIP desta atualização.
2. No repositório `minha-cabine`, substitua `index.html`, `styles.css`, `app.js` e `README.md` pelos arquivos desta pasta.
3. Faça commit na branch conectada à Vercel (normalmente `main`).
4. Aguarde o deploy terminar e atualize o site no navegador. Se necessário, faça uma atualização forçada da página para limpar o cache.

## Observações
- As fotos ficam na memória da página e não são enviadas a um servidor.
- Fechar ou atualizar a página apaga as fotos da sessão; baixe a tira antes de sair.
- Molduras importadas com janelas para as fotos precisam ter transparência verdadeira (PNG/WEBP). JPG não possui transparência.
