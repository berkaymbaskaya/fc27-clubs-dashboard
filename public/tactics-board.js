const AI='AI / BOT';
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
 board.slots=board.slots.map((s,i)=>{const raw=value.slots[i]||{};const name=allowed.has(raw.name)&&!seen.has(raw.name)?raw.name:AI;if(name!==AI)seen.add(name);return {...s,name,x:Number.isFinite(raw.x)?Math.max(8,Math.min(92,raw.x)):s.x,y:Number.isFinite(raw.y)?Math.max(8,Math.min(93,raw.y)):s.y};});return board;
}
if(typeof document!=='undefined')initBoard();
function initBoard(){
 const root=document.querySelector('#tacticsBoard');if(!root)return;
 const $=s=>root.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const storageKey='lavuks-tactics-1546086-v1';let roster=[],board,selected=5,currentId=null,plans=[],lastId=null,drag=null;
 function status(text){$('#boardStatus').textContent=text;}
 try{const raw=JSON.parse(localStorage.getItem(storageKey)||'null');if(raw?.version===1&&Array.isArray(raw.plans)){plans=raw.plans.slice(0,20);lastId=raw.lastId;}}catch{status('Kayıtlar okunamadı. Tahtayı kullanabilirsiniz; kaydetme için tarayıcı depolaması gerekli.');}
 function persist(){try{localStorage.setItem(storageKey,JSON.stringify({version:1,plans,lastId:currentId}));return true;}catch{status('Kaydedilemedi: bu tarayıcıda depolama kapalı veya dolu.');return false;}}
 function defaultBoard(){return newBoard('4-2-3-1',[AI,AI,AI,AI,AI,'huscance','berkaymbaskaya','ugurcangul','ElectKnightFghtr','CHDYLMZR','efeebaskaya']);}
 function savedOptions(){const pick=$('#boardSaved');pick.innerHTML='<option value="">Kayıt seçin</option>'+plans.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');pick.value=currentId||'';}
 function render(){if(!board)return;const assigned=new Set(board.slots.map(s=>s.name));$('#boardFormation').value=board.formation;$('#boardPitch').innerHTML='<div class="circle"></div><div class="box top"></div><div class="box bottom"></div>'+board.slots.map((s,i)=>`<div class="slot ${s.name===AI?'bot':''} ${i===selected?'boardselected':''}" style="left:${s.x}%;top:${s.y}%"><button type="button" data-board-token data-board-slot="${i}" aria-label="${esc(s.pos+' · '+s.name)}" aria-pressed="${i===selected}"><b>${esc(s.pos)}</b><small>${esc(s.name)}</small></button></div>`).join('');$('#boardBench').innerHTML=roster.filter(n=>!assigned.has(n)).map(n=>`<button type="button" class="boardtoken" data-board-token data-board-player="${esc(n)}">${esc(n)}</button>`).join('')+`<button type="button" class="boardtoken bot" data-board-token data-board-player="${AI}">AI / BOT</button>`;$('#boardSlot').innerHTML=board.slots.map((s,i)=>`<option value="${i}">${i+1}. ${esc(s.pos)} · ${esc(s.name)}</option>`).join('');$('#boardSlot').value=String(selected);$('#boardPlayer').innerHTML=`<option value="${AI}">AI / BOT</option>`+roster.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');$('#boardPlayer').value=board.slots[selected].name;$('#boardHumanCount').textContent=board.slots.filter(s=>s.name!==AI).length+' insan · '+board.slots.filter(s=>s.name===AI).length+' AI';savedOptions();}
 function updateRoster(names){if(!names.length)return;const changed=JSON.stringify(names)!==JSON.stringify(roster);if(!changed)return;roster=names;const allowed=new Set(roster);plans=plans.filter(p=>typeof p.id==='string'&&typeof p.title==='string').map(p=>({...p,title:p.title.slice(0,60),board:sanitizeBoard(p.board,allowed)})).filter(p=>p.board);if(!board){const saved=plans.find(p=>p.id===lastId);board=saved?structuredClone(saved.board):sanitizeBoard(defaultBoard(),allowed);currentId=saved?.id||null;$('#boardName').value=saved?.title||'Maç planım';}else board=sanitizeBoard(board,allowed)||sanitizeBoard(defaultBoard(),allowed);render();}
 document.addEventListener('lavuks-roster',e=>updateRoster(e.detail));
 fetch('/data.json',{cache:'no-store'}).then(r=>r.json()).then(d=>updateRoster(d.members.members.filter(p=>!(d.inactivePlayers||[]).includes(p.name)).map(p=>p.name))).catch(()=>status('Kadro yüklenemedi. Sayfayı yeniden açmayı deneyin.'));
 $('#boardFormation').onchange=e=>{if(!board)return;board=newBoard(e.target.value,board.slots.map(s=>s.name));render();status('Formasyon değişti. Oyuncuları mevkiler arasında taşıyabilirsiniz.');};
 $('#boardSlot').onchange=e=>{selected=Number(e.target.value);render();};
 $('#boardPlayer').onchange=e=>{if(!board)return;board=moveBoardPlayer(board,null,selected,e.target.value);render();status('Oyuncu yerleşimi değişti. Kalıcı olması için kaydedin.');};
 $('#boardSave').onclick=()=>{if(!board)return;const title=$('#boardName').value.trim().slice(0,60);if(!title){status('Tahtaya bir isim verin.');$('#boardName').focus();return;}const existing=currentId&&plans.findIndex(p=>p.id===currentId);if(!currentId&&plans.length>=20){status('En fazla 20 tahta saklanabilir. Kayıtlı bir tahtayı açıp güncelleyebilirsiniz.');return;}const previous=structuredClone(plans),previousId=currentId;currentId=currentId||crypto.randomUUID();const item={id:currentId,title,board:structuredClone(board),savedAt:new Date().toISOString()};if(typeof existing==='number'&&existing>=0)plans[existing]=item;else plans.push(item);if(persist()){savedOptions();status('“'+title+'” bu tarayıcıya kaydedildi.');}else{plans=previous;currentId=previousId;}};
 $('#boardSaved').onchange=e=>{const saved=plans.find(p=>p.id===e.target.value);if(!saved)return;board=structuredClone(saved.board);currentId=saved.id;$('#boardName').value=saved.title;selected=5;render();status('“'+saved.title+'” yüklendi.');};
 $('#boardNew').onclick=()=>{if(!roster.length)return;board=sanitizeBoard(defaultBoard(),new Set(roster));currentId=null;selected=5;$('#boardName').value='Yeni maç planı';render();status('Yeni tahta açıldı. Önceki kayıtlarınız duruyor.');};
 root.addEventListener('click',e=>{const slot=e.target.closest('[data-board-slot]');if(slot&&!drag){selected=Number(slot.dataset.boardSlot);render();}});
 root.addEventListener('pointerdown',e=>{const token=e.target.closest('[data-board-token]');if(!token||!board||e.button>0)return;drag={from:token.hasAttribute('data-board-slot')?Number(token.dataset.boardSlot):null,name:token.dataset.boardPlayer||board.slots[Number(token.dataset.boardSlot)].name,x:e.clientX,y:e.clientY,moved:false,ghost:null};});
 document.addEventListener('pointermove',e=>{if(!drag)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){drag.moved=true;const ghost=document.createElement('div');ghost.className='boardghost';ghost.textContent=drag.name;document.body.append(ghost);drag.ghost=ghost;}if(drag.moved){e.preventDefault();drag.ghost.style.left=e.clientX+12+'px';drag.ghost.style.top=e.clientY+12+'px';}},{passive:false});
 function cancelDrag(){drag?.ghost?.remove();drag=null;}
 document.addEventListener('pointercancel',cancelDrag);
 document.addEventListener('pointerup',e=>{if(!drag)return;const gesture=drag;cancelDrag();if(!gesture.moved)return;const target=document.elementFromPoint(e.clientX,e.clientY),cell=target?.closest('[data-board-slot]');if(cell){selected=Number(cell.dataset.boardSlot);board=moveBoardPlayer(board,gesture.from,selected,gesture.name);}else if(target?.closest('#boardBench')){board=moveBoardPlayer(board,gesture.from,null);}else if(target?.closest('#boardPitch')&&$('#boardFree').checked){let index=gesture.from;if(index===null){index=board.slots.findIndex((s,i)=>i>0&&s.name===AI);if(index<0)return;board=moveBoardPlayer(board,null,index,gesture.name);}const rect=$('#boardPitch').getBoundingClientRect();board.slots[index].x=Math.max(8,Math.min(92,(e.clientX-rect.left)/rect.width*100));board.slots[index].y=Math.max(8,Math.min(93,(e.clientY-rect.top)/rect.height*100));selected=index;}else return;render();status('Yerleşim değişti. Kalıcı olması için kaydedin.');});
}
