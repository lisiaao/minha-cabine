# Minha Cabine ✳

Aplicativo web de cabine fotográfica: captura três fotos pela câmera do navegador, permite personalizar a tira e exporta a composição completa em PNG. As imagens são processadas localmente no navegador; não são enviadas a um servidor.

## Arquivos

- `index.html` — estrutura e interface.
- `styles.css` — identidade visual e layout responsivo.
- `app.js` — câmera, temporizador, editor e montagem/exportação da imagem.

## Executar localmente

O acesso à câmera exige um contexto seguro (`HTTPS`) ou `localhost`. Não abra o `index.html` diretamente por `file://`.

Com Python instalado, dentro da pasta do projeto execute:

```bash
python -m http.server 8000
```

Depois acesse `http://localhost:8000` no navegador.

## Publicar gratuitamente no GitHub Pages

1. Entre em https://github.com e crie uma conta, se ainda não tiver.
2. Clique em **New repository**.
3. Dê o nome `minha-cabine` e escolha **Public**.
4. Crie o repositório.
5. Na página do repositório, clique em **Add file → Upload files**.
6. Envie `index.html`, `styles.css`, `app.js` e `README.md` (os arquivos devem ficar na raiz do repositório).
7. Clique em **Commit changes**.
8. Abra **Settings → Pages**.
9. Em **Build and deployment**, escolha **Deploy from a branch**.
10. Em **Branch**, selecione `main` e a pasta `/ (root)`, depois clique em **Save**.
11. Aguarde a publicação. O endereço será semelhante a `https://SEU-USUARIO.github.io/minha-cabine/`.

## Usar a câmera

- Abra o endereço publicado em HTTPS.
- Autorize o acesso à câmera quando o navegador perguntar.
- Em celulares, se desejar trocar entre câmera frontal e traseira, use os controles/permissões do navegador ou a opção de câmera do próprio dispositivo. A primeira versão inicia pela câmera frontal quando disponível.
- Se o acesso for negado, abra as permissões do site no navegador e permita a câmera.

## Funcionalidades desta primeira versão

- Prévia da câmera e solicitação de permissão.
- Temporizador visual de 3 segundos antes de cada captura.
- Três fotos por sessão e opção de refazer cada uma.
- Moldura vertical ou horizontal.
- Temas de cores e cores personalizadas.
- Título, mensagem, emoji, fonte, tamanho e espaçamento ajustáveis.
- Prévia atualizada e download em PNG.

## Observações e próximos aprimoramentos

- A página precisa estar em HTTPS (GitHub Pages fornece HTTPS) para acessar a câmera fora de `localhost`.
- A página não grava áudio nem envia fotos para a internet.
- As fotos ficam na memória da página; ao fechar ou atualizar a aba, a sessão é perdida.
- A seleção de câmera traseira/frontal, adesivos arrastáveis, upload de imagens, molduras salvas e histórico de sessões podem ser adicionados em uma próxima versão.
