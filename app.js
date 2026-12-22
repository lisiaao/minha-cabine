(() => {
  const $ = id => document.getElementById(id);
  const video = $('camera'), canvas = $('resultCanvas'), ctx = canvas.getContext('2d');
  const photos = [null, null, null];
  const crops = [{zoom:1,dx:0,dy:0},{zoom:1,dx:0,dy:0},{zoom:1,dx:0,dy:0}];
  let stream=null, capturing=false, toastTimer, layers=[], selectedLayer=-1, drag=null, photoRects=[], frameOverlay=null;
  const controls=['layout','orientation','frameColor','textColor','accentColor','titleText','fontFamily','fontSize','messageText','emojiText','photoShape','photoGap','smallText'];
  const themes={
    classic:{frame:'#f4eee5',ink:'#29283b',accent:'#c96f83',layout:'strip',orientation:'vertical',title:'Nossos momentos',font:'Playfair Display',deco:'✳'},
    pink:{frame:'#dda0a0',ink:'#4d078c',accent:'#29d9f4',layout:'strip',orientation:'vertical',title:'MOMENTOS ESPECIAIS',font:'Cormorant Garamond',deco:'✨'},
    ticket:{frame:'#fff0df',ink:'#511d25',accent:'#c83d42',layout:'ticket',orientation:'vertical',title:'THEATER TICKET',font:'Roboto Mono',deco:'★'},
    theater:{frame:'#f8e9df',ink:'#681c28',accent:'#b52f3d',layout:'theater',orientation:'vertical',title:'Theater Show',font:'Pacifico',deco:'🎭'},
    christmas:{frame:'#f7eee0',ink:'#174b36',accent:'#bd3039',layout:'ticket',orientation:'vertical',title:'Feliz Natal!',font:'Playfair Display',deco:'🎄'},
    birthday:{frame:'#fff0d5',ink:'#663b86',accent:'#f08baf',layout:'polaroid',orientation:'vertical',title:'É dia de festa!',font:'Pacifico',deco:'🎂'},
    easter:{frame:'#f5eafa',ink:'#624b85',accent:'#d89ac2',layout:'strip',orientation:'vertical',title:'Feliz Páscoa',font:'Playfair Display',deco:'🐰'},
    valentine:{frame:'#fae3e8',ink:'#7e243f',accent:'#d64c75',layout:'theater',orientation:'vertical',title:'Feito com amor',font:'Pacifico',deco:'♥'},
    retro:{frame:'#e8d9c2',ink:'#302d38',accent:'#c45a42',layout:'ticket',orientation:'vertical',title:'GOOD TIMES',font:'Roboto Mono',deco:'✦'}
  };
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const val=id=>$(id).value;
  function notify(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200);}
  function roundedRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.closePath();}
  function geometry(){
    const horizontal=val('orientation')==='horizontal', layout=val('layout');
    const W=horizontal?1500:760,H=horizontal?760:1500;
    const cfg={
      strip:{margin:54,top:125,bottom:235,gap:12,inset:0},
      ticket:{margin:82,top:145,bottom:210,gap:16,inset:0},
      theater:{margin:112,top:165,bottom:245,gap:18,inset:0},
      polaroid:{margin:78,top:115,bottom:275,gap:22,inset:0}
    }[layout]||{margin:54,top:125,bottom:235,gap:12,inset:0};
    const margin=horizontal?Math.max(52,cfg.margin*.72):cfg.margin;
    const top=horizontal?95:cfg.top, bottom=horizontal?125:cfg.bottom;
    const gap=Number(val('photoGap'))*(horizontal?1.35:1.2)+cfg.gap;
    const areaW=horizontal?(W-margin*2-gap*2)/3:W-margin*2;
    const areaH=horizontal?H-margin*2-top-bottom:(H-margin*2-top-bottom-gap*2)/3;
    const rects=[];
    for(let i=0;i<3;i++){
      if(horizontal) rects.push({x:margin+i*(areaW+gap),y:top,w:areaW,h:areaH});
      else rects.push({x:margin,y:top+i*(areaH+gap),w:areaW,h:areaH});
    }
    return {W,H,margin,top,bottom,gap,rects,horizontal,layout};
  }
  function drawPhoto(image,r,index){
    const crop=crops[index],scale=Math.max(r.w/image.width,r.h/image.height)*crop.zoom,sw=r.w/scale,sh=r.h/scale;
    const maxX=Math.max(0,(image.width-sw)/2),maxY=Math.max(0,(image.height-sh)/2);
    const sx=(image.width-sw)/2+crop.dx*maxX,sy=(image.height-sh)/2+crop.dy*maxY;
    const radius=val('photoShape')==='square'?0:val('photoShape')==='round'?32:14;
    ctx.save();roundedRect(ctx,r.x,r.y,r.w,r.h,radius);ctx.clip();ctx.drawImage(image,Math.max(0,Math.min(image.width-sw,sx)),Math.max(0,Math.min(image.height-sh,sy)),sw,sh,r.x,r.y,r.w,r.h);ctx.restore();
  }
  function wrapText(text,maxWidth,font){ctx.font=font;const lines=[];let line='';for(const word of text.split(/\s+/)){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);return lines;}
  function drawTicketEdge(g,ink){ctx.save();ctx.fillStyle=val('frameColor');for(let y=120;y<g.H-100;y+=64){ctx.beginPath();ctx.arc(0,y,17,0,Math.PI*2);ctx.arc(g.W,y,17,0,Math.PI*2);ctx.fill();}ctx.restore();ctx.strokeStyle=ink;ctx.globalAlpha=.45;ctx.lineWidth=5;ctx.strokeRect(24,24,g.W-48,g.H-48);ctx.globalAlpha=1;}
  function drawStar(c,x,y,outer,inner,fill,stroke){
    c.save();c.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?inner:outer,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py);}
    c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=5;c.stroke();}c.restore();
  }
  function drawHeart(c,x,y,size,color){
    c.save();c.translate(x,y);c.scale(size/100,size/100);c.beginPath();c.moveTo(0,34);c.bezierCurveTo(-95,-25,-48,-75,0,-35);c.bezierCurveTo(48,-75,95,-25,0,34);c.closePath();c.fillStyle=color;c.fill();c.restore();
  }
  function drawDecor(g,template,ink,accent){
    const {W,H,layout}=g, frame=val('frameColor');
    ctx.save();
    // Cada modelo recebe identidade visual própria, mas todas as cores respondem aos controles.
    ctx.fillStyle=frame;ctx.fillRect(0,0,W,H);
    const border=(color,width,inset)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(inset,inset,W-inset*2,H-inset*2);};
    if(template==='theater'||layout==='theater'){
      ctx.fillStyle=frame;ctx.fillRect(0,0,W,H);border(ink,30,20);border(accent,8,43);
      ctx.fillStyle=accent;for(let y=185;y<H-180;y+=68){roundedRect(ctx,50,y,24,34,5);ctx.fill();roundedRect(ctx,W-74,y,24,34,5);ctx.fill();}
      drawStar(ctx,85,105,35,16,accent,ink);drawStar(ctx,W-85,105,35,16,accent,ink);
      ctx.fillStyle=ink;ctx.fillRect(58,H-145,W-116,78);
    }else if(template==='ticket'||layout==='ticket'){
      border(accent,10,22);border(ink,3,42);
      ctx.fillStyle=accent;for(let y=150;y<H-130;y+=72){ctx.beginPath();ctx.arc(20,y,18,0,Math.PI*2);ctx.arc(W-20,y,18,0,Math.PI*2);ctx.fill();}
      ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.setLineDash([12,9]);ctx.beginPath();ctx.moveTo(58,110);ctx.lineTo(W-58,110);ctx.stroke();ctx.setLineDash([]);
    }else if(template==='christmas'){
      border(accent,9,20);border(ink,3,38);
      ctx.strokeStyle=accent;ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(45,95);ctx.bezierCurveTo(180,15,W-180,15,W-45,95);ctx.stroke();
      for(let x=65;x<W-45;x+=85)drawStar(ctx,x,83,15,7,ink,accent);
      for(let i=0;i<22;i++){const x=(i*137+43)%W,y=(i*211+155)%H;ctx.fillStyle=accent;ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(x,y,3+(i%3),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    }else if(template==='birthday'){
      border(accent,9,20);const colors=[accent,ink,'#f3c44f','#6bbad1'];
      for(let i=0;i<30;i++){const x=(i*97+23)%W,y=(i*173+18)%H;ctx.save();ctx.translate(x,y);ctx.rotate(i*.37);ctx.fillStyle=colors[i%colors.length];ctx.fillRect(-5,-13,10,26);ctx.restore();}
      for(let x=100;x<W-70;x+=165){ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,22);ctx.quadraticCurveTo(x-20,65,x,100);ctx.stroke();ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,38,15,0,Math.PI*2);ctx.fill();}
    }else if(template==='easter'){
      border(accent,8,22);border(ink,3,40);ctx.font='32px sans-serif';ctx.textAlign='center';
      for(let x=70;x<W-40;x+=110)ctx.fillText(['🌷','🌼','🐣','🌸'][Math.floor(x/110)%4],x,85);
    }else if(template==='valentine'){
      border(accent,9,20);for(let i=0;i<16;i++){const x=(i*131+45)%W,y=(i*197+130)%H;drawHeart(ctx,x,y,16+(i%3)*7,accent);}
    }else if(template==='retro'){
      border(accent,10,22);border(ink,4,40);ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.globalAlpha=.18;
      for(let y=130;y<H-120;y+=28){ctx.beginPath();ctx.moveTo(44,y);ctx.lineTo(W-44,y);ctx.stroke();}ctx.globalAlpha=1;
    }else if(template==='pink'){
      border(ink,5,18);border(accent,2,30);ctx.fillStyle=accent;ctx.font='700 18px "DM Sans"';ctx.textAlign='center';ctx.fillText('MINHA CABINE · PHOTO STRIP',W/2,52);
    }else{
      border(accent,4,20);border(ink,1,34);
    }
    if(layout==='polaroid'){
      ctx.strokeStyle=ink;ctx.globalAlpha=.35;ctx.lineWidth=5;g.rects.forEach(r=>ctx.strokeRect(r.x-7,r.y-7,r.w+14,r.h+14));ctx.globalAlpha=1;
    }
    ctx.restore();
  }
  function drawDesign(){
    const g=geometry(),{W,H,margin,top,bottom,rects,horizontal,layout}=g;
    canvas.width=W;canvas.height=H;photoRects=rects;
    const ink=val('textColor'),accent=val('accentColor'),template=val('template');
    drawDecor(g,template,ink,accent);
    ctx.textAlign='center';ctx.textBaseline='middle';
    const title=val('titleText').trim(), small=val('smallText').trim(), msg=val('messageText').trim();
    // Cabeçalho único: impede títulos duplicados e mantém os textos dentro da área reservada.
    const headerY=horizontal?42:Math.max(48,top*.48);
    if(title){ctx.fillStyle=ink;ctx.font=`600 ${Math.min(Number(val('fontSize')),horizontal?40:48)}px "${val('fontFamily')}"`;ctx.fillText(title,W/2,headerY,maxTextWidth(W,margin));}
    if(small){ctx.fillStyle=accent;ctx.font=`700 ${horizontal?14:16}px "DM Sans"`;ctx.fillText(small,W/2,headerY+(horizontal?30:34),W-margin*2);}
    rects.forEach((r,i)=>{
      const radius=val('photoShape')==='square'?0:val('photoShape')==='round'?30:13;
      ctx.save();ctx.fillStyle='#00000020';roundedRect(ctx,r.x-5,r.y-5,r.w+10,r.h+10,radius+4);ctx.fill();ctx.restore();
      if(photos[i])drawPhoto(photos[i],r,i);
      else{ctx.fillStyle=ink+'12';roundedRect(ctx,r.x,r.y,r.w,r.h,radius);ctx.fill();ctx.strokeStyle=ink+'66';ctx.setLineDash([10,8]);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=ink+'99';ctx.font='600 26px "DM Sans"';ctx.fillText(`FOTO ${i+1}`,r.x+r.w/2,r.y+r.h/2);}
    });
    // Rodapé proporcional ao layout, com espaço reservado para mensagem e emoji.
    const footerTop=H-bottom+18;
    if(layout==='theater'){
      ctx.fillStyle=val('frameColor');ctx.font='700 16px "Roboto Mono"';ctx.fillText('★  SAVE THE BEST MOMENT  ★',W/2,footerTop+8,W-margin*2);
    }
    let y=footerTop+(layout==='theater'?42:10);
    const emoji=val('emojiText').trim();
    if(emoji){ctx.fillStyle=accent;ctx.font=`${horizontal?38:46}px sans-serif`;ctx.fillText(emoji,W/2,y);y+=horizontal?38:52;}
    if(msg){ctx.fillStyle=ink;ctx.globalAlpha=.9;ctx.font=`500 ${horizontal?17:20}px "DM Sans"`;const lines=wrapText(msg,W-margin*2-30,ctx.font).slice(0,2);lines.forEach((line,i)=>ctx.fillText(line,W/2,y+i*(horizontal?22:26),W-margin*2-30));ctx.globalAlpha=1;y+=lines.length*(horizontal?22:26)+8;}
    ctx.fillStyle=accent;ctx.font=`700 ${horizontal?12:14}px "DM Sans"`;ctx.fillText('✳  FEITO PARA GUARDAR  ✳',W/2,H-margin-20,W-margin*2);
    if(frameOverlay){ctx.save();ctx.globalAlpha=Number(val('overlayOpacity')||100)/100;ctx.drawImage(frameOverlay,0,0,W,H);ctx.restore();}
    // Elementos livres ficam na camada superior para nunca serem escondidos pela moldura importada.
    drawLayers();
    $('resultHint').textContent=photos.every(Boolean)?'Sua tira está pronta! Arraste as fotos e os enfeites para ajustar antes de salvar.':`${photos.filter(Boolean).length} de 3 fotografias capturadas.`;
    $('downloadButton').disabled=!photos.every(Boolean);$('downloadButtonBottom').disabled=!photos.every(Boolean);
  }
  function maxTextWidth(width,margin){return Math.max(120,width-margin*2-28);}
  function layerMetrics(layer){ctx.font=`${layer.size}px "${layer.type==='text'?'DM Sans':'DM Sans'}"`;return {w:Math.max(ctx.measureText(layer.text).width,layer.size),h:layer.size*1.2};}
  function drawLayers(){layers.forEach((layer,i)=>{const {w,h}=layerMetrics(layer),x=layer.x*canvas.width,y=layer.y*canvas.height;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${layer.size}px "DM Sans"`;ctx.fillStyle=layer.color||val('accentColor');ctx.shadowColor='#0003';ctx.shadowBlur=layer.type==='emoji'?0:2;ctx.fillText(layer.text,x,y);ctx.restore();if(i===selectedLayer){ctx.save();ctx.strokeStyle='#3986d7';ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(x-w/2-8,y-h/2-8,w+16,h+16);ctx.restore();}});}
  function updateShots(){photos.forEach((photo,i)=>{const box=$('shots').children[i].querySelector('div');box.innerHTML='';if(photo){const img=document.createElement('img');img.src=photo.src;img.alt=`Fotografia ${i+1}`;box.appendChild(img);box.style.border='1px solid #e9e5e1';}else{box.textContent=String(i+1).padStart(2,'0');box.className='shot-empty';box.style.border='1px dashed #d9d4d5';}$('shots').children[i].querySelector('button').disabled=!photo;});$('photoCounter').textContent=`${photos.filter(Boolean).length}/3 fotos`;$('photoZoom').value=crops[Number(val('selectedPhoto'))].zoom;$('zoomValue').textContent=Number($('photoZoom').value).toFixed(1).replace('.',',')+'×';drawDesign();}
  async function startCamera(){if(!navigator.mediaDevices?.getUserMedia){notify('A câmera exige navegador compatível e página HTTPS.');return;}try{if(stream)stream.getTracks().forEach(t=>t.stop());stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});video.srcObject=stream;video.style.display='block';$('cameraPlaceholder').style.display='none';$('cameraLabel').textContent='CÂMERA ATIVA';$('startSession').disabled=false;$('cameraMessage').textContent='Câmera pronta! Quando estiver preparado, comece sua sessão.';$('startCamera').textContent='Reiniciar câmera';}catch(e){let m='Não foi possível acessar a câmera. Verifique a permissão do navegador.';if(e.name==='NotAllowedError')m='Acesso negado. Permita o uso da câmera nas configurações do navegador.';if(e.name==='NotFoundError')m='Nenhuma câmera foi encontrada neste dispositivo.';$('cameraMessage').textContent=m;notify(m);}}
  async function countdown(){const el=$('countdown');el.hidden=false;for(let n=3;n>0;n--){el.textContent=n;await wait(850);}el.textContent='✳';await wait(250);el.hidden=true;}
  function takePhoto(index){if(!video.videoWidth)throw new Error('A câmera ainda está carregando.');const shot=document.createElement('canvas');shot.width=video.videoWidth;shot.height=video.videoHeight;const c=shot.getContext('2d');c.translate(shot.width,0);c.scale(-1,1);c.drawImage(video,0,0,shot.width,shot.height);const image=new Image();image.onload=()=>{photos[index]=image;crops[index]={zoom:1,dx:0,dy:0};updateShots();};image.src=shot.toDataURL('image/jpeg',.94);}
  async function runSession(){if(capturing)return;capturing=true;$('startSession').disabled=true;try{for(let i=0;i<3;i++){if(photos[i])continue;$('cameraMessage').textContent=`Prepare-se para a foto ${i+1} de 3.`;await countdown();takePhoto(i);await wait(450);}$('cameraMessage').textContent='Sessão concluída! Ajuste o enquadramento e personalize sua tira.';notify('Suas três fotos foram capturadas!');}catch(e){notify(e.message);}finally{capturing=false;$('startSession').disabled=false;}}
  function retake(index){if(!stream){notify('Ative a câmera primeiro.');return;}if(capturing)return;capturing=true;$('startSession').disabled=true;(async()=>{try{$('cameraMessage').textContent=`Vamos refazer a foto ${index+1}.`;await countdown();takePhoto(index);$('cameraMessage').textContent='Foto atualizada!';}catch(e){notify(e.message);}finally{capturing=false;$('startSession').disabled=false;}})();}
  function addLayer(text,type='emoji'){if(!text.trim())return;layers.push({text:text.trim(),type,x:.5+(layers.length%3-.8)*.12,y:.45+(layers.length%4-.8)*.1,size:type==='emoji'?52:34,color:val('accentColor')});selectedLayer=layers.length-1;syncLayerControls();drawDesign();notify('Elemento adicionado. Arraste-o para posicionar.');}
  function syncLayerControls(){$('deleteLayer').disabled=selectedLayer<0;$('layerSize').disabled=selectedLayer<0;if(selectedLayer>=0){$('layerSize').value=layers[selectedLayer].size;$('layerSizeValue').textContent=layers[selectedLayer].size+' px';}}
  function pointFromEvent(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
  function hitLayer(p){for(let i=layers.length-1;i>=0;i--){const m=layerMetrics(layers[i]),x=layers[i].x*canvas.width,y=layers[i].y*canvas.height;if(p.x>=x-m.w/2-12&&p.x<=x+m.w/2+12&&p.y>=y-m.h/2-12&&p.y<=y+m.h/2+12)return i;}return -1;}
  canvas.addEventListener('pointerdown',e=>{const p=pointFromEvent(e),layer=hitLayer(p);if(layer>=0){selectedLayer=layer;drag={kind:'layer',index:layer,last:p};syncLayerControls();drawDesign();canvas.setPointerCapture(e.pointerId);return;}const photo=photoRects.findIndex(r=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);if(photo>=0){$('selectedPhoto').value=photo;drag={kind:'photo',index:photo,last:p};syncLayerControls();canvas.setPointerCapture(e.pointerId);}else{selectedLayer=-1;syncLayerControls();drawDesign();}});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const p=pointFromEvent(e),dx=p.x-drag.last.x,dy=p.y-drag.last.y;if(drag.kind==='layer'){layers[drag.index].x=Math.max(.02,Math.min(.98,layers[drag.index].x+dx/canvas.width));layers[drag.index].y=Math.max(.02,Math.min(.98,layers[drag.index].y+dy/canvas.height));}else{const r=photoRects[drag.index],c=crops[drag.index];c.dx=Math.max(-1,Math.min(1,c.dx-dx/Math.max(1,r.w)*2));c.dy=Math.max(-1,Math.min(1,c.dy-dy/Math.max(1,r.h)*2));}drag.last=p;drawDesign();});
  function endDrag(){drag=null;}canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
  function applyTemplate(){const t=themes[val('template')];if(!t)return;$('frameColor').value=t.frame;$('textColor').value=t.ink;$('accentColor').value=t.accent;$('layout').value=t.layout;$('orientation').value=t.orientation;$('titleText').value=t.title;$('fontFamily').value=t.font;$('emojiText').value=t.deco;$('messageText').value='';layers=[];selectedLayer=-1;syncLayerControls();document.querySelectorAll('[data-template-card]').forEach(card=>card.classList.toggle('active',card.dataset.templateCard===val('template')));const desc={classic:'Moldura clássica: discreta, elegante e fácil de combinar.',pink:'Momentos especiais: rosa suave com detalhes vibrantes.',ticket:'Ingresso: visual de ticket para guardar uma ocasião.',theater:'Theater show: moldura inspirada em cartazes e salas de cinema.',christmas:'Natal mágico: verde, vermelho e detalhes natalinos.',birthday:'Aniversário: cores festivas para celebrar.',easter:'Páscoa: tons delicados e símbolos da data.',valentine:'Dia dos namorados: uma composição romântica.',retro:'Retrô anos 90: aparência vintage.'};if($('templateDescription'))$('templateDescription').textContent=desc[val('template')]||'Modelo aplicado.';drawDesign();notify('Modelo aplicado! Você pode personalizar tudo.');}
  function download(){if(!photos.every(Boolean))return;selectedLayer=-1;drawDesign();canvas.toBlob(blob=>{if(!blob){notify('Não foi possível gerar a imagem.');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`minha-cabine-${new Date().toISOString().slice(0,10)}.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Imagem salva! Sua recordação está pronta.');},'image/png');}
  $('startCamera').addEventListener('click',startCamera);$('startSession').addEventListener('click',runSession);document.querySelectorAll('[data-retake]').forEach(b=>b.addEventListener('click',()=>retake(Number(b.dataset.retake))));
  const refreshControls=id=>{if(id==='fontSize')$('fontSizeValue').textContent=val(id)+' px';if(id==='photoGap')$('gapValue').textContent=val(id)+' px';drawDesign();};
  controls.forEach(id=>{ $(id).addEventListener('input',()=>refreshControls(id)); $(id).addEventListener('change',()=>refreshControls(id)); });
  // Biblioteca de molduras com filtros por categoria.
  const templateGroups={classic:['classic','pink'],celebration:['christmas','birthday','easter'],romance:['valentine'],cinema:['ticket','theater','retro']};
  $('templateCategory').addEventListener('change',()=>{
    const category=val('templateCategory');
    document.querySelectorAll('[data-template-card]').forEach(card=>{
      const id=card.dataset.templateCard;
      card.hidden=!(category==='all'||(templateGroups[category]||[]).includes(id));
    });
  });
  document.querySelectorAll('[data-template-card]').forEach(card=>card.addEventListener('click',()=>{
    $('template').value=card.dataset.templateCard;applyTemplate();
  }));

  // Moldura PNG transparente: processada localmente e aplicada sobre a composição.
  $('frameOverlayInput').addEventListener('change',e=>{
    const file=e.target.files?.[0];if(!file)return;
    const ext=(file.name.split('.').pop()||'').toLowerCase();
    const knownImage=/^(image\/(png|jpeg|webp|gif|bmp|avif|heic|heif))$/.test(file.type)||['png','jpg','jpeg','webp','gif','bmp','avif','heic','heif'].includes(ext);
    if(!knownImage){notify('Selecione uma imagem da galeria (PNG, JPG, WEBP ou outro formato de imagem).');e.target.value='';return;}
    if(file.size>20*1024*1024){notify('A imagem deve ter no máximo 20 MB.');e.target.value='';return;}
    const objectUrl=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      frameOverlay=img;$('clearFrameOverlay').disabled=false;
      $('overlayStatus').textContent=`Imagem carregada: ${file.name} (${img.naturalWidth} × ${img.naturalHeight}). Para molduras com fotos visíveis por baixo, use PNG ou WEBP transparente.`;
      drawDesign();notify('Imagem aplicada! Confira o encaixe na prévia.');URL.revokeObjectURL(objectUrl);
    };
    img.onerror=()=>{
      URL.revokeObjectURL(objectUrl);
      notify('Este formato não pôde ser aberto pelo navegador. Converta a imagem para PNG ou JPG e tente novamente.');
      $('overlayStatus').textContent='Não foi possível abrir esta imagem. Tente PNG, JPG ou WEBP.';
    };
    img.src=objectUrl;
  });
  $('clearFrameOverlay').addEventListener('click',()=>{
    frameOverlay=null;$('frameOverlayInput').value='';$('clearFrameOverlay').disabled=true;
    $('overlayStatus').textContent='Nenhuma moldura personalizada carregada.';drawDesign();notify('Moldura personalizada removida.');
  });
  $('overlayOpacity').addEventListener('input',()=>{
    $('overlayOpacityValue').textContent=val('overlayOpacity')+'%';drawDesign();
  });
  $('template').addEventListener('change',applyTemplate);$('selectedPhoto').addEventListener('change',()=>{const c=crops[Number(val('selectedPhoto'))];$('photoZoom').value=c.zoom;$('zoomValue').textContent=c.zoom.toFixed(1).replace('.',',')+'×';});
  $('photoZoom').addEventListener('input',()=>{const c=crops[Number(val('selectedPhoto'))];c.zoom=Number(val('photoZoom'));$('zoomValue').textContent=c.zoom.toFixed(1).replace('.',',')+'×';drawDesign();});
  $('centerPhoto').addEventListener('click',()=>{crops[Number(val('selectedPhoto'))]={zoom:1,dx:0,dy:0};updateShots();notify('Enquadramento centralizado.');});
  $('addSticker').addEventListener('click',()=>addLayer(val('stickerInput'),'emoji'));$('addFreeText').addEventListener('click',()=>addLayer(val('freeTextInput'),'text'));
  $('layerSize').addEventListener('input',()=>{if(selectedLayer<0)return;layers[selectedLayer].size=Number(val('layerSize'));syncLayerControls();drawDesign();});
  $('deleteLayer').addEventListener('click',()=>{if(selectedLayer<0)return;layers.splice(selectedLayer,1);selectedLayer=-1;syncLayerControls();drawDesign();});$('clearLayers').addEventListener('click',()=>{layers=[];selectedLayer=-1;syncLayerControls();drawDesign();});
  $('resetDesign').addEventListener('click',()=>{$('template').value='classic';applyTemplate();$('photoShape').value='soft';$('photoGap').value=12;$('fontSize').value=34;$('fontSizeValue').textContent='34 px';$('gapValue').textContent='12 px';$('overlayOpacity').value=100;$('overlayOpacityValue').textContent='100%';crops.forEach((c,i)=>crops[i]={zoom:1,dx:0,dy:0});drawDesign();});
  $('downloadButton').addEventListener('click',download);$('downloadButtonBottom').addEventListener('click',download);window.addEventListener('pagehide',()=>{if(stream)stream.getTracks().forEach(t=>t.stop());});
  applyTemplate();updateShots();
})();
