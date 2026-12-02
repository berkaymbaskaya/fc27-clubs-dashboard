const AI='AI / BOT';
export const BOARD_POSITIONS=['KL','SLB','STP','SĞB','MDO','MO','MOO','SOL','SAĞ','SLK','SĞK','SNT'];
const canonicalName=name=>name==='huscance'?'ElectKnightFghtr':name;
export const BOARD_PRESETS={
 '4-2-3-1':[['KL',50,91],['SLB',13,73],['STP',38,78],['STP',62,78],['SĞB',87,73],['MDO',34,56],['MDO',66,56],['SOL',16,31],['MOO',50,31],['SAĞ',84,31],['SNT',50,12]],
 '4-3-3':[['KL',50,91],['SLB',13,73],['STP',38,78],['STP',62,78],['SĞB',87,73],['MDO',50,59],['MO',29,43],['MO',71,43],['SLK',16,22],['SĞK',84,22],['SNT',50,12]],
 '4-4-2':[['KL',50,91],['SLB',13,73],['STP',38,78],['STP',62,78],['SĞB',87,73],['MO',35,49],['MO',65,49],['SOL',15,44],['SAĞ',85,44],['SNT',34,17],['SNT',66,17]],
 '4-3-1-2':[['KL',50,91],['SLB',13,73],['STP',38,78],['STP',62,78],['SĞB',87,73],['MDO',50,60],['MO',25,45],['MO',75,45],['MOO',50,30],['SNT',31,13],['SNT',69,13]],
 '3-5-2':[['KL',50,91],['STP',24,76],['STP',50,79],['STP',76,76],['MDO',50,58],['MO',32,43],['MO',68,43],['SOL',11,49],['SAĞ',89,49],['SNT',32,16],['SNT',68,16]],
};
export function newBoard(formation='4-2-3-1',names=[]){return {formation,slots:BOARD_PRESETS[formation].map(([pos,x,y],i)=>({pos,x,y,name:names[i]||AI}))};}
export function moveBoardPlayer(board,from,to,benchName=AI){
 const next=structuredClone(board);
 if(to===null){if(from!==null)next.slots[from].name=AI;return next;}
 if(!next.slots[to])return next;
 if(from!==null){if(!next.slots[from])return next;[next.slots[from].name,next.slots[to].name]=[next.slots[to].name,next.slots[from].name];return next;}
 const prior=benchName===AI?-1:next.slots.findIndex(s=>s.name===benchName);
 if(prior>=0)return moveBoardPlayer(next,prior,to);
 next.slots[to].name=benchName;return next;
}
export function sanitizeBoard(value,allowed){
 if(!value||!BOARD_PRESETS[value.formation]||!Array.isArray(value.slots)||value.slots.length!==11)return null;
 const seen=new Set(),board=newBoard(value.formation);
 board.slots=board.slots.map((s,i)=>{const raw=value.slots[i]||{};const candidate=canonicalName(raw.name);const name=allowed.has(candidate)&&!seen.has(candidate)?candidate:AI;if(name!==AI)seen.add(name);return {...s,name,pos:BOARD_POSITIONS.includes(raw.pos)?raw.pos:s.pos,x:Number.isFinite(raw.x)?Math.max(8,Math.min(92,raw.x)):s.x,y:Number.isFinite(raw.y)?Math.max(8,Math.min(93,raw.y)):s.y};});return board;
}
// Draw the current board independently of screen size and without external assets.
export function drawBoardPNG(ctx,board,title='Maç planım'){
 const width=1200,height=1580,p={x:55,y:220,w:1090,h:1220};
 ctx.canvas.width=width;ctx.canvas.height=height;
 ctx.fillStyle='#0c1728';ctx.fillRect(0,0,width,height);
 const label=(value,x,y,size,color='#edf5fb',align='left',maxWidth=1090)=>{ctx.font=`600 ${size}px system-ui, sans-serif`;while(ctx.measureText(value).width>maxWidth&&size>12){size--;ctx.font=`600 ${size}px system-ui, sans-serif`;}ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);};
 label('LAVUKS FK  /  TAKTİK TAHTASI',55,65,24,'#78d9f5');
 label(title,55,125,42);label(board.formation,55,180,27,'#ff9b88');
 ctx.fillStyle='#184e52';ctx.fillRect(p.x,p.y,p.w,p.h);
 for(let i=0;i<10;i++){if(i%2===0){ctx.fillStyle='#ffffff06';ctx.fillRect(p.x,p.y+i*p.h/10,p.w,p.h/10);}}
 ctx.strokeStyle='#ffffff66';ctx.lineWidth=3;ctx.strokeRect(p.x+24,p.y+24,p.w-48,p.h-48);
 ctx.beginPath();ctx.moveTo(p.x+24,p.y+p.h/2);ctx.lineTo(p.x+p.w-24,p.y+p.h/2);ctx.stroke();
 ctx.beginPath();ctx.arc(p.x+p.w/2,p.y+p.h/2,108,0,Math.PI*2);ctx.stroke();
 ctx.strokeRect(p.x+p.w*.23,p.y+24,p.w*.54,p.h*.16);ctx.strokeRect(p.x+p.w*.23,p.y+p.h-24-p.h*.16,p.w*.54,p.h*.16);
 for(const s of board.slots){const x=p.x+p.w*s.x/100,y=p.y+p.h*s.y/100;ctx.beginPath();ctx.arc(x,y,29,0,Math.PI*2);ctx.fillStyle=s.name===AI?'#58777e':'#78d9f5';ctx.fill();label(s.pos,x,y+7,20,s.name===AI?'#ffffff':'#0c1728','center',51);
 ctx.font='600 22px system-ui, sans-serif';const box=Math.min(236,ctx.measureText(s.name).width+24);ctx.fillStyle='#0c1728ee';ctx.fillRect(x-box/2,y+39,box,35);label(s.name,x,y+64,22,'#edf5fb','center',box-16);}
 const humans=board.slots.filter(s=>s.name!==AI).length;label(`${humans} insan · ${11-humans} AI`,55,1500,23,'#a9bfd2');label('lavuks.club',1145,1500,23,'#a9bfd2','right');
}

if(typeof document!=='undefined')initBoard();
function initBoard(){
 const root=document.querySelector('#tacticsBoard');if(!root)return;
 const $=s=>root.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const storageKey='lavuks-tactics-1546086-v1';let roster=[],board,selected=5,currentId=null,plans=[],lastId=null,drag=null,suppressClickUntil=0;
 function status(text){$('#boardStatus').textContent=text;}
 try{const raw=JSON.parse(localStorage.getItem(storageKey)||'null');if(raw?.version===1&&Array.isArray(raw.plans)){plans=raw.plans.slice(0,20);lastId=raw.lastId;}}catch{status('Kayıtlar okunamadı. Tahtayı kullanabilirsiniz; kaydetme için tarayıcı depolaması gerekli.');}
 function persist(){try{localStorage.setItem(storageKey,JSON.stringify({version:1,plans,lastId:currentId}));return true;}catch{status('Kaydedilemedi: bu tarayıcıda depolama kapalı veya dolu.');return false;}}
 function defaultBoard(){return newBoard('4-2-3-1',[AI,AI,AI,AI,AI,AI,'berkaymbaskaya','ugurcangul','ElectKnightFghtr','CHDYLMZR','efeebaskaya']);}
 function savedOptions(){const pick=$('#boardSaved');pick.innerHTML='<option value="">Kayıt seçin</option>'+plans.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');pick.value=currentId||'';}
 function render(){if(!board)return;const assigned=new Set(board.slots.map(s=>s.name));$('#boardFormation').value=board.formation;$('#boardPitch').innerHTML='<div class="circle"></div><div class="box top"></div><div class="box bottom"></div>'+board.slots.map((s,i)=>`<div data-board-token data-board-slot="${i}" class="slot ${s.name===AI?'bot':''} ${i===selected?'boardselected':''}" style="left:${s.x}%;top:${s.y}%"><button type="button" data-board-token data-board-slot="${i}" aria-label="${esc(s.pos+' · '+s.name)}" aria-pressed="${i===selected}"><b>${esc(s.pos)}</b><small>${esc(s.name)}</small></button></div>`).join('');$('#boardBench').innerHTML=roster.filter(n=>!assigned.has(n)).map(n=>`<button type="button" class="boardtoken" data-board-token data-board-player="${esc(n)}">${esc(n)}</button>`).join('')+`<button type="button" class="boardtoken bot" data-board-token data-board-player="${AI}">AI / BOT</button>`;$('#boardSlot').innerHTML=board.slots.map((s,i)=>`<option value="${i}">${i+1}. ${esc(s.pos)} · ${esc(s.name)}</option>`).join('');$('#boardSlot').value=String(selected);$('#boardPlayer').innerHTML=`<option value="${AI}">AI / BOT</option>`+roster.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');$('#boardPlayer').value=board.slots[selected].name;$('#boardPosition').innerHTML=BOARD_POSITIONS.map(pos=>`<option value="${pos}">${pos}</option>`).join('');$('#boardPosition').value=board.slots[selected].pos;$('#boardHumanCount').textContent=board.slots.filter(s=>s.name!==AI).length+' insan · '+board.slots.filter(s=>s.name===AI).length+' AI';savedOptions();}
 function updateRoster(names){names=[...new Set(names.map(canonicalName))];if(!names.length)return;const changed=JSON.stringify(names)!==JSON.stringify(roster);if(!changed)return;roster=names;const allowed=new Set(roster);plans=plans.filter(p=>typeof p.id==='string'&&typeof p.title==='string').map(p=>({...p,title:p.title.slice(0,60),board:sanitizeBoard(p.board,allowed)})).filter(p=>p.board);if(!board){const saved=plans.find(p=>p.id===lastId);board=saved?structuredClone(saved.board):sanitizeBoard(defaultBoard(),allowed);currentId=saved?.id||null;$('#boardName').value=saved?.title||'Maç planım';}else board=sanitizeBoard(board,allowed)||sanitizeBoard(defaultBoard(),allowed);render();}
 document.addEventListener('lavuks-roster',e=>updateRoster(e.detail));
 fetch('/data.json',{cache:'no-store'}).then(r=>r.json()).then(d=>updateRoster(d.members.members.filter(p=>!(d.inactivePlayers||[]).includes(p.name)).map(p=>p.name))).catch(()=>status('Kadro yüklenemedi. Sayfayı yeniden açmayı deneyin.'));
 $('#boardFormation').onchange=e=>{if(!board)return;board=newBoard(e.target.value,board.slots.map(s=>s.name));render();status('Formasyon değişti. Oyuncuları mevkiler arasında taşıyabilirsiniz.');};
 $('#boardSlot').onchange=e=>{selected=Number(e.target.value);render();};
 $('#boardPosition').onchange=e=>{if(!board)return;board.slots[selected].pos=e.target.value;render();status('Mevki etiketi değişti. Kaydet ile konumla birlikte saklayabilirsin.');};
 $('#boardPlayer').onchange=e=>{if(!board)return;board=moveBoardPlayer(board,null,selected,e.target.value);render();status('Oyuncu yerleşimi değişti. Kalıcı olması için kaydedin.');};
 $('#boardSave').onclick=()=>{if(!board)return;const title=$('#boardName').value.trim().slice(0,60);if(!title){status('Tahtaya bir isim verin.');$('#boardName').focus();return;}const existing=currentId&&plans.findIndex(p=>p.id===currentId);if(!currentId&&plans.length>=20){status('En fazla 20 tahta saklanabilir. Kayıtlı bir tahtayı açıp güncelleyebilirsiniz.');return;}const previous=structuredClone(plans),previousId=currentId;currentId=currentId||crypto.randomUUID();const item={id:currentId,title,board:structuredClone(board),savedAt:new Date().toISOString()};if(typeof existing==='number'&&existing>=0)plans[existing]=item;else plans.push(item);if(persist()){savedOptions();status('“'+title+'” bu tarayıcıya kaydedildi.');}else{plans=previous;currentId=previousId;}};
 $('#boardExport').onclick=async()=>{if(!board)return;const button=$('#boardExport'),snapshot=structuredClone(board),title=$('#boardName').value.trim()||'Maç planım';button.disabled=true;try{await document.fonts.ready;const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');drawBoardPNG(ctx,snapshot,title);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG unavailable');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='lavuks-fk-'+title.toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)+'.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status('PNG hazır. Mevcut yerleşim görsele aktarıldı.');}catch{status('PNG oluşturulamadı. Yeniden deneyin.');}finally{button.disabled=false;}};
 $('#boardSaved').onchange=e=>{const saved=plans.find(p=>p.id===e.target.value);if(!saved)return;board=structuredClone(saved.board);currentId=saved.id;$('#boardName').value=saved.title;selected=5;render();status('“'+saved.title+'” yüklendi.');};
 $('#boardNew').onclick=()=>{if(!roster.length)return;board=sanitizeBoard(defaultBoard(),new Set(roster));currentId=null;selected=5;$('#boardName').value='Yeni maç planı';render();status('Yeni tahta açıldı. Önceki kayıtlarınız duruyor.');};
 root.addEventListener('click',e=>{const slot=e.target.closest('[data-board-slot]');if(slot&&!drag&&Date.now()>suppressClickUntil){selected=Number(slot.dataset.boardSlot);render();}});
 // Preview only the dragged token per animation frame; commit the board once on drop.
 const pitch=$('#boardPitch');
 function dragPoint(gesture){const rect=pitch.getBoundingClientRect();return {x:Math.max(8,Math.min(92,(gesture.clientX-gesture.offsetX-rect.left)/rect.width*100)),y:Math.max(8,Math.min(93,(gesture.clientY-gesture.offsetY-rect.top)/rect.height*100))};}
 function paintDrag(){if(!drag?.moved)return;drag.frame=null;const g=drag,target=document.elementFromPoint(g.clientX,g.clientY),cell=target?.closest('[data-board-slot]'),over=cell||target?.closest('#boardBench');if(g.over!==over){g.over?.classList.remove('boarddrop');over?.classList.add('boarddrop');g.over=over;}if(g.from!==null&&$('#boardFree').checked){const point=dragPoint(g);g.source.style.left=point.x+'%';g.source.style.top=point.y+'%';}else if(g.ghost){g.ghost.style.transform=`translate3d(${g.clientX+12}px,${g.clientY+12}px,0)`;}}
 root.addEventListener('pointerdown',e=>{const token=e.target.closest('[data-board-token]');if(!token||!board||e.button>0||drag)return;e.preventDefault();const from=token.hasAttribute('data-board-slot')?Number(token.dataset.boardSlot):null,source=from===null?token:pitch.querySelector(`.slot[data-board-slot="${from}"]`),rect=pitch.getBoundingClientRect();drag={pointerId:e.pointerId,from,name:token.dataset.boardPlayer||board.slots[from].name,source,x:e.clientX,y:e.clientY,clientX:e.clientX,clientY:e.clientY,offsetX:from===null?0:e.clientX-(rect.left+rect.width*board.slots[from].x/100),offsetY:from===null?0:e.clientY-(rect.top+rect.height*board.slots[from].y/100),moved:false,ghost:null,frame:null,over:null};root.setPointerCapture?.(e.pointerId);});
 document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointerId)return;drag.clientX=e.clientX;drag.clientY=e.clientY;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3){drag.moved=true;drag.source.classList.add('boarddragging');root.classList.add('boardisdragging');if(drag.from===null||!$('#boardFree').checked){const ghost=document.createElement('div');ghost.className='boardghost';ghost.textContent=drag.name;document.body.append(ghost);drag.ghost=ghost;}}if(drag.moved){e.preventDefault();if(drag.frame===null)drag.frame=requestAnimationFrame(paintDrag);}},{passive:false});
 function clearDrag(){const gesture=drag;if(!gesture)return null;drag=null;if(gesture.frame!==null)cancelAnimationFrame(gesture.frame);gesture.ghost?.remove();gesture.source.classList.remove('boarddragging');gesture.over?.classList.remove('boarddrop');root.classList.remove('boardisdragging');if(root.hasPointerCapture?.(gesture.pointerId))root.releasePointerCapture(gesture.pointerId);return gesture;}
 function cancelDrag(){const gesture=clearDrag();if(gesture?.moved){suppressClickUntil=Date.now()+300;render();status('Sürükleme iptal edildi; önceki yerleşim korundu.');}}
 document.addEventListener('pointercancel',e=>{if(drag?.pointerId===e.pointerId)cancelDrag();});root.addEventListener('lostpointercapture',cancelDrag);window.addEventListener('blur',cancelDrag);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag();});document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelDrag();});
 document.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.pointerId)return;drag.clientX=e.clientX;drag.clientY=e.clientY;const target=document.elementFromPoint(e.clientX,e.clientY),cell=target?.closest('[data-board-slot]'),gesture=clearDrag();if(!gesture.moved){if(gesture.from!==null){selected=gesture.from;render();}return;}suppressClickUntil=Date.now()+300;if(cell){selected=Number(cell.dataset.boardSlot);board=moveBoardPlayer(board,gesture.from,selected,gesture.name);}else if(target?.closest('#boardBench')){board=moveBoardPlayer(board,gesture.from,null);}else if(target?.closest('#boardPitch')&&$('#boardFree').checked){let index=gesture.from;if(index===null){index=board.slots.findIndex((s,i)=>i>0&&s.name===AI);if(index<0){render();status('Sahada boş AI mevki yok. Bir oyuncunun üzerine bırakarak değiştirin.');return;}board=moveBoardPlayer(board,null,index,gesture.name);}Object.assign(board.slots[index],dragPoint(gesture));selected=index;}else{render();status('Saha dışına bırakıldı; önceki yerleşim korundu.');return;}render();status('Yerleşim değişti. Kalıcı olması için kaydedin.');});
}
