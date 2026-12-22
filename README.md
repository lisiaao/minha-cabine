# Minha Cabine 7.0

Aplicativo estático de photobooth: captura três fotos pela câmera, permite carregar fotos do dispositivo, personaliza a tira em canvas e exporta PNG localmente.

## Novidades da versão 7.0
- Editor individual para Foto 1, Foto 2 e Foto 3.
- Efeitos independentes: original, preto e branco, sépia vintage, vibrante, aconchegante e frio.
- Ajuste individual de brilho e saturação.
- Formato de cantos independente por fotografia ou vinculado ao estilo geral.
- Botão para restaurar somente a fotografia selecionada.
- Os efeitos e ajustes individuais são aplicados também à imagem PNG exportada.

## Recursos preservados
- Captura de três fotografias pela câmera frontal/traseira disponível no navegador.
- Refazer cada fotografia individualmente.
- Carregar até três fotos da galeria do dispositivo.
- Pré-visualização atualizada em tempo real.
- Ajuste individual de enquadramento por arraste e zoom.
- Biblioteca temática: clássico, momentos especiais, ingresso, cinema, Natal, aniversário, Páscoa, Dia dos Namorados, retrô, formatura, casamento, chá de bebê, carnaval, Halloween e Ano Novo.
- Formatos: tira clássica, ticket, cinema, Polaroid, colagem e cartão postal.
- Orientação vertical e horizontal.
- Personalização de cores, título, fonte, tamanho, mensagem, assinatura e estilo dos cantos.
- Emojis e textos livres com arraste, tamanho, cor, fonte e rotação.
- Importação de moldura PNG/WEBP/JPG; o editor avisa quando não detecta transparência.
- Exportação PNG em resolução de composição.
- Fotos processadas no navegador; não são enviadas a um servidor pelo aplicativo.

## Publicar no GitHub e Vercel
1. Baixe e extraia o ZIP da versão 7.0.
2. No repositório GitHub, substitua `index.html`, `styles.css`, `app.js` e `README.md` pelos arquivos desta pasta.
3. Faça commit na branch conectada ao projeto Vercel (normalmente `main`).
4. Aguarde o deploy terminar na Vercel.
5. Atualize o site no navegador. Se aparecer a versão antiga, faça uma atualização forçada ou limpe o cache.

Não é necessário instalar dependências ou executar build: é um projeto estático. A Vercel deve publicar a raiz do repositório, sem comando de build e sem diretório de saída específico.

## Permissão da câmera
A câmera exige HTTPS e permissão concedida no navegador. A opção de enviar fotos pela galeria funciona mesmo sem acesso à câmera.
