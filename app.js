(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const canvas = $("resultCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  const video = $("camera");
  const photos = [null, null, null];
  const crops = [0,1,2].map(() => ({ zoom: 1, x: 0, y: 0 }));
  const photoAdjustments = [0,1,2].map(() => ({ filter: "original", brightness: 100, saturation: 100, shape: "theme" }));
  let stream = null, busy = false, toastTimer = null, layers = [], selectedLayer = -1;
  let drag = null, photoRects = [], overlayImage = null, overlayHasAlpha = false;
  let exportRendering = false;

  const themes = {
    classic:{frame:"#f4eee5",ink:"#29283b",accent:"#c96f83",layout:"strip",title:"Nossos momentos",font:"Playfair Display",emoji:"✳"},
    pink:{frame:"#dda0a0",ink:"#4d078c",accent:"#29d9f4",layout:"strip",title:"MOMENTOS ESPECIAIS",font:"Cormorant Garamond",emoji:"✨"},
    ticket:{frame:"#fff0df",ink:"#511d25",accent:"#c83d42",layout:"ticket",title:"THEATER TICKET",font:"Roboto Mono",emoji:"★"},
    theater:{frame:"#f8e9df",ink:"#681c28",accent:"#b52f3d",layout:"theater",title:"THEATER SHOW",font:"Pacifico",emoji:"🎭"},
    christmas:{frame:"#f7eee0",ink:"#174b36",accent:"#bd3039",layout:"ticket",title:"Feliz Natal!",font:"Playfair Display",emoji:"🎄"},
    birthday:{frame:"#fff0d5",ink:"#663b86",accent:"#f08baf",layout:"polaroid",title:"É dia de festa!",font:"Pacifico",emoji:"🎂"},
    easter:{frame:"#f5eafa",ink:"#624b85",accent:"#d89ac2",layout:"postcard",title:"Feliz Páscoa",font:"Playfair Display",emoji:"🐰"},
    valentine:{frame:"#fae3e8",ink:"#7e243f",accent:"#d64c75",layout:"theater",title:"Feito com amor",font:"Pacifico",emoji:"♥"},
    retro:{frame:"#e8d9c2",ink:"#302d38",accent:"#c45a42",layout:"ticket",title:"GOOD TIMES",font:"Roboto Mono",emoji:"✦"},
    graduation:{frame:"#172b4d",ink:"#fff8e5",accent:"#e0bd62",layout:"theater",title:"Nossa conquista",font:"Playfair Display",emoji:"🎓"},
    wedding:{frame:"#fffaf3",ink:"#654b3b",accent:"#b88d55",layout:"polaroid",title:"Para sempre",font:"Cormorant Garamond",emoji:"💍"},
    baby:{frame:"#e8f1f8",ink:"#526f88",accent:"#d89db5",layout:"postcard",title:"Bem-vindo, bebê!",font:"Pacifico",emoji:"🧸"},
    carnival:{frame:"#fce6ef",ink:"#7737a6",accent:"#edb83d",layout:"collage",title:"É tempo de alegria!",font:"Pacifico",emoji:"🎊"},
    halloween:{frame:"#211a2b",ink:"#fff0d6",accent:"#f39b35",layout:"ticket",title:"Noite assustadora",font:"Roboto Mono",emoji:"🎃"},
    newyear:{frame:"#152d3b",ink:"#fff5d7",accent:"#e8c66a",layout:"theater",title:"Feliz Ano Novo!",font:"Playfair Display",emoji:"🥂"}
  };
  const groups = {
    classic:["classic","pink"], celebration:["christmas","birthday","easter","graduation","baby","carnival","halloween","newyear"],
    romance:["valentine","wedding"], cinema:["ticket","theater","retro"]
  };
  const $v = id => $(id)?.value ?? "";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const photoCount = () => photos.filter(Boolean).length;

  function notify(message) {
    const el=$("toast"); if(!el) return;
    el.textContent=message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),3300);
  }
  function setText(id,text){if($(id))$(id).textContent=text;}
  function roundRect(c,x,y,w,h,r){
    c.beginPath(); c.roundRect(x,y,w,h,Math.min(r,w/2,h/2)); c.closePath();
  }
  function fontName(name){return `"${String(name||"DM Sans").replace(/[";]/g,"")}"`;}
  function waitFonts(){return document.fonts?.ready || Promise.resolve();}

  function getGeometry(){
    const horizontal=$v("orientation")==="horizontal";
    const layout=$v("layout")||"strip";
    const W=horizontal?1500:900, H=horizontal?900:1500;
    const specs={
      strip:{margin:58,top:190,bottom:250,gap:18},
      ticket:{margin:92,top:205,bottom:260,gap:22},
      theater:{margin:125,top:225,bottom:285,gap:24},
      polaroid:{margin:78,top:170,bottom:300,gap:26},
      collage:{margin:62,top:170,bottom:245,gap:18},
      postcard:{margin:72,top:210,bottom:290,gap:20}
    };
    const s=specs[layout]||specs.strip;
    let margin=horizontal?Math.max(58,s.margin*.72):s.margin;
    let top=horizontal?140:s.top, bottom=horizontal?170:s.bottom;
    const gap=s.gap+Number($v("photoGap")||12)*.8;
    const rects=[];
    if(layout==="collage" && !horizontal){
      const w=(W-margin*2-gap)/2, h=(H-top-bottom-gap*2)/3;
      rects.push({x:margin,y:top,w,h:h*2+gap});
      rects.push({x:margin+w+gap,y:top,w,h});
      rects.push({x:margin+w+gap,y:top+h+gap,w,h});
    } else if(layout==="collage" && horizontal){
      const h=(H-margin*2-top*.25-bottom*.25-gap)/2, w=(W-margin*2-gap)/2;
      rects.push({x:margin,y:top,w,h});
      rects.push({x:margin+w+gap,y:top,w,h});
      rects.push({x:margin,y:top+h+gap,w:W-margin*2,h});
    } else if(horizontal){
      const w=(W-margin*2-gap*2)/3, h=H-margin*2-top*.18-bottom*.18;
      for(let i=0;i<3;i++)rects.push({x:margin+i*(w+gap),y:(H-h)/2,w,h});
    } else {
      const w=W-margin*2, h=(H-top-bottom-gap*2)/3;
      for(let i=0;i<3;i++)rects.push({x:margin,y:top+i*(h+gap),w,h});
    }
    if(layout==="polaroid"){
      rects.forEach(r=>{r.x+=8;r.y+=4;r.w-=16;r.h-=10;});
    }
    if(layout==="postcard"){
      rects.forEach((r,i)=>{if(i===1){r.x+=12;r.w-=24;}});
    }
    return {W,H,margin,top,bottom,gap,rects,horizontal,layout};
  }

  function drawPhoto(image,r,index){
    const crop=crops[index], iw=image.naturalWidth||image.width, ih=image.naturalHeight||image.height;
    const scale=Math.max(r.w/iw,r.h/ih)*crop.zoom;
    const sw=r.w/scale, sh=r.h/scale;
    const sx=clamp((iw-sw)/2+crop.x*(iw-sw)/2,0,iw-sw);
    const sy=clamp((ih-sh)/2+crop.y*(ih-sh)/2,0,ih-sh);
    const adjustment=photoAdjustments[index];
    const shape=adjustment.shape==="theme"?$v("photoShape"):adjustment.shape;
    const radius=shape==="square"?0:shape==="round"?42:20;
    const filters={original:"",mono:"grayscale(1)",sepia:"sepia(1)",vivid:"saturate(1.65) contrast(1.08)",warm:"sepia(.28) saturate(1.25)",cool:"hue-rotate(12deg) saturate(.9)"};
    ctx.save(); roundRect(ctx,r.x,r.y,r.w,r.h,radius);ctx.clip();
    ctx.filter=`${filters[adjustment.filter]||""} brightness(${adjustment.brightness}%) saturate(${adjustment.saturation}%)`.trim();
    ctx.drawImage(image,sx,sy,sw,sh,r.x,r.y,r.w,r.h);ctx.filter="none";ctx.restore();
  }

  function fitText(text,x,y,maxWidth,size,font,color,weight="600"){
    if(!text) return;
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;
    let px=size;ctx.font=`${weight} ${px}px ${fontName(font)}`;
    while(ctx.measureText(text).width>maxWidth && px>12){px-=1;ctx.font=`${weight} ${px}px ${fontName(font)}`;}
    ctx.fillText(text,x,y,maxWidth);ctx.restore();
  }
  function wrappedLines(text,maxWidth,font,size,maxLines=3){
    ctx.font=`500 ${size}px ${fontName(font)}`;
    const words=text.split(/\s+/), lines=[];let line="";
    for(const word of words){
      const candidate=line?`${line} ${word}`:word;
      if(ctx.measureText(candidate).width>maxWidth&&line){lines.push(line);line=word;}else line=candidate;
    }
    if(line)lines.push(line);
    if(lines.length>maxLines){lines.length=maxLines;lines[maxLines-1]=lines[maxLines-1].replace(/[.,;:]?$/,"…");}
    return lines;
  }
  function star(x,y,r,color){
    ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
    ctx.closePath();ctx.fill();ctx.restore();
  }
  function heart(x,y,size,color){
    ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);ctx.fillStyle=color;ctx.beginPath();
    ctx.moveTo(0,35);ctx.bezierCurveTo(-90,-25,-48,-75,0,-35);ctx.bezierCurveTo(48,-75,90,-25,0,35);ctx.fill();ctx.restore();
  }
  function drawThemeDecor(g,theme){
    const {W,H,layout,margin,rects}=g, frame=$v("frameColor"),ink=$v("textColor"),accent=$v("accentColor");
    ctx.save();
    // Moldura-base: o fundo nunca é redesenhado sobre as fotografias.
    ctx.strokeStyle=accent;ctx.lineWidth=7;ctx.strokeRect(22,22,W-44,H-44);
    ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(42,42,W-84,H-84);
    if(layout==="ticket"){
      ctx.fillStyle=accent;
      for(let y=120;y<H-100;y+=72){ctx.beginPath();ctx.arc(22,y,18,0,Math.PI*2);ctx.arc(W-22,y,18,0,Math.PI*2);ctx.fill();}
      ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(margin, g.top-28);ctx.lineTo(W-margin,g.top-28);ctx.stroke();ctx.setLineDash([]);
    } else if(layout==="theater"){
      ctx.fillStyle=accent;
      for(let y=220;y<H-210;y+=70){roundRect(ctx,45,y,22,36,6);ctx.fill();roundRect(ctx,W-67,y,22,36,6);ctx.fill();}
      for(let x=100;x<W-70;x+=Math.max(150,W/5)){star(x,82,24,accent);}
      ctx.strokeStyle=ink;ctx.lineWidth=13;ctx.strokeRect(32,32,W-64,H-64);
    } else if(layout==="polaroid"){
      // As fotos já foram renderizadas. Nunca preencher o interior do cartão aqui,
      // pois isso cobriria as fotografias. Desenhar apenas contornos e a faixa inferior.
      rects.forEach(r=>{
        ctx.fillStyle="#fff";
        ctx.fillRect(r.x-10,r.y+r.h+2,r.w+20,42);
        ctx.strokeStyle="#d9d2ca";ctx.lineWidth=3;
        ctx.strokeRect(r.x-12,r.y-12,r.w+24,r.h+58);
        ctx.strokeStyle="#ffffff";ctx.lineWidth=5;
        ctx.strokeRect(r.x-5,r.y-5,r.w+10,r.h+10);
      });
    } else if(layout==="collage"){
      ctx.fillStyle=accent;for(let i=0;i<18;i++){const x=(i*127+37)%W,y=(i*193+70)%H;star(x,y,8+(i%3)*3,accent);}
      ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.setLineDash([12,8]);ctx.strokeRect(34,34,W-68,H-68);ctx.setLineDash([]);
    } else if(layout==="postcard"){
      ctx.strokeStyle=accent;ctx.lineWidth=10;ctx.strokeRect(30,30,W-60,H-60);
      ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.setLineDash([10,8]);ctx.strokeRect(52,52,W-104,H-104);ctx.setLineDash([]);
      ctx.font="30px sans-serif";ctx.fillStyle=accent;ctx.textAlign="right";ctx.fillText("✉",W-75,100);
    } else {
      ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(34,34,W-68,H-68);
    }
    const id=$v("template");
    if(["christmas","newyear"].includes(id)){
      for(let i=0;i<30;i++){const x=(i*139+35)%W,y=(i*211+115)%H;star(x,y,4+(i%4)*2,accent);}
    } else if(id==="birthday"||id==="carnival"){
      const colors=[accent,ink,"#f3c44f","#6bbad1"];
      for(let i=0;i<42;i++){const x=(i*97+23)%W,y=(i*173+18)%H;ctx.save();ctx.translate(x,y);ctx.rotate(i*.41);ctx.fillStyle=colors[i%colors.length];ctx.fillRect(-5,-13,10,26);ctx.restore();}
    } else if(id==="valentine"||id==="wedding"){
      for(let i=0;i<18;i++)heart((i*131+45)%W,(i*197+110)%H,18+(i%3)*5,accent);
    } else if(id==="easter"||id==="baby"){
      ctx.font="30px sans-serif";ctx.textAlign="center";ctx.fillStyle=accent;
      const icons=id==="easter"?["🌷","🐣","🌼","🐰"]:["☁️","⭐","🧸","♡"];
      for(let i=0;i<7;i++)ctx.fillText(icons[i%icons.length],70+i*(W-140)/6,90);
    } else if(id==="halloween"){
      ctx.font="32px sans-serif";ctx.textAlign="center";ctx.fillStyle=accent;
      ["🎃","🦇","✨","🕸️","🎃"].forEach((v,i)=>ctx.fillText(v,90+i*(W-180)/4,90));
    }
    ctx.restore();
  }

  function drawFrameText(g){
    const {W,H,top,bottom,margin,horizontal,layout}=g;
    const title=$v("titleText").trim(), msg=$v("messageText").trim(), small=$v("smallText").trim();
    const font=$v("fontFamily")||"DM Sans", ink=$v("textColor"), accent=$v("accentColor");
    const titleY=horizontal?62:Math.max(82,top*.48);
    if(title)fitText(title,W/2,titleY,W-margin*2-40,Number($v("fontSize")||36),font,ink,"700");
    const subY=titleY+(horizontal?42:58);
    if(small)fitText(small,W/2,subY,W-margin*2-36,horizontal?18:20,"DM Sans",accent,"700");
    const footerStart=H-bottom+25;
    let y=footerStart+24;
    const themeEmoji=$v("emojiText").trim();
    if(themeEmoji){ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`${horizontal?38:48}px sans-serif`;ctx.fillStyle=accent;ctx.fillText(themeEmoji,W/2,y);ctx.restore();y+=horizontal?42:58;}
    if(msg){
      const lines=wrappedLines(msg,W-margin*2-42,"DM Sans",horizontal?19:23,3);
      ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`500 ${horizontal?19:23}px ${fontName("DM Sans")}`;ctx.fillStyle=ink;
      lines.forEach((line,i)=>ctx.fillText(line,W/2,y+i*(horizontal?25:30),W-margin*2-42));ctx.restore();
    }
    if(layout==="theater"){
      fitText("★  SAVE THE BEST MOMENT  ★",W/2,H-48,W-margin*2,16,"Roboto Mono",accent,"700");
    } else {
      fitText("✳  FEITO PARA GUARDAR  ✳",W/2,H-48,W-margin*2,15,"DM Sans",accent,"700");
    }
  }

  function layerBox(layer){
    ctx.save();ctx.font=`${layer.weight||500} ${layer.size}px ${fontName(layer.font||"DM Sans")}`;
    const width=Math.max(ctx.measureText(layer.text).width,layer.size)*1.08;
    const height=layer.size*1.35;ctx.restore();return {width,height};
  }
  function drawLayers(showSelection=true){
    layers.forEach((layer,index)=>{
      const x=layer.x*canvas.width,y=layer.y*canvas.height,box=layerBox(layer);
      ctx.save();ctx.translate(x,y);ctx.rotate((layer.rotation||0)*Math.PI/180);
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`${layer.weight||500} ${layer.size}px ${fontName(layer.font||"DM Sans")}`;
      ctx.fillStyle=layer.color||$v("accentColor");ctx.shadowColor=layer.type==="emoji"?"transparent":"#0004";ctx.shadowBlur=layer.type==="emoji"?0:2;
      ctx.fillText(layer.text,0,0);ctx.restore();
      if(showSelection&&index===selectedLayer&&!exportRendering){
        ctx.save();ctx.translate(x,y);ctx.rotate((layer.rotation||0)*Math.PI/180);ctx.strokeStyle="#2685dc";ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(-box.width/2-8,-box.height/2-8,box.width+16,box.height+16);ctx.restore();
      }
    });
  }

  function drawDesign(options={}){
    const g=getGeometry(),{W,H,rects,layout,margin,top,bottom}=g;
    canvas.width=W;canvas.height=H;photoRects=rects;
    ctx.fillStyle=$v("frameColor")||"#f4eee5";ctx.fillRect(0,0,W,H);
    // Sombras e fotos primeiro: textos e ornamentos não são apagados por fotografias.
    rects.forEach((r,i)=>{
      ctx.save();ctx.shadowColor="#0003";ctx.shadowBlur=12;ctx.fillStyle="#fff";ctx.fillRect(r.x-5,r.y-5,r.w+10,r.h+10);ctx.restore();
      if(photos[i])drawPhoto(photos[i],r,i);
      else{
        ctx.save();ctx.fillStyle="#0000000b";ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeStyle=$v("textColor")+"88";ctx.lineWidth=3;ctx.setLineDash([12,9]);ctx.strokeRect(r.x,r.y,r.w,r.h);ctx.setLineDash([]);
        ctx.fillStyle=$v("textColor");ctx.font='700 28px "DM Sans"';ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(`FOTO ${i+1}`,r.x+r.w/2,r.y+r.h/2);ctx.restore();
      }
    });
    drawThemeDecor(g,$v("template"));
    // Contornos de acabamento são desenhados sem preencher a área útil das fotos.
    rects.forEach((r,i)=>{
      ctx.save();
      ctx.strokeStyle=$v("accentColor")||"#c96f83";
      ctx.lineWidth=layout==="theater"?7:4;
      ctx.strokeRect(r.x-2,r.y-2,r.w+4,r.h+4);
      ctx.restore();
    });
    // A arte enviada é a camada superior da moldura; os pixels transparentes revelam as fotos.
    if(overlayImage){
      ctx.save();ctx.globalAlpha=Number($v("overlayOpacity")||100)/100;ctx.drawImage(overlayImage,0,0,W,H);ctx.restore();
    }
    // Textos de título/rodapé são desenhados após as fotos para garantir visibilidade.
    drawFrameText(g);
    drawLayers(!options.export);
    setText("resultHint",photoCount()===3?"Sua tira está pronta! Arraste as fotos e os elementos para ajustar.":`${photoCount()} de 3 fotografias prontas.`);
    if($("downloadButton"))$("downloadButton").disabled=photoCount()!==3;
    if($("downloadButtonBottom"))$("downloadButtonBottom").disabled=photoCount()!==3;
  }

  function syncShots(){
    const wrap=$("shots");
    photos.forEach((photo,i)=>{
      const card=wrap?.children[i];if(!card)return;
      const box=card.querySelector("div");box.innerHTML="";
      if(photo){const img=document.createElement("img");img.src=photo.src;img.alt=`Foto ${i+1}`;box.appendChild(img);box.className="shot-photo";}
      else{box.textContent=String(i+1).padStart(2,"0");box.className="shot-empty";}
      card.querySelector("button").disabled=!photo;
    });
    setText("photoCounter",`${photoCount()}/3 fotos`);
    updatePhotoSelection();drawDesign();
  }
  function loadPhotoFile(file,index){
    return new Promise((resolve,reject)=>{
      if(!file||!file.type.startsWith("image/"))return reject(new Error("Escolha um arquivo de imagem."));
      if(file.size>18*1024*1024)return reject(new Error("Cada foto deve ter até 18 MB."));
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{URL.revokeObjectURL(url);photos[index]=img;crops[index]={zoom:1,x:0,y:0};photoAdjustments[index]={filter:"original",brightness:100,saturation:100,shape:"theme"};resolve();};
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error(`Não foi possível abrir ${file.name}.`));};
      img.src=url;
    });
  }
  function updatePhotoSelection(){
    const i=Number($v("selectedPhoto")||0),crop=crops[i],a=photoAdjustments[i];
    $("photoZoom").value=crop.zoom;setText("zoomValue",`${crop.zoom.toFixed(1).replace(".",",")}×`);
    $("photoFilter").value=a.filter;$("photoBrightness").value=a.brightness;
    $("photoSaturation").value=a.saturation;$("photoSlotShape").value=a.shape;
    setText("brightnessValue",`${a.brightness}%`);setText("saturationValue",`${a.saturation}%`);
  }

  async function startCamera(){
    if(!navigator.mediaDevices?.getUserMedia){notify("A câmera precisa de navegador compatível e página HTTPS.");return;}
    try{
      if(stream)stream.getTracks().forEach(t=>t.stop());
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"user"},width:{ideal:1280},height:{ideal:960}},audio:false});
      video.srcObject=stream;video.style.display="block";$("cameraPlaceholder").style.display="none";
      setText("cameraLabel","CÂMERA ATIVA");$("startSession").disabled=false;$("startCamera").textContent="Reiniciar câmera";
      setText("cameraMessage","Câmera pronta! Você pode fazer a sessão de três fotos.");
    }catch(error){
      let message="Não foi possível acessar a câmera. Verifique as permissões do navegador.";
      if(error.name==="NotAllowedError")message="Acesso à câmera negado. Permita o uso da câmera nas configurações do navegador.";
      if(error.name==="NotFoundError")message="Nenhuma câmera foi encontrada neste dispositivo.";
      setText("cameraMessage",message);notify(message);
    }
  }
  async function countdown(){
    const el=$("countdown");el.hidden=false;
    for(let n=3;n>0;n--){el.textContent=n;await wait(800);}
    el.textContent="✳";await wait(250);el.hidden=true;
  }
  async function captureOne(index){
    if(!video.videoWidth)throw new Error("A câmera ainda está carregando.");
    const shot=document.createElement("canvas");shot.width=video.videoWidth;shot.height=video.videoHeight;
    const c=shot.getContext("2d");
    // Espelha somente a câmera frontal; mantém o resultado natural da selfie.
    const facing=stream?.getVideoTracks?.()[0]?.getSettings?.().facingMode;
    if(facing==="user"){c.translate(shot.width,0);c.scale(-1,1);}
    c.drawImage(video,0,0,shot.width,shot.height);
    const image=new Image();
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=shot.toDataURL("image/jpeg",.95);});
    photos[index]=image;crops[index]={zoom:1,x:0,y:0};photoAdjustments[index]={filter:"original",brightness:100,saturation:100,shape:"theme"};syncShots();
  }
  async function runSession(){
    if(busy)return;busy=true;$("startSession").disabled=true;
    try{
      for(let i=0;i<3;i++){if(photos[i])continue;setText("cameraMessage",`Prepare-se para a foto ${i+1} de 3.`);await countdown();await captureOne(i);}
      setText("cameraMessage","Sessão concluída! Personalize sua tira.");notify("As três fotografias estão prontas!");
    }catch(e){notify(e.message);}
    finally{busy=false;$("startSession").disabled=!stream;}
  }
  async function retake(index){
    if(!stream){notify("Ative a câmera primeiro.");return;}if(busy)return;
    busy=true;$("startSession").disabled=true;
    try{setText("cameraMessage",`Vamos refazer a foto ${index+1}.`);await countdown();await captureOne(index);notify(`Foto ${index+1} atualizada.`);}
    catch(e){notify(e.message);}finally{busy=false;$("startSession").disabled=false;}
  }

  function addLayer(text,type){
    text=String(text||"").trim();if(!text){notify("Digite um texto ou emoji antes de adicionar.");return;}
    layers.push({text,type,x:.5,y:.48,size:type==="emoji"?58:36,color:$v("accentColor"),font:$v("layerFont")||"DM Sans",rotation:0,weight:600});
    selectedLayer=layers.length-1;syncLayerControls();drawDesign();notify("Elemento adicionado. Arraste-o na prévia.");
  }
  function syncLayerControls(){
    const layer=layers[selectedLayer],active=!!layer;
    ["deleteLayer","layerSize","layerColor","layerRotation","layerFont"].forEach(id=>{if($(id))$(id).disabled=!active;});
    if(!active)return;
    $("layerSize").value=layer.size;setText("layerSizeValue",`${layer.size} px`);
    $("layerColor").value=layer.color||$v("accentColor");$("layerRotation").value=layer.rotation||0;
    setText("layerRotationValue",`${layer.rotation||0}°`);$("layerFont").value=layer.font||"DM Sans";
  }
  function pointerPoint(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};
  }
  function findLayer(p){
    for(let i=layers.length-1;i>=0;i--){
      const l=layers[i],b=layerBox(l),x=l.x*canvas.width,y=l.y*canvas.height;
      if(Math.abs(p.x-x)<=b.width/2+14&&Math.abs(p.y-y)<=b.height/2+14)return i;
    }return -1;
  }
  canvas.addEventListener("pointerdown",e=>{
    const p=pointerPoint(e),li=findLayer(p);
    if(li>=0){selectedLayer=li;syncLayerControls();drag={kind:"layer",index:li,last:p};canvas.setPointerCapture(e.pointerId);drawDesign();return;}
    const pi=photoRects.findIndex(r=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);
    if(pi>=0){$("selectedPhoto").value=String(pi);updatePhotoSelection();drag={kind:"photo",index:pi,last:p};canvas.setPointerCapture(e.pointerId);return;}
    selectedLayer=-1;syncLayerControls();drawDesign();
  });
  canvas.addEventListener("pointermove",e=>{
    if(!drag)return;const p=pointerPoint(e),dx=p.x-drag.last.x,dy=p.y-drag.last.y;
    if(drag.kind==="layer"){
      const l=layers[drag.index];l.x=clamp(l.x+dx/canvas.width,0,1);l.y=clamp(l.y+dy/canvas.height,0,1);
    }else{
      const r=photoRects[drag.index],c=crops[drag.index];
      c.x=clamp(c.x-dx/Math.max(1,r.w)*2,-1,1);c.y=clamp(c.y-dy/Math.max(1,r.h)*2,-1,1);
    }
    drag.last=p;drawDesign();
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>canvas.addEventListener(ev,()=>{drag=null;}));

  function applyTheme(showToast=true){
    const id=$v("template"),t=themes[id];if(!t)return;
    $("frameColor").value=t.frame;$("textColor").value=t.ink;$("accentColor").value=t.accent;
    $("layout").value=t.layout;$("orientation").value="vertical";$("titleText").value=t.title;
    $("fontFamily").value=t.font;$("emojiText").value=t.emoji;
    layers=[];selectedLayer=-1;syncLayerControls();
    document.querySelectorAll("[data-template-card]").forEach(card=>card.classList.toggle("active",card.dataset.templateCard===id));
    const descriptions={
      classic:"Clássico: composição limpa e elegante.",pink:"Momentos especiais: rosa, violeta e azul vibrante.",
      ticket:"Ingresso: visual de bilhete para guardar a ocasião.",theater:"Cinema: letreiro, estrelas e detalhes de filme.",
      christmas:"Natal: tons tradicionais e brilho festivo.",birthday:"Aniversário: confetes e cores alegres.",
      easter:"Páscoa: flores, coelhinhos e tons suaves.",valentine:"Romântico: corações e tons delicados.",
      retro:"Retrô: visual vintage.",graduation:"Formatura: azul profundo e detalhes dourados.",
      wedding:"Casamento: composição clara e elegante.",baby:"Chá de bebê: tons suaves e elementos delicados.",
      carnival:"Carnaval: cores e confetes.",halloween:"Halloween: abóboras e clima divertido.",
      newyear:"Ano Novo: azul profundo e detalhes dourados."
    };
    setText("templateDescription",descriptions[id]||"Modelo aplicado.");drawDesign();
    if(showToast)notify("Tema aplicado. Você ainda pode personalizar todos os detalhes.");
  }
  function refreshDesign(){
    if($("fontSizeValue"))setText("fontSizeValue",`${$v("fontSize")} px`);
    if($("gapValue"))setText("gapValue",`${$v("photoGap")} px`);
    if($("overlayOpacityValue"))setText("overlayOpacityValue",`${$v("overlayOpacity")}%`);
    drawDesign();
  }
  function download(){
    if(photoCount()!==3){notify("Capture ou envie as três fotografias antes de salvar.");return;}
    selectedLayer=-1;syncLayerControls();exportRendering=true;drawDesign({export:true});
    canvas.toBlob(blob=>{
      exportRendering=false;drawDesign();
      if(!blob){notify("Não foi possível gerar o PNG.");return;}
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download=`minha-cabine-${new Date().toISOString().slice(0,10)}.png`;
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
      notify("PNG salvo com sucesso!");
    },"image/png");
  }

  // Camera and capture controls
  $("startCamera").addEventListener("click",startCamera);
  $("startSession").addEventListener("click",runSession);
  document.querySelectorAll("[data-retake]").forEach(btn=>btn.addEventListener("click",()=>retake(Number(btn.dataset.retake))));
  $("photoUpload").addEventListener("change",async e=>{
    const files=Array.from(e.target.files||[]).slice(0,3);
    if(!files.length)return;
    try{for(let i=0;i<files.length;i++)await loadPhotoFile(files[i],i);syncShots();notify(`${files.length} fotografia(s) carregada(s).`);}
    catch(err){notify(err.message);}finally{e.target.value="";}
  });
  $("clearPhotos").addEventListener("click",()=>{photos.fill(null);crops.forEach(c=>Object.assign(c,{zoom:1,x:0,y:0}));photoAdjustments.forEach(a=>Object.assign(a,{filter:"original",brightness:100,saturation:100,shape:"theme"}));syncShots();notify("Fotografias removidas.");});

  // Theme library and controls
  $("template").addEventListener("change",()=>applyTheme());
  document.querySelectorAll("[data-template-card]").forEach(card=>card.addEventListener("click",()=>{
    $("template").value=card.dataset.templateCard;applyTheme();
  }));
  $("templateCategory").addEventListener("change",()=>{
    const category=$v("templateCategory");
    document.querySelectorAll("[data-template-card]").forEach(card=>{
      card.hidden=category!=="all"&&!(groups[category]||[]).includes(card.dataset.templateCard);
    });
  });
  ["layout","orientation","frameColor","textColor","accentColor","titleText","fontFamily","fontSize","messageText","emojiText","photoShape","photoGap","smallText"].forEach(id=>{
    $(id).addEventListener("input",refreshDesign);$(id).addEventListener("change",refreshDesign);
  });

  // Crop controls
  $("selectedPhoto").addEventListener("change",updatePhotoSelection);
  $("photoZoom").addEventListener("input",()=>{
    crops[Number($v("selectedPhoto"))].zoom=Number($v("photoZoom"));setText("zoomValue",`${Number($v("photoZoom")).toFixed(1).replace(".",",")}×`);drawDesign();
  });
  $("centerPhoto").addEventListener("click",()=>{
    crops[Number($v("selectedPhoto"))]={zoom:1,x:0,y:0};updatePhotoSelection();drawDesign();notify("Enquadramento centralizado.");
  });

  // Ajustes individuais das três fotografias
  const selectedAdjustment=()=>photoAdjustments[Number($v("selectedPhoto")||0)];
  $("photoFilter").addEventListener("change",()=>{selectedAdjustment().filter=$v("photoFilter");drawDesign();});
  $("photoBrightness").addEventListener("input",()=>{selectedAdjustment().brightness=Number($v("photoBrightness"));setText("brightnessValue",`${$v("photoBrightness")}%`);drawDesign();});
  $("photoSaturation").addEventListener("input",()=>{selectedAdjustment().saturation=Number($v("photoSaturation"));setText("saturationValue",`${$v("photoSaturation")}%`);drawDesign();});
  $("photoSlotShape").addEventListener("change",()=>{selectedAdjustment().shape=$v("photoSlotShape");drawDesign();});
  $("resetSelectedPhoto").addEventListener("click",()=>{
    const i=Number($v("selectedPhoto")||0);crops[i]={zoom:1,x:0,y:0};photoAdjustments[i]={filter:"original",brightness:100,saturation:100,shape:"theme"};
    updatePhotoSelection();drawDesign();notify(`Ajustes da Foto ${i+1} restaurados.`);
  });

  // Free text and emoji layers
  $("addSticker").addEventListener("click",()=>addLayer($v("stickerInput"),"emoji"));
  $("addFreeText").addEventListener("click",()=>addLayer($v("freeTextInput"),"text"));
  $("layerSize").addEventListener("input",()=>{
    if(selectedLayer<0)return;layers[selectedLayer].size=Number($v("layerSize"));setText("layerSizeValue",`${$v("layerSize")} px`);drawDesign();
  });
  $("layerColor").addEventListener("input",()=>{if(selectedLayer<0)return;layers[selectedLayer].color=$v("layerColor");drawDesign();});
  $("layerRotation").addEventListener("input",()=>{if(selectedLayer<0)return;layers[selectedLayer].rotation=Number($v("layerRotation"));setText("layerRotationValue",`${$v("layerRotation")}°`);drawDesign();});
  $("layerFont").addEventListener("change",()=>{if(selectedLayer<0)return;layers[selectedLayer].font=$v("layerFont");drawDesign();});
  $("deleteLayer").addEventListener("click",()=>{
    if(selectedLayer<0)return;layers.splice(selectedLayer,1);selectedLayer=-1;syncLayerControls();drawDesign();
  });
  $("clearLayers").addEventListener("click",()=>{layers=[];selectedLayer=-1;syncLayerControls();drawDesign();});

  // User supplied PNG/WEBP frame: warn if no transparency is detected.
  $("frameOverlayInput").addEventListener("change",e=>{
    const file=e.target.files?.[0];if(!file)return;
    if(!file.type.startsWith("image/")){notify("Escolha uma imagem PNG, JPG ou WEBP.");return;}
    if(file.size>20*1024*1024){notify("A moldura deve ter até 20 MB.");e.target.value="";return;}
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      overlayImage=img;overlayHasAlpha=false;
      try{
        const probe=document.createElement("canvas");probe.width=32;probe.height=32;
        const pc=probe.getContext("2d",{willReadFrequently:true});pc.drawImage(img,0,0,32,32);
        const data=pc.getImageData(0,0,32,32).data;
        for(let i=3;i<data.length;i+=4)if(data[i]<245){overlayHasAlpha=true;break;}
      }catch(_){}
      $("clearFrameOverlay").disabled=false;
      setText("overlayStatus",`${file.name} · ${img.naturalWidth} × ${img.naturalHeight}${overlayHasAlpha?" · transparência detectada":" · sem transparência detectável: a arte poderá cobrir as fotos"}`);
      drawDesign();URL.revokeObjectURL(url);
      if(!overlayHasAlpha)notify("A imagem parece não ter transparência. Use PNG/WEBP com as áreas das fotos vazadas.");
      else notify("Moldura carregada com transparência.");
    };
    img.onerror=()=>{URL.revokeObjectURL(url);notify("Não foi possível abrir essa imagem.");};
    img.src=url;
  });
  $("clearFrameOverlay").addEventListener("click",()=>{
    overlayImage=null;overlayHasAlpha=false;$("frameOverlayInput").value="";$("clearFrameOverlay").disabled=true;
    setText("overlayStatus","Nenhuma moldura personalizada carregada.");drawDesign();notify("Moldura removida.");
  });
  $("overlayOpacity").addEventListener("input",refreshDesign);

  $("resetDesign").addEventListener("click",()=>{
    $("template").value="classic";applyTheme(false);
    $("photoShape").value="soft";$("photoGap").value=12;$("fontSize").value=34;
    $("messageText").value="";$("smallText").value="";$("emojiText").value="✳";
    $("orientation").value="vertical";$("layout").value="strip";$("overlayOpacity").value=100;
    layers=[];selectedLayer=-1;crops.forEach(c=>Object.assign(c,{zoom:1,x:0,y:0}));photoAdjustments.forEach(a=>Object.assign(a,{filter:"original",brightness:100,saturation:100,shape:"theme"}));
    syncLayerControls();updatePhotoSelection();refreshDesign();notify("Personalização restaurada.");
  });
  $("downloadButton").addEventListener("click",download);
  $("downloadButtonBottom").addEventListener("click",download);
  window.addEventListener("pagehide",()=>{if(stream)stream.getTracks().forEach(t=>t.stop());});

  waitFonts().then(()=>{applyTheme(false);syncShots();});
})();