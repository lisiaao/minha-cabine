(() => {
  const $ = id => document.getElementById(id);
  const video = $('camera'), canvas = $('resultCanvas'), ctx = canvas.getContext('2d');
  const photos = [null, null, null];
  const crops = [{zoom:1,dx:0,dy:0},{zoom:1,dx:0,dy:0},{zoom:1,dx:0,dy:0}];
  let stream=null, capturing=false, toastTimer, layers=[], selectedLayer=-1, drag=null, photoRects=[], frameOverlay=null;
  const controls=['layout','orientation','frameColor','textColor','accentColor','titleText','fontFamily','fontSize','messageText','photoShape','photoGap','smallText'];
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
    const horizontal=val('orientation')==='horizontal', layout=val('layout'), template=val('template');
    const W=horizontal?1500:760,H=horizontal?760:1500;
    // Molduras decoradas reservam corredores laterais e áreas de título/rodapé.
    let margin=horizontal?52:54, top=horizontal?132:112, bottom=horizontal?150:250;
    if(template==='theater'){margin=horizontal?120:128;top=horizontal?150:170;bottom=horizontal?150:210;}
    else if(template==='ticket'){margin=horizontal?76:76;top=horizontal?138:145;bottom=horizontal?142:170;}
    else if(['christmas','birthday','easter','valentine','retro'].includes(template)){margin=horizontal?66:68;top=horizontal?142:150;bottom=horizontal?145:205;}
    else if(layout==='polaroid'){margin=horizontal?68:78;top=horizontal?128:126;bottom=horizontal?160:250;}
    const gap=Number(val('photoGap'))*(horizontal?1.35:1.2);
    const areaW=horizontal?(W-margin*2-gap*2)/3:W-margin*2;
    const areaH=horizontal?H-margin*2-top-bottom:(H-margin*2-top-bottom-gap*2)/3;
    const rects=[];
    for(let i=0;i<3;i++) rects.push(horizontal?{x:margin+i*(areaW+gap),y:top,w:areaW,h:areaH}:{x:margin,y:top+i*(areaH+gap),w:areaW,h:areaH});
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
    const {W,H,margin}=g;
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    const border=(color,width=8,inset=20)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(inset,inset,W-inset*2,H-inset*2);};
    const dots=(color,step=34,r=5)=>{ctx.fillStyle=color;for(let y=18;y<H;y+=step)for(let x=18;x<W;x+=step)if(x<42||x>W-42){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}};
    if(template==='theater'){
      // Hollywood: dark red film frame, marquee, stars and film-reel details.
      ctx.fillStyle='#5b0712';ctx.fillRect(0,0,W,H);border('#f5dfbd',12,16);border('#a71927',26,42);
      ctx.fillStyle='#f8e9d8';roundedRect(ctx,86,28,W-172,94,22);ctx.fill();
      ctx.fillStyle='#a71927';ctx.font='900 44px "DM Sans"';ctx.fillText((val('titleText').trim()||'HOLLYWOOD').toUpperCase(),W/2,76);
      for(let x=105;x<W-95;x+=42){ctx.fillStyle='#f6d27d';ctx.beginPath();ctx.arc(x,40,5,0,Math.PI*2);ctx.fill();}
      // Film perforations on both rails.
      ctx.fillStyle='#fff2dc';for(let y=170;y<H-180;y+=76){roundedRect(ctx,53,y,24,40,5);ctx.fill();roundedRect(ctx,W-77,y,24,40,5);ctx.fill();}
      drawStar(ctx,88,160,42,20,'#d92535','#f5d7a2');drawStar(ctx,W-88,160,42,20,'#d92535','#f5d7a2');
      ctx.fillStyle='#f8e9d8';roundedRect(ctx, W/2-150,H-132,300,78,14);ctx.fill();
      ctx.fillStyle='#8d1420';ctx.font='900 30px "DM Sans"';ctx.fillText('★  ADMIT ONE  ★',W/2,H-92);
      ctx.fillStyle='#f4d7a0';ctx.font='700 18px "Roboto Mono"';ctx.fillText('SPECIAL PREMIERE · PHOTO BOOTH',W/2,H-34);
      // Side film-strip accents.
      ctx.strokeStyle='#f6dfbd';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(95,230);ctx.lineTo(95,H-205);ctx.moveTo(W-95,230);ctx.lineTo(W-95,H-205);ctx.stroke();
    }else if(template==='ticket'){
      ctx.fillStyle='#fff2e4';ctx.fillRect(0,0,W,H);border('#a52d36',9,22);border('#e5a9a0',3,38);
      ctx.fillStyle='#a52d36';ctx.font='900 34px "DM Sans"';ctx.fillText('✦  '+(val('titleText').trim()||'MEMORY TICKET').toUpperCase()+'  ✦',W/2,58);
      ctx.strokeStyle='#a52d36';ctx.lineWidth=3;ctx.setLineDash([12,9]);ctx.beginPath();ctx.moveTo(58,104);ctx.lineTo(W-58,104);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#a52d36';for(let y=150;y<H-130;y+=70){ctx.beginPath();ctx.arc(18,y,18,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(W-18,y,18,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle='#7d2630';ctx.font='700 17px "Roboto Mono"';ctx.fillText('ADMIT ONE  ·  KEEP THIS MOMENT',W/2,H-75);
      ctx.font='600 14px "Roboto Mono"';ctx.fillText('NO. 0003     ROW A     SEAT 01',W/2,H-42);
    }else if(template==='christmas'){
      ctx.fillStyle='#174b36';ctx.fillRect(0,0,W,H);border('#e8c982',10,18);border('#bd3039',4,34);
      ctx.strokeStyle='#d9b86c';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(48,120);ctx.bezierCurveTo(190,25,W-190,25,W-48,120);ctx.stroke();
      for(let x=65;x<W-45;x+=85){drawStar(ctx,x,94,18,8,['#f8e7b1','#c83d43','#f3f0d7'][Math.floor(x/85)%3]);}
      ctx.fillStyle='#fff2d8';ctx.font='700 24px "DM Sans"';ctx.fillText('✧  '+(val('titleText').trim()||'SEASON OF JOY').toUpperCase()+'  ✧',W/2,H-92);
      ctx.font='58px sans-serif';ctx.fillText('❄     🎄     ❄',W/2,H-43);
      for(let i=0;i<18;i++){const x=(i*137+43)%W,y=(i*211+155)%H;ctx.fillStyle='#ffffff99';ctx.beginPath();ctx.arc(x,y,3+(i%3),0,Math.PI*2);ctx.fill();}
    }else if(template==='birthday'){
      ctx.fillStyle='#fff0d5';ctx.fillRect(0,0,W,H);border('#8b58a6',9,20);
      const colors=['#f08baf','#6bbad1','#f3c44f','#9b82c8'];for(let i=0;i<28;i++){const x=(i*97+23)%W,y=(i*173+18)%H;ctx.save();ctx.translate(x,y);ctx.rotate(i*.37);ctx.fillStyle=colors[i%4];ctx.fillRect(-5,-13,10,26);ctx.restore();}
      ctx.strokeStyle='#8b58a6';ctx.lineWidth=5;for(let x=110;x<W-80;x+=170){ctx.beginPath();ctx.moveTo(x,30);ctx.quadraticCurveTo(x-25,85,x,125);ctx.stroke();ctx.fillStyle=colors[Math.floor(x/170)%4];ctx.beginPath();ctx.arc(x,45,22,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle='#663b86';ctx.font='800 24px "DM Sans"';ctx.fillText((val('titleText').trim()||'LET’S CELEBRATE!').toUpperCase(),W/2,H-65);
      ctx.font='42px sans-serif';ctx.fillText('🎉  🎂  🎈',W/2,H-112);
    }else if(template==='easter'){
      ctx.fillStyle='#f5eafa';ctx.fillRect(0,0,W,H);border('#9c83b8',7,22);border('#d8b6d1',3,38);
      ctx.fillStyle='#8a6c9f';ctx.font='700 22px "DM Sans"';ctx.fillText((val('titleText').trim()||'SPRING MEMORIES').toUpperCase(),W/2,56);
      for(let x=70;x<W-40;x+=100){ctx.font='34px sans-serif';ctx.fillText(['🌷','🌼','🐣','🌸'][Math.floor(x/100)%4],x,105);}
      ctx.font='42px sans-serif';ctx.fillText('🐰   🥚   🌷',W/2,H-62);
      ctx.fillStyle='#76598d';ctx.font='700 20px "DM Sans"';ctx.fillText('UMA PÁSCOA ESPECIAL',W/2,H-108);
    }else if(template==='valentine'){
      ctx.fillStyle='#fae3e8';ctx.fillRect(0,0,W,H);border('#c74d72',8,20);
      for(let i=0;i<18;i++){const x=(i*131+45)%W,y=(i*197+130)%H;drawHeart(ctx,x,y,18+(i%3)*8,i%2?'#e58aa5':'#c74d72');}
      ctx.fillStyle='#8d294b';ctx.font='700 23px "DM Sans"';ctx.fillText((val('titleText').trim()||'MADE WITH LOVE').toUpperCase(),W/2,58);
      ctx.font='36px sans-serif';ctx.fillText('♥   ♡   ♥',W/2,H-68);
    }else if(template==='retro'){
      ctx.fillStyle='#272532';ctx.fillRect(0,0,W,H);border('#e4cda6',10,22);border('#b85a43',4,40);
      ctx.strokeStyle='#e4cda6';ctx.lineWidth=3;for(let y=130;y<H-120;y+=28){ctx.globalAlpha=.16;ctx.beginPath();ctx.moveTo(44,y);ctx.lineTo(W-44,y);ctx.stroke();}ctx.globalAlpha=1;
      ctx.fillStyle='#e4cda6';ctx.font='900 30px "Roboto Mono"';ctx.fillText((val('titleText').trim()||'GOOD TIMES / 1990s').toUpperCase(),W/2,62);
      ctx.font='40px sans-serif';ctx.fillText('✦  ✷  ✦',W/2,H-62);
      ctx.font='700 16px "Roboto Mono"';ctx.fillText('ONE ROLL · THREE MEMORIES',W/2,H-105);
    }else if(template==='pink'){
      ctx.fillStyle='#dda0a0';ctx.fillRect(0,0,W,H);border('#4d078c',5,18);
      ctx.fillStyle='#28d7ef';ctx.font='700 19px "DM Sans"';ctx.fillText('MINHA CABINE · PHOTO STRIP',W/2,48);
      ctx.fillStyle='#4d078c';ctx.font='900 31px "DM Sans"';ctx.fillText((val('titleText').trim()||'MOMENTOS ESPECIAIS').toUpperCase(),W/2,86);
      ctx.font='40px sans-serif';ctx.fillText('✨',W/2,H-74);
      ctx.fillStyle='#28d7ef';ctx.font='700 16px "DM Sans"';ctx.fillText('✳ FEITO PARA GUARDAR ✳',W/2,H-35);
    }else{
      ctx.fillStyle=ink;ctx.globalAlpha=.25;ctx.lineWidth=3;ctx.strokeRect(18,18,W-36,H-36);ctx.globalAlpha=1;
      ctx.fillStyle=accent;ctx.font='34px sans-serif';ctx.fillText('✳  ✦  ✳',W/2,48);
    }
    ctx.restore();
  }
  function drawDesign(){
    const g=geometry(),{W,H,margin,top,bottom,rects,horizontal,layout}=g;canvas.width=W;canvas.height=H;photoRects=rects;
    const frame=val('frameColor'),ink=val('textColor'),accent=val('accentColor'),template=val('template');
    ctx.fillStyle=frame;ctx.fillRect(0,0,W,H);drawDecor(g,template,ink,accent);
    ctx.textAlign='center';ctx.textBaseline='middle';
    const title=val('titleText').trim()||'MOMENTOS ESPECIAIS';
    if(template==='classic'){
      const small=val('smallText').trim()||'MINHA CABINE · PHOTO STRIP';ctx.fillStyle=accent;ctx.font=`700 ${horizontal?20:18}px "DM Sans"`;ctx.fillText(small,W/2,top/2-20);
      ctx.fillStyle=ink;ctx.font=`600 ${horizontal?34:31}px "${val('fontFamily')}"`;ctx.fillText(title,W/2,top/2+20);
    }
    rects.forEach((r,i)=>{const radius=val('photoShape')==='square'?0:val('photoShape')==='round'?30:13;ctx.save();ctx.fillStyle='#00000018';roundedRect(ctx,r.x-5,r.y-5,r.w+10,r.h+10,radius+4);ctx.fill();ctx.restore();if(photos[i])drawPhoto(photos[i],r,i);else{ctx.fillStyle=ink+'12';roundedRect(ctx,r.x,r.y,r.w,r.h,radius);ctx.fill();ctx.strokeStyle=ink+'55';ctx.setLineDash([10,8]);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=ink+'88';ctx.font='600 28px "DM Sans"';ctx.fillText(`FOTO ${i+1}`,r.x+r.w/2,r.y+r.h/2);}
      if(layout==='polaroid'){ctx.strokeStyle=ink+'55';ctx.lineWidth=7;ctx.strokeRect(r.x-5,r.y-5,r.w+10,r.h+10);}
    });
    if(layout==='theater'){ctx.fillStyle=ink;ctx.font=`700 ${horizontal?20:24}px "Roboto Mono"`;ctx.fillText('SAVE THE BEST MOMENT  ★  SAVE THE BEST MOMENT',W/2,H-bottom+30);}
    // O título decorativo de cada tema é desenhado uma única vez em drawDecor().
    // Campos personalizados ocupam uma faixa reservada abaixo das fotografias.
    const msg=val('messageText').trim();
    if(msg){
      ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.88;
      const msgSize=horizontal?18:21;
      ctx.font=`500 ${msgSize}px "DM Sans"`;
      const lines=wrapText(msg,W-margin*2-35,ctx.font).slice(0,2);
      const baseY=H-bottom+(horizontal?28:30);
      lines.forEach((line,i)=>ctx.fillText(line,W/2,baseY+i*(msgSize+7)));
      ctx.restore();
    }
    // Assinatura discreta apenas no modelo clássico; temas especiais já possuem rodapé próprio.
    if(template==='classic'){
      ctx.fillStyle=accent;ctx.font=`700 ${horizontal?15:17}px "DM Sans"`;
      ctx.fillText('✳  FEITO PARA GUARDAR  ✳',W/2,H-margin-22);
    }
    drawLayers();
    if(frameOverlay){
      // A arte é aplicada como camada frontal e ocupa exatamente o canvas.
      // Para preservar proporções sem deformação, use uma moldura criada na proporção da prévia.
      ctx.save();ctx.globalAlpha=Number(val('overlayOpacity')||100)/100;
      ctx.drawImage(frameOverlay,0,0,W,H);
      ctx.restore();
    }
    $('resultHint').textContent=photos.every(Boolean)?'Sua tira está pronta! Arraste as fotos e os enfeites para ajustar antes de salvar.':`${photos.filter(Boolean).length} de 3 fotografias capturadas.`;
    $('downloadButton').disabled=!photos.every(Boolean);$('downloadButtonBottom').disabled=!photos.every(Boolean);
  }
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
  function applyTemplate(){const t=themes[val('template')];if(!t)return;$('frameColor').value=t.frame;$('textColor').value=t.ink;$('accentColor').value=t.accent;$('layout').value=t.layout;$('orientation').value=t.orientation;$('titleText').value=t.title;$('fontFamily').value=t.font;$('messageText').value='';layers=[];selectedLayer=-1;syncLayerControls();document.querySelectorAll('[data-template-card]').forEach(card=>card.classList.toggle('active',card.dataset.templateCard===val('template')));const desc={classic:'Moldura clássica: discreta, elegante e fácil de combinar.',pink:'Momentos especiais: rosa suave com detalhes vibrantes.',ticket:'Ingresso: visual de ticket para guardar uma ocasião.',theater:'Theater show: moldura inspirada em cartazes e salas de cinema.',christmas:'Natal mágico: verde, vermelho e detalhes natalinos.',birthday:'Aniversário: cores festivas para celebrar.',easter:'Páscoa: tons delicados e símbolos da data.',valentine:'Dia dos namorados: uma composição romântica.',retro:'Retrô anos 90: aparência vintage.'};if($('templateDescription'))$('templateDescription').textContent=desc[val('template')]||'Modelo aplicado.';drawDesign();notify('Modelo aplicado! Você pode personalizar tudo.');}
  function download(){if(!photos.every(Boolean))return;selectedLayer=-1;drawDesign();canvas.toBlob(blob=>{if(!blob){notify('Não foi possível gerar a imagem.');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`minha-cabine-${new Date().toISOString().slice(0,10)}.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Imagem salva! Sua recordação está pronta.');},'image/png');}
  $('startCamera').addEventListener('click',startCamera);$('startSession').addEventListener('click',runSession);document.querySelectorAll('[data-retake]').forEach(b=>b.addEventListener('click',()=>retake(Number(b.dataset.retake))));
  controls.forEach(id=>$(id).addEventListener('input',()=>{if(id==='fontSize')$('fontSizeValue').textContent=val(id)+' px';if(id==='photoGap')$('gapValue').textContent=val(id)+' px';drawDesign();}));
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

  function inspectTransparency(img){
    try{
      const probe=document.createElement('canvas');
      probe.width=Math.min(96,img.naturalWidth);probe.height=Math.min(96,img.naturalHeight);
      const pctx=probe.getContext('2d',{willReadFrequently:true});
      pctx.drawImage(img,0,0,probe.width,probe.height);
      const data=pctx.getImageData(0,0,probe.width,probe.height).data;
      let transparent=0,partial=0;
      for(let i=3;i<data.length;i+=4){if(data[i]===0)transparent++;else if(data[i]<255)partial++;}
      return {hasTransparency:transparent>0||partial>0,transparent,partial};
    }catch(e){return {hasTransparency:false,transparent:0,partial:0};}
  }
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
      const alpha=inspectTransparency(img);
      const ratio=img.naturalWidth/img.naturalHeight;
      const target=val('orientation')==='horizontal'?1500/760:760/1500;
      const ratioDiff=Math.abs(ratio-target)/target;
      let note=alpha.hasTransparency
        ? ' Transparência detectada: as fotos devem aparecer pelas aberturas transparentes.'
        : ' ATENÇÃO: esta imagem não apresenta transparência detectável. Se tiver quadriculado desenhado no arquivo, ele ficará por cima das fotos. Use PNG com fundo realmente transparente.';
      if(ratioDiff>.04) note+=' A proporção da arte difere da prévia; ela será ajustada ao canvas e poderá ficar levemente deformada. Prefira a mesma proporção da composição.';
      $('overlayStatus').textContent=`Imagem carregada: ${file.name} (${img.naturalWidth} × ${img.naturalHeight}).${note}`;
      drawDesign();
      notify(alpha.hasTransparency?'Moldura transparente aplicada!':'Imagem aplicada. Confira o aviso sobre transparência.');
      URL.revokeObjectURL(objectUrl);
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
