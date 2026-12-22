# Minha Cabine 6.0

Aplicativo estático de photobooth: captura três fotos pela câmera, permite carregar fotos do dispositivo, personaliza a tira em canvas e exporta PNG localmente.

## Arquivos
- `index.html` — estrutura da aplicação e controles.
- `styles.css` — identidade visual e layout responsivo.
- `app.js` — câmera, captura, editor, molduras, camadas, recorte e exportação.

## Recursos mantidos e ampliados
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
- Fotos processadas no navegador; não são enviadas a servidor pelo aplicativo.

## Publicar no GitHub e Vercel
1. Baixe e extraia o ZIP da versão 6.0.
2. No repositório GitHub, substitua `index.html`, `styles.css`, `app.js` e `README.md` pelos arquivos desta pasta.
3. Faça commit na branch que está conectada ao projeto Vercel (normalmente `main`).
4. Aguarde o deploy terminar na Vercel.
5. No navegador do tablet, atualize a página. Se aparecer a versão antiga, faça uma atualização forçada ou limpe o cache do site.

Não é necessário instalar dependências ou executar build: é um projeto estático. A Vercel deve publicar a raiz do repositório, sem comando de build e sem diretório de saída específico.

## Permissão da câmera
A câmera exige HTTPS e permissão concedida no navegador. A opção de enviar fotos pela galeria funciona mesmo sem acesso à câmera.

## Molduras personalizadas
Para que as fotografias apareçam através das aberturas, a moldura deve ser PNG ou WEBP com transparência real (canal alfa) exatamente nas áreas das fotos. Imagens JPG ou PNG com quadriculado desenhado são imagens opacas e podem cobrir as fotografias. O arquivo é ajustado à área inteira da composição.

## Teste recomendado antes de divulgar
- Testar câmera frontal e traseira.
- Capturar três fotos e refazer somente a segunda.
- Carregar três fotos da galeria.
- Testar vertical/horizontal e cada um dos seis formatos.
- Trocar os temas e cores.
- Inserir título, mensagem, assinatura, emoji e texto livre.
- Arrastar e redimensionar camadas; girar e trocar cor/fonte do texto livre.
- Importar moldura transparente e também uma imagem sem transparência para verificar o aviso.
- Baixar PNG e conferir a imagem em outro aplicativo.

## Observações técnicas
- Aplicação sem backend, sem autenticação e sem banco de dados.
- A sessão e as imagens ficam apenas na memória da página; ao atualizar/fechar, as fotos não são persistidas.
- A composição final é desenhada em Canvas 2D e exportada como PNG.


## Minha Cabine 6.1 — correção de renderização
- Corrigido o modelo Polaroid: o desenho do cartão não cobre mais as fotografias.
- Contornos decorativos agora são aplicados sem pintar sobre a área útil das fotos.
- Mantidos captura, upload, temas, layouts, textos, emojis, camadas, moldura externa e exportação PNG.
