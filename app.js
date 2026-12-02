'use strict';
const $=id=>document.getElementById(id);
const MAX_IMG=300000, JPEG='data:image/jpeg;base64,';
const okImg=s=>typeof s==='string'&&s.startsWith(JPEG)&&s.length<MAX_IMG;
const okColor=c=>typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c);
let db=null,color='#ff3b5c',tinted=true,frames=[],stream=null,strips=[],mineId=null,myData=null,busy=false,posting=false;
const FW=280,FH=210,PAD=16,GAP=12,FOOT=64,SW=FW+PAD*2,SH=PAD+4*FH+3*GAP+FOOT;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function show(id){document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo(0,0)}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),3200)}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function note(h,p){$('noteH').textContent=h;$('noteP').textContent=p||'';show('note')}

/* ================= light colour ================= */
function setColor(c,t=true){color=c;tinted=t;document.documentElement.style.setProperty('--c',t?c:'#d9d2cf');
  ['t1','t2'].forEach(i=>$(i).style.display=t?'block':'none');$('hexl').textContent=t?c:'natural light'}
function hsl2hex(h){const l=.55,k=n=>(n+h/30)%12,a=Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));
  return '#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('')}
const wheel=$('wheel'),knob=$('knob');let drag=false;
function pick(e){const r=wheel.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const a=Math.atan2(y,x)*180/Math.PI,ang=a*Math.PI/180,R=r.width*.36;
  knob.style.left=r.width/2+Math.cos(ang)*R+'px';knob.style.top=r.height/2+Math.sin(ang)*R+'px';setColor(hsl2hex((a+360)%360))}
wheel.addEventListener('pointerdown',e=>{drag=true;wheel.setPointerCapture(e.pointerId);pick(e)});
wheel.addEventListener('pointermove',e=>drag&&pick(e));
wheel.addEventListener('pointerup',()=>drag=false);
$('mid').addEventListener('click',()=>{setColor('#d9d2cf',false);knob.style.left='-99px'});

/* ================= camera + shooting ================= */
async function cam(){
  if(stream)return;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
    $('v').srcObject=stream;$('camMsg').style.display='none';$('shoot').disabled=false}
  catch(e){$('camMsg').style.display='flex';$('camMsg').textContent='Camera blocked. Allow camera access for this page (lock icon in the address bar), then reload.'}
}
function stopCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$('camMsg').textContent='Allow the camera to switch the booth on…';$('camMsg').style.display='flex';$('shoot').disabled=true}
function grab(){
  const v=$('v'),c=document.createElement('canvas');c.width=FW*2;c.height=FH*2;const x=c.getContext('2d');
  const vw=v.videoWidth||1280,vh=v.videoHeight||960,tr=c.width/c.height;let sw=vw,sh=vw/tr;if(sh>vh){sh=vh;sw=vh*tr}
  x.save();x.translate(c.width,0);x.scale(-1,1);x.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,c.width,c.height);x.restore();
  if(tinted){x.globalCompositeOperation='soft-light';x.globalAlpha=.7;x.fillStyle=color;x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='screen';x.globalAlpha=.55;const g=x.createRadialGradient(c.width/2,c.height/2,c.width*.2,c.width/2,c.height/2,c.width*.75);
    g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,color);x.fillStyle=g;x.fillRect(0,0,c.width,c.height)}
  x.globalCompositeOperation='source-over';x.globalAlpha=1;return c}
function drawSlots(){const s=$('slots');s.textContent='';for(let i=0;i<4;i++){const d=el('div','slot');if(frames[i]){d.classList.add('f');d.style.backgroundImage=`url(${frames[i].toDataURL('image/jpeg',.5)})`}s.appendChild(d)}}
async function shoot(){
  if(busy)return;busy=true;frames=[];drawSlots();$('shoot').hidden=true;$('redo').hidden=true;$('keep').hidden=true;
  await wait(300);
  for(let i=0;i<4;i++){
    if(!busy)return;
    $('flood').style.background=tinted?color:'#fff';
    for(let n=3;n>0;n--){$('cd').textContent=n;await wait(n===1?500:900);if(!busy)return}
    $('flood').classList.add('on');await wait(450);if(!busy)return;
    $('cd').textContent='';frames.push(grab());await wait(250);
    $('flood').classList.remove('on');drawSlots();await wait(800)}
  busy=false;$('redo').hidden=false;$('keep').hidden=false;
}
$('shoot').addEventListener('click',shoot);$('redo').addEventListener('click',shoot);

/* ================= strip composition ================= */
function compose(){
  const k=2,c=document.createElement('canvas');c.width=SW*k;c.height=SH*k;const x=c.getContext('2d');x.scale(k,k);
  x.fillStyle='#f3ecdf';x.fillRect(0,0,SW,SH);
  const g=x.createLinearGradient(0,0,0,SH);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,tinted?color+'55':'rgba(0,0,0,.05)');x.fillStyle=g;x.fillRect(0,0,SW,SH);
  frames.forEach((f,i)=>{const y=PAD+i*(FH+GAP);x.drawImage(f,PAD,y,FW,FH);
    const vg=x.createLinearGradient(0,y,0,y+FH);vg.addColorStop(0,'rgba(0,0,0,.12)');vg.addColorStop(.5,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.18)');x.fillStyle=vg;x.fillRect(PAD,y,FW,FH)});
  x.globalAlpha=.07;for(let i=0;i<2600;i++){x.fillStyle=Math.random()>.5?'#000':'#fff';x.fillRect(Math.random()*SW,Math.random()*SH,1,1)}x.globalAlpha=1;
  const fy=SH-FOOT+10,nm=cleanName()||'booth guest';
  x.fillStyle='#1a1418';x.font='italic 500 22px Fraunces,Georgia,serif';x.textAlign='center';x.fillText(nm,SW/2,fy+16);
  x.font='500 9px "DM Mono",monospace';x.fillStyle='#6b5f66';x.fillText(new Date().toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}).toUpperCase()+'  ·  BOOTH NO.1',SW/2,fy+34);
  x.fillStyle=tinted?color:'#8a8085';x.beginPath();x.arc(SW/2,fy+46,4,0,7);x.fill();
  let q=.8,u;do{u=c.toDataURL('image/jpeg',q);q-=.1}while(u.length>170000&&q>.3);return u}
const cleanName=()=>($('nm').value||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,30);

/* ================= wall ================= */
function render(){
  const w=$('strips'),good=strips.filter(s=>okImg(s.img));
  $('cnt0').textContent=good.length?`${good.length} strip${good.length>1?'s':''} on the wall`:'';
  $('wt').textContent=good.length?`the wall · ${good.length}`:'the wall';
  const ids=new Set(good.map(s=>s.id));
  w.querySelectorAll('.strip').forEach(e=>{if(!ids.has(e.dataset.id))e.remove()});
  const have=new Set([...w.querySelectorAll('.strip')].map(e=>e.dataset.id));
  w.querySelectorAll('.empty').forEach(e=>e.remove());
  if(!good.length){w.appendChild(el('div','empty','no strips yet. be the first.'));return}
  let added=false;
  good.forEach(s=>{if(have.has(s.id))return;added=true;
    const d=el('div','strip'+(s.id===mineId?' me':''));d.dataset.id=s.id;
    const im=new Image();im.src=s.img;im.alt='photo strip by '+String(s.name||'guest').slice(0,30);d.appendChild(im);w.appendChild(d)});
  if(added)setTimeout(()=>{const m=w.querySelector('.me')||w.lastElementChild;m&&m.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})},300);
}
function listen(){
  db.collection('strips').orderBy('ts','desc').limit(30).onSnapshot(s=>{
    const arr=s.docs.map(d=>({id:d.id,...d.data()})).reverse();
    if(mineId&&myData&&!arr.find(a=>a.id===mineId))arr.push(myData);strips=arr;render()},
    ()=>toast('Could not reach the wall'));
}

/* ================= posting ================= */
$('keep').addEventListener('click',async()=>{
  if(posting)return;posting=true;
  const img=compose();
  if(!okImg(img)){toast('Strip too large, retake');posting=false;return}
  const ref=db.collection('strips').doc(),id=ref.id;
  const data={img,name:cleanName()||'booth guest',color:tinted?color:'#ffffff',ts:Date.now()};
  try{await ref.set(data)}catch(e){toast('Could not post your strip. Try again.');posting=false;return}
  mineId=id;myData={id,...data};posting=false;
  render();show('wall');stopCam();
});
$('again').addEventListener('click',()=>{frames=[];drawSlots();$('shoot').hidden=false;$('redo').hidden=true;$('keep').hidden=true;busy=false;show('booth');cam()});
$('go').addEventListener('click',()=>{frames=[];busy=false;$('shoot').hidden=false;$('redo').hidden=true;$('keep').hidden=true;show('booth');drawSlots();setColor(color);cam()});
$('seeWall').addEventListener('click',()=>{render();show('wall')});
$('backB').addEventListener('click',()=>{busy=false;$('flood').classList.remove('on');$('cd').textContent='';stopCam();show('intro')});
$('backW').addEventListener('click',()=>show('intro'));
$('print').addEventListener('click',()=>{try{window.print()}catch(e){toast('Print blocked here. Use Story pic to save.')}});

/* ================= story image ================= */
const loadImg=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=s});
$('story').addEventListener('click',async()=>{
  const list=strips.filter(s=>okImg(s.img)).slice(-3);if(!list.length)return;
  const imgs=await Promise.all(list.map(s=>loadImg(s.img)));
  const c=$('cv');c.width=1080;c.height=1920;const x=c.getContext('2d');
  const col=okColor(myData&&myData.color)?myData.color:(okColor(color)?color:'#ff3b5c');
  const g=x.createRadialGradient(540,780,60,540,900,1300);g.addColorStop(0,col);g.addColorStop(.5,col+'66');g.addColorStop(1,'#07050a');
  x.fillStyle='#07050a';x.fillRect(0,0,1080,1920);x.fillStyle=g;x.fillRect(0,0,1080,1920);
  const n=imgs.length,gap=16,w=Math.min(330,(1000-gap*(n-1))/n),h=w*imgs[0].height/imgs[0].width,x0=(1080-(w*n+gap*(n-1)))/2,y0=(1920-h)/2+30;
  imgs.forEach((im,i)=>{x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=50;x.shadowOffsetY=24;x.drawImage(im,x0+i*(w+gap),y0,w,h);x.restore()});
  x.textAlign='center';x.fillStyle='#fff';x.font='italic 500 120px Fraunces,Georgia,serif';x.fillText('booth no. 1',540,230);
  x.font='500 28px "DM Mono",monospace';x.fillStyle='rgba(255,255,255,.8)';x.fillText('ADD YOURS TO THE WALL',540,300);x.fillText(strips.length+' STRIPS AND COUNTING',540,1790);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='booth-story.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
});

/* ================= boot ================= */
(function init(){
  setColor(color);
  const c=window.FIREBASE_CONFIG;
  if(!c||!c.apiKey||String(c.apiKey).startsWith('PASTE')||!window.firebase){note('not connected yet','Fill in firebase-config.js with your Firebase values (README step 2).');return}
  try{firebase.initializeApp(c);db=firebase.firestore();listen();show('intro')}
  catch(e){console.error(e);note('something broke','Could not start. Check firebase-config.js.')}
})();
