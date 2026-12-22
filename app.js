(() => {
  const $ = (id) => document.getElementById(id);
  const video = $('camera');
  const canvas = $('resultCanvas');
  const ctx = canvas.getContext('2d');
  const photos = [null, null, null];
  let stream = null;
  let capturing = false;
  let toastTimer;

  const controls = ['orientation','theme','frameColor','textColor','accentColor','titleText','fontFamily','fontSize','messageText','emojiText','photoShape','photoGap','smallText'];
  const themePresets = {
    clean: ['#f4eee5','#29283b','#c96f83'], vintage: ['#e8dcc7','#4b392e','#a66b45'],
    romantic: ['#f8e8eb','#573b50','#d56f91'], party: ['#fff2c9','#30264b','#ef765f'],
    night: ['#222238','#f7f3ff','#a99be8']
  };

  function notify(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }
  function getVal(id) { return $(id).value; }
  function roundedRect(c, x, y, w, h, r) {
    c.beginPath(); c.roundRect(x, y, w, h, r); c.closePath();
  }
  function drawCover(image, x, y, w, h, radius) {
    ctx.save(); roundedRect(ctx,x,y,w,h,radius); ctx.clip();
    const scale = Math.max(w/image.width, h/image.height);
    const sw = w/scale, sh = h/scale;
    const sx = (image.width-sw)/2, sy = (image.height-sh)/2;
    ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h); ctx.restore();
  }
  function wrapText(text, maxWidth, font) {
    ctx.font = font;
    const words = text.split(/\s+/); const lines = []; let line = '';
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
      else line = test;
    }
    if (line) lines.push(line); return lines;
  }
  function drawDesign() {
    const horizontal = getVal('orientation') === 'horizontal';
    const W = horizontal ? 1500 : 760;
    const H = horizontal ? 760 : 1500;
    canvas.width = W; canvas.height = H;
    const frame = getVal('frameColor'), ink = getVal('textColor'), accent = getVal('accentColor');
    const title = getVal('titleText').trim(); const message = getVal('messageText').trim();
    const emoji = getVal('emojiText').trim(); const small = getVal('smallText').trim();
    const gap = Number(getVal('photoGap')) * (horizontal ? 1.5 : 1.25);
    const margin = horizontal ? 48 : 54;
    ctx.fillStyle = frame; ctx.fillRect(0,0,W,H);
    // Fine inner border gives the strip a finished, printable edge.
    ctx.strokeStyle = `${ink}30`; ctx.lineWidth = 2; ctx.strokeRect(18,18,W-36,H-36);
    const topBand = horizontal ? 105 : 92;
    const footerBand = horizontal ? 210 : 280;
    const photoAreaW = horizontal ? (W-margin*2-gap*2)/3 : W-margin*2;
    const photoAreaH = horizontal ? H-margin*2-topBand-footerBand : (H-margin*2-topBand-footerBand-gap*2)/3;
    const startX = margin;
    const startY = margin + topBand;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = accent; ctx.font = `700 ${horizontal?20:18}px "DM Sans"`; ctx.fillText(small || 'MINHA CABINE · PHOTO STRIP',W/2,margin+20);
    ctx.fillStyle = ink; ctx.font = `600 ${horizontal?34:31}px "DM Sans"`; ctx.fillText('MOMENTOS ESPECIAIS',W/2,margin+58);
    for (let i=0;i<3;i++) {
      const x = horizontal ? startX+i*(photoAreaW+gap) : startX;
      const y = horizontal ? startY : startY+i*(photoAreaH+gap);
      const radius = getVal('photoShape')==='square'?0:getVal('photoShape')==='round'?28:12;
      ctx.fillStyle = '#00000012'; roundedRect(ctx,x-3,y-3,photoAreaW+6,photoAreaH+6,radius+3); ctx.fill();
      if (photos[i]) drawCover(photos[i],x,y,photoAreaW,photoAreaH,radius);
      else {
        ctx.fillStyle = `${ink}0d`; roundedRect(ctx,x,y,photoAreaW,photoAreaH,radius); ctx.fill();
        ctx.strokeStyle = `${ink}35`; ctx.setLineDash([10,8]); ctx.lineWidth=2; roundedRect(ctx,x+2,y+2,photoAreaW-4,photoAreaH-4,radius); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = `${ink}88`; ctx.font = `600 ${horizontal?27:30}px "DM Sans"`; ctx.fillText(`FOTO ${i+1}`,x+photoAreaW/2,y+photoAreaH/2);
      }
    }
    const footerY = horizontal ? H-margin-footerBand+8 : H-margin-footerBand+8;
    const contentCenterX = W/2;
    if (emoji) { ctx.fillStyle=accent; ctx.font=`${horizontal?48:54}px "DM Sans"`; ctx.fillText(emoji,contentCenterX,footerY+26); }
    const titleY = footerY+(emoji?83:42);
    const titleSize = Number(getVal('fontSize')) * (horizontal?1.25:1.35);
    ctx.fillStyle=ink; ctx.font=`${titleSize}px "${getVal('fontFamily')}"`;
    const titleLines = wrapText(title || 'Um momento para recordar',W-margin*2-30,ctx.font).slice(0,2);
    titleLines.forEach((line,i)=>ctx.fillText(line,contentCenterX,titleY+i*(titleSize*1.18)));
    const msgY = titleY+titleLines.length*titleSize*1.18+15;
    ctx.fillStyle=ink; ctx.globalAlpha=.78; ctx.font=`500 ${horizontal?22:23}px "DM Sans"`;
    const messageLines = message ? wrapText(message,W-margin*2-40,ctx.font).slice(0,2) : [];
    messageLines.forEach((line,i)=>ctx.fillText(line,contentCenterX,msgY+i*30)); ctx.globalAlpha=1;
    ctx.fillStyle=accent; ctx.font=`700 ${horizontal?16:17}px "DM Sans"`; ctx.fillText('✳  FEITO PARA GUARDAR  ✳',W/2,H-margin-17);
    $('resultHint').textContent = photos.every(Boolean) ? 'Sua tira está pronta! Ajuste os detalhes ou salve a imagem.' : `${photos.filter(Boolean).length} de 3 fotografias capturadas.`;
    $('downloadButton').disabled = !photos.every(Boolean);
    $('downloadButtonBottom').disabled = !photos.every(Boolean);
  }
  function updateShots() {
    photos.forEach((photo,i)=>{
      const box = $('shots').children[i].querySelector('div');
      box.innerHTML = '';
      if (photo) { const img=document.createElement('img'); img.src=photo.src; img.alt=`Fotografia ${i+1}`; box.appendChild(img); box.style.border='1px solid #e9e5e1'; }
      else { box.textContent=String(i+1).padStart(2,'0'); box.className='shot-empty'; box.style.border='1px dashed #d9d4d5'; }
      $('shots').children[i].querySelector('button').disabled = !photo;
    });
    $('photoCounter').textContent = `${photos.filter(Boolean).length}/3 fotos`;
    drawDesign();
  }
  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) { notify('A câmera exige um navegador compatível e uma página HTTPS.'); return; }
    try {
      if (stream) stream.getTracks().forEach(t=>t.stop());
      stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
      video.srcObject=stream; video.style.display='block'; $('cameraPlaceholder').style.display='none';
      $('cameraLabel').textContent='CÂMERA ATIVA'; $('startSession').disabled=false; $('cameraMessage').textContent='Câmera pronta! Quando estiver preparado, comece sua sessão.';
      $('startCamera').textContent='Reiniciar câmera';
    } catch(error) {
      let message='Não foi possível acessar a câmera. Verifique a permissão do navegador.';
      if (error.name==='NotAllowedError') message='Acesso negado. Permita o uso da câmera nas configurações do navegador e tente novamente.';
      if (error.name==='NotFoundError') message='Nenhuma câmera foi encontrada neste dispositivo.';
      $('cameraMessage').textContent=message; notify(message);
    }
  }
  const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
  async function countdown() {
    const el=$('countdown'); el.hidden=false;
    for (let n=3;n>0;n--) { el.textContent=n; await wait(850); }
    el.textContent='✳'; await wait(250); el.hidden=true;
  }
  function takePhoto(index) {
    if (!video.videoWidth) throw new Error('A câmera ainda está carregando.');
    const shot=document.createElement('canvas'); shot.width=video.videoWidth; shot.height=video.videoHeight;
    const c=shot.getContext('2d'); c.translate(shot.width,0); c.scale(-1,1); c.drawImage(video,0,0,shot.width,shot.height);
    const image=new Image(); image.src=shot.toDataURL('image/jpeg',.92);
    image.onload=()=>{photos[index]=image; updateShots();};
  }
  async function runSession() {
    if (capturing) return; capturing=true; $('startSession').disabled=true;
    try {
      for(let i=0;i<3;i++) { if(photos[i]) continue; $('cameraMessage').textContent=`Prepare-se para a foto ${i+1} de 3.`; await countdown(); takePhoto(i); await wait(400); }
      $('cameraMessage').textContent='Sessão concluída! Você pode refazer qualquer foto ou personalizar sua tira.'; notify('Suas três fotos foram capturadas!');
    } catch(e) { notify(e.message); }
    finally { capturing=false; $('startSession').disabled=false; }
  }
  function retake(index) {
    if(!stream) { notify('Ative a câmera primeiro.'); return; }
    if(capturing) return;
    capturing=true; $('startSession').disabled=true;
    (async()=>{try{$('cameraMessage').textContent=`Vamos refazer a foto ${index+1}.`;await countdown();takePhoto(index);$('cameraMessage').textContent='Foto atualizada!';}catch(e){notify(e.message);}finally{capturing=false;$('startSession').disabled=false;}})();
  }
  function download() {
    if(!photos.every(Boolean)) return;
    drawDesign(); canvas.toBlob(blob=>{
      if(!blob){notify('Não foi possível gerar a imagem. Tente novamente.');return;}
      const url=URL.createObjectURL(blob); const a=document.createElement('a');
      a.href=url; a.download=`minha-cabine-${new Date().toISOString().slice(0,10)}.png`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      notify('Imagem salva! Sua recordação está pronta.');
    },'image/png');
  }
  function applyTheme() {
    const preset=themePresets[getVal('theme')]; if(!preset) return;
    $('frameColor').value=preset[0]; $('textColor').value=preset[1]; $('accentColor').value=preset[2]; drawDesign();
  }
  $('startCamera').addEventListener('click',startCamera);
  $('startSession').addEventListener('click',runSession);
  document.querySelectorAll('[data-retake]').forEach(btn=>btn.addEventListener('click',()=>retake(Number(btn.dataset.retake))));
  controls.forEach(id=>$(id).addEventListener('input',()=>{
    if(id==='fontSize') $('fontSizeValue').textContent=`${getVal(id)} px`;
    if(id==='photoGap') $('gapValue').textContent=`${getVal(id)} px`;
    if(id==='theme' && getVal(id)!=='custom') applyTheme(); else drawDesign();
  }));
  $('resetDesign').addEventListener('click',()=>{ $('theme').value='clean'; $('orientation').value='vertical'; $('titleText').value='Nossos momentos'; $('messageText').value=''; $('emojiText').value='♡'; $('fontFamily').value='DM Sans'; $('fontSize').value=34; $('fontSizeValue').textContent='34 px'; $('photoShape').value='soft'; $('photoGap').value=12; $('gapValue').textContent='12 px'; $('smallText').value=''; applyTheme(); notify('Tema restaurado.'); });
  $('downloadButton').addEventListener('click',download); $('downloadButtonBottom').addEventListener('click',download);
  window.addEventListener('pagehide',()=>{if(stream)stream.getTracks().forEach(t=>t.stop());});
  drawDesign(); updateShots();
})();
