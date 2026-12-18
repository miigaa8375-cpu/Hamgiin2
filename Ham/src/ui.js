import { CANDIDATES,CATEGORIES,ADMIN_CODE } from './config.js';
import { registerUser,currentUser,matchName,normalizeName,issueStudentCodes } from './auth.js';
import { loadVotes,loadUsers,adminAction,appSettings } from './votes.js';
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let selectedCategory=null,selectedNominee=null,view='register';
let preparedSelfie='';
let lockedScrollY=0;
function lockPage(){if(document.body.classList.contains('modal-open'))return;lockedScrollY=window.scrollY;document.body.classList.add('modal-open');document.body.style.top=`-${lockedScrollY}px`}
function unlockPage(){if(!document.body.classList.contains('modal-open'))return;document.body.classList.remove('modal-open');document.body.style.top='';window.scrollTo(0,lockedScrollY)}
function alertBox(msg,ok=false){const el=$('#message');el.textContent=msg;el.className=`message show ${ok?'success':'error'}`;el.animate([{transform:'translateX(-8px)'},{transform:'translateX(0)'}],{duration:260})}
function suggest(input,list){const value=input.value.trim();list.innerHTML=value?CANDIDATES.filter(n=>n.toLocaleLowerCase('mn').includes(value.toLocaleLowerCase('mn'))).slice(0,6).map(n=>`<button type="button" class="suggestion">${esc(n)}</button>`).join(''):'';list.querySelectorAll('button').forEach(b=>b.onclick=()=>{input.value=b.textContent;list.innerHTML=''})}
function authView(){document.body.classList.add('auth-mode');$('#auth').classList.remove('hidden');$('#app').classList.add('hidden');$('#auth-name').value='';$('#auth-code').value='';$('#auth-fact').value='';$('#fact-count').textContent='0 / 160';$('#selfie-file').value='';preparedSelfie='';$('#selfie-preview').src='';$('#selfie-preview').classList.add('hidden');$('#selfie-placeholder').classList.remove('hidden');$('#message').className='message';switchAuth()}
function switchAuth(){view='register';$('#auth-submit').textContent='Үргэлжлүүлэх'}
function renderApp(){document.body.classList.remove('auth-mode');$('#auth').classList.add('hidden');$('#app').classList.remove('hidden');const user=currentUser();$('#user-chip').innerHTML=`<span class="online-dot"></span>${esc(user.name)}`;drawCategories();drawResults();}
async function updateProgress(){const count=Object.keys(loadAssignments()).length;$('#progress-count').textContent=`${count} / ${CANDIDATES.length}`;$('#progress-fill').style.width=`${count/CANDIDATES.length*100}%`}
function loadAssignments(){try{const saved=JSON.parse(localStorage.getItem('ca-awards-v1')||'{}'),result={},used=new Set();for(const name of CANDIDATES){const id=saved[name];if(CATEGORIES.some(category=>category.id===id)&&!used.has(id)){result[name]=id;used.add(id)}}return result}catch{return {}}}
function saveAssignments(assignments){localStorage.setItem('ca-awards-v1',JSON.stringify(assignments))}
function drawCategories(){
  const assignments=loadAssignments(),count=Object.keys(assignments).length,el=$('#categories'),assignedEl=$('#assigned-people'),assignedSection=$('#assigned-people-section'),actions=$('#roster-actions');
  const personCard=(name,i)=>{const category=CATEGORIES.find(item=>item.id===assignments[name]);return `<button class="category-card person-card${category?' selected':''}" data-person="${esc(name)}" style="--i:${i}"><img class="person-photo" src="/iot-logo.jpg" alt="" aria-hidden="true"><span class="category-num">${String(i+1).padStart(2,'0')}</span><strong>${esc(name)}</strong><span class="category-status">${category?esc(category.name):'Ангилал сонгох ›'}</span></button>`};
  el.innerHTML=CANDIDATES.filter(name=>!assignments[name]).map((name)=>personCard(name,CANDIDATES.indexOf(name))).join('');
  assignedEl.innerHTML=CANDIDATES.filter(name=>assignments[name]).map((name)=>personCard(name,CANDIDATES.indexOf(name))).join('');
  assignedSection.classList.toggle('hidden',count===0);
  document.querySelectorAll('#categories [data-person],#assigned-people [data-person]').forEach(button=>button.onclick=()=>openCategory(button.dataset.person));
  const submitted=localStorage.getItem('ca-awards-submitted')==='true';
  actions.innerHTML=submitted?`<div class="roster-toolbar"><b>Бүх сонголт хадгалагдлаа</b></div>`:`<div class="roster-toolbar"><b>${count} / ${CANDIDATES.length} хүний ангилал сонгосон</b><div>${count<CANDIDATES.length?'<span>Сурагч бүрт ангилал сонгоно уу</span>':''}<button id="submit-awards" class="button primary" type="button" ${count===CANDIDATES.length?'':'disabled'}>Илгээх</button></div></div>`;
  if(!submitted)actions.querySelector('#submit-awards').onclick=()=>{if(Object.keys(loadAssignments()).length!==CANDIDATES.length)return;saveAssignments(assignments);localStorage.setItem('ca-awards-submitted','true');drawCategories();};
  updateProgress();
}
function downloadAwards(){
  const assignments=loadAssignments();
  if(Object.keys(assignments).length!==CANDIDATES.length){alertBox('Эхлээд хүн бүрт ангилал онооно уу.');return}
  const quote=value=>`"${String(value).replaceAll('"','""')}"`;
  const rows=[['Сурагчийн нэр','Ангилал'],...CANDIDATES.map(name=>[name,CATEGORIES.find(category=>category.id===assignments[name]).name])];
  const csv=rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='angiin-angilal.csv';link.click();URL.revokeObjectURL(url);
}
async function openCategory(personName){
  if(localStorage.getItem('ca-awards-submitted')==='true'){alertBox('Бүх сонголтыг илгээж хадгалсан байна.');return}
  const settings=await appSettings();
  if(settings.votesClosed){alertBox('Санал хураалт хаагдсан байна.');return}
  const assignments=loadAssignments(),current=assignments[personName]||null,used=new Set(Object.entries(assignments).filter(([name])=>name!==personName).map(([,id])=>id));
  selectedNominee=personName;selectedCategory=current;
  $('#vote-title').textContent=`${personName} — “Хамгийн …” ангилал сонгоно уу`;
  $('#nominee-search').value='';$('#nominee-search').placeholder='Ангиллаар хайх';
  $('#vote-confirm').disabled=!current;$('#vote-confirm').textContent=current?'Өөрчлөлтийг хадгалах':'Ангиллыг оноох';
  const available=CATEGORIES.filter(category=>!used.has(category.id)),grid=$('#nominee-grid');
  grid.classList.add('category-picker-grid');
  grid.innerHTML=available.map((category,i)=>`<button class="nominee category-choice${category.id===current?' selected':''}" data-category="${category.id}" style="--i:${i}"><span class="category-num">${String(CATEGORIES.indexOf(category)+1).padStart(2,'0')}</span><span class="category-choice-name">${esc(category.name)}</span><small class="category-status">${category.id===current?'Одоогоор оноосон':'Сонгох'}</small></button>`).join('');
  const cards=[...grid.querySelectorAll('[data-category]')];
  cards.forEach(card=>card.onclick=()=>{selectedCategory=card.dataset.category;cards.forEach(item=>item.classList.toggle('selected',item===card));$('#vote-confirm').disabled=false;$('#vote-confirm').textContent='Ангиллыг оноох'});
  $('#nominee-search').oninput=()=>{const query=$('#nominee-search').value.trim().toLocaleLowerCase('mn');cards.forEach(card=>card.hidden=!card.textContent.toLocaleLowerCase('mn').includes(query))};
  $('#vote-modal').classList.remove('hidden');
  lockPage();
}
function closeModal(){$('#vote-modal').classList.add('hidden');unlockPage()}
function confetti(){const box=$('#confetti');box.innerHTML=Array.from({length:46},(_,i)=>`<i style="left:${Math.random()*100}%;--delay:${Math.random()*0.65}s;--h:${35+Math.random()*35}deg">✦</i>`).join('');setTimeout(()=>box.innerHTML='',1800)}
function countsFor(votes,id){const map={};votes.filter(v=>v.categoryId===id).forEach(v=>map[v.nominee]=(map[v.nominee]||0)+1);return Object.entries(map).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'mn'))}
async function drawResults(){
  const settings=await appSettings(),assignments=loadAssignments();
  if(settings.resultsHidden){$('#results').innerHTML='<p class="muted center">Үр дүн түр нуугдсан байна.</p>';$('#winners').innerHTML='';return}
  const byCategory=new Map(Object.entries(assignments).map(([name,id])=>[id,name]));
  $('#results').innerHTML=CATEGORIES.map((category,index)=>{const name=byCategory.get(category.id);return `<article class="result-card" style="--i:${index}"><div class="result-head"><span class="eyebrow">${esc(category.name)}</span><span>${name?'Оноосон':'Оноогоогүй'}</span></div><div class="assignment-result">${name?`<strong>${esc(name)}</strong>`:'<span class="muted">Хүн сонгоогүй</span>'}</div></article>`}).join('');
  const winners=CATEGORIES.map(category=>({category,name:byCategory.get(category.id)})).filter(item=>item.name);
  $('#winners').innerHTML=winners.length?winners.map((item,index)=>`<article class="winner-card" style="--i:${index}"><span>✦ ${esc(item.category.name)}</span><strong>${esc(item.name)}</strong><small>Сонгогдсон</small></article>`).join(''):'<p class="muted">Сонголтууд энд харагдана.</p>';
}

async function adminPanel(){
  const code=prompt('Админы кодоо оруулна уу');
  if(code!==ADMIN_CODE){alertBox('Админы код буруу байна.');return}
  const [users,votes]=await Promise.all([loadUsers(),loadVotes()]);
  const registered=users.map(u=>u.name),voters=new Set(votes.map(v=>v.voterKey));
  const dialog=document.createElement('div');
  dialog.className='admin-panel';
  dialog.innerHTML=`<div class="admin-box"><button class="modal-close">×</button><span class="eyebrow">УДИРДЛАГА</span><h2>Админ самбар</h2><div class="admin-stats"><span>Бүртгэлтэй<strong>${users.length} / 26</strong></span><span>Санал өгсөн<strong>${voters.size}</strong></span><span>Санал өгөөгүй<strong>${Math.max(0,users.length-voters.size)}</strong></span></div><div class="admin-list"><b>Бүртгэлтэй хүмүүс</b><p>${registered.map(esc).join(' · ')||'Одоогоор бүртгэлгүй'}</p><b>Санал өгсөн</b><p>${users.filter(u=>voters.has(u.name.toLocaleLowerCase('mn').replace(/[\s-]/g,''))).map(u=>esc(u.name)).join(' · ')||'Одоогоор санал алга'}</p></div><section class="code-issuer"><b>Нэг удаагийн код үүсгэх</b><p>Сурагч бүрт өөр код бэлдэж, CSV файл болгон татаж авна.</p><label for="teacher-secret">Багшийн серверийн түлхүүр</label><div class="code-issuer-row"><input id="teacher-secret" type="password" autocomplete="new-password" placeholder="TEACHER_SECRET"/><button id="issue-codes" type="button">Код үүсгэх</button></div><div id="issued-codes" aria-live="polite"></div></section><div class="admin-actions"><button data-action="hideResults">Үр дүн нуух</button><button data-action="openResults">Үр дүн нээх</button><button data-action="closeVotes">Санал хаах</button><button data-action="openVotes">Санал нээх</button><button data-action="resetVotes" class="danger">Бүх саналыг reset</button></div></div>`;
  document.body.append(dialog);
  dialog.querySelector('.modal-close').onclick=()=>dialog.remove();
  dialog.querySelector('#issue-codes').onclick=async()=>{
    const button=dialog.querySelector('#issue-codes'),secret=dialog.querySelector('#teacher-secret').value;
    if(!secret){alertBox('Багшийн серверийн түлхүүрээ оруулна уу.');return}
    button.disabled=true;button.textContent='Үүсгэж байна…';
    try{
      const codes=await issueStudentCodes(CANDIDATES,secret);
      dialog.querySelector('#teacher-secret').value='';
      const rows=Object.entries(codes),quote=value=>`"${String(value).replaceAll('"','""')}"`;
      const csv=['Сурагчийн нэр,Нэг удаагийн код',...rows.map(([name,value])=>`${quote(name)},${value}`)].join('\r\n')+'\r\n';
      const content=dialog.querySelector('#issued-codes');
      content.innerHTML=`<div class="code-result-head"><b>${rows.length} код бэлэн</b><div><button id="download-codes" type="button">CSV татах</button><button id="copy-codes" type="button">Хуулах</button></div></div><p class="code-private-note">Цонхыг хаавал код дахин харагдахгүй. Сурагч бүрд зөвхөн өөрийн кодыг өгнө үү.</p><div class="code-table-wrap"><table class="code-table"><thead><tr><th>Сурагч</th><th>Нэг удаагийн код</th></tr></thead><tbody>${rows.map(([name,value])=>`<tr><td>${esc(name)}</td><td><code>${esc(value)}</code></td></tr>`).join('')}</tbody></table></div>`;
      const blob=new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
      content.querySelector('#download-codes').onclick=()=>{const a=document.createElement('a');a.href=url;a.download='student-codes.csv';a.click()};
      content.querySelector('#copy-codes').onclick=async()=>{await navigator.clipboard.writeText(csv);content.querySelector('#copy-codes').textContent='Хууллаа'};
    }catch(e){alertBox(e.message)}finally{button.disabled=false;button.textContent='Шинэ кодын багц үүсгэх'}
  };
  dialog.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{const act=b.dataset.action;if(act==='resetVotes'&&!confirm('Бүх санал устгах уу?'))return;await adminAction(act);dialog.remove();await drawResults();alertBox('Тохиргоо хадгалагдлаа.',true)});
}

export function initUI(){
  const name=$('#auth-name');
  name.oninput=()=>$('#auth-suggestions').replaceChildren();
  $('#selfie-file').onchange=async()=>{const file=$('#selfie-file').files?.[0];if(!file){preparedSelfie='';return}if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>8*1024*1024){$('#selfie-file').value='';alertBox('JPG, PNG эсвэл WebP зураг сонгоно уу (8 МБ хүртэл).');return}try{preparedSelfie=await compressSelfie(file);$('#selfie-preview').src=preparedSelfie;$('#selfie-preview').classList.remove('hidden');$('#selfie-placeholder').classList.add('hidden')}catch{preparedSelfie='';alertBox('Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.')}};
  $('#auth-fact').oninput=()=>$('#fact-count').textContent=`${$('#auth-fact').value.length} / 160`;
  $('#auth-submit').onclick=async()=>{try{if(!preparedSelfie)throw Error('Зургаа сонгоно уу.');const user=await registerUser(name.value,{code:$('#auth-code').value,selfie:preparedSelfie,fact:$('#auth-fact').value});renderApp();$('#welcome').textContent=`Тавтай морил, ${user}!`;$('#welcome').classList.remove('hidden');setTimeout(()=>$('#welcome').classList.add('hidden'),2600)}catch(e){alertBox(e.message)}};
  $('#vote-confirm').onclick=async()=>{if(!selectedNominee||!selectedCategory)return;$('#vote-modal').classList.add('hidden');const category=CATEGORIES.find(c=>c.id===selectedCategory);$('#confirm-title').textContent=`“${category.name}” ангиллыг ${selectedNominee}-д оноох уу?`;$('#confirm-modal').classList.remove('hidden')};
  $('#confirm-cancel').onclick=()=>{$('#confirm-modal').classList.add('hidden');unlockPage()};
  $('#confirm-yes').onclick=async()=>{try{const assignments=loadAssignments(),duplicate=Object.entries(assignments).find(([name,id])=>name!==selectedNominee&&id===selectedCategory);if(duplicate)throw Error('Энэ ангиллыг өөр хүнд аль хэдийн оноосон байна.');assignments[selectedNominee]=selectedCategory;saveAssignments(assignments);$('#confirm-modal').classList.add('hidden');unlockPage();confetti();alertBox('Ангилал хадгалагдлаа.',true);drawCategories();await drawResults()}catch(e){alertBox(e.message)}};
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal);const adminButton=$('#admin-open');if(adminButton)adminButton.onclick=adminPanel;document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>document.querySelector(b.dataset.scroll).scrollIntoView({behavior:'smooth'}));if(currentUser())renderApp();else authView();
}

async function compressSelfie(file){const bitmap=await createImageBitmap(file),scale=Math.min(1,512/bitmap.width,512/bitmap.height);let width=Math.round(bitmap.width*scale),height=Math.round(bitmap.height*scale),quality=.78,result='';const canvas=document.createElement('canvas'),context=canvas.getContext('2d');for(let attempt=0;attempt<6;attempt++){canvas.width=width;canvas.height=height;context.drawImage(bitmap,0,0,width,height);result=canvas.toDataURL('image/jpeg',quality);if(result.length<=280000)break;width=Math.max(1,Math.round(width*.82));height=Math.max(1,Math.round(height*.82));quality=Math.max(.48,quality-.06)}bitmap.close();if(result.length>290000)throw Error('Зургийн хэмжээ хэтэрхий том байна.');return result}

