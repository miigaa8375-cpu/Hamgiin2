import { CANDIDATES,CATEGORIES,ADMIN_CODE } from './config.js';
import { registerUser,currentUser,matchName,normalizeName,logout } from './auth.js';
import { loadVotes,loadUsers,loadSubmissions,saveSubmission,getSubmission,adminAction,appSettings } from './votes.js';
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let selectedCategory=null,selectedNominee=null,view='register';
let lockedScrollY=0;
function lockPage(){if(document.body.classList.contains('modal-open'))return;lockedScrollY=window.scrollY;document.body.classList.add('modal-open');document.body.style.top=`-${lockedScrollY}px`}
function unlockPage(){if(!document.body.classList.contains('modal-open'))return;document.body.classList.remove('modal-open');document.body.style.top='';window.scrollTo(0,lockedScrollY)}
function alertBox(msg,ok=false){const el=$('#message');el.textContent=msg;el.className=`message show ${ok?'success':'error'}`;el.animate([{transform:'translateX(-8px)'},{transform:'translateX(0)'}],{duration:260})}
function suggest(input,list){const value=input.value.trim();list.innerHTML=value?CANDIDATES.filter(n=>n.toLocaleLowerCase('mn').includes(value.toLocaleLowerCase('mn'))).slice(0,6).map(n=>`<button type="button" class="suggestion">${esc(n)}</button>`).join(''):'';list.querySelectorAll('button').forEach(b=>b.onclick=()=>{input.value=b.textContent;list.innerHTML=''})}
function authView(){document.body.classList.add('auth-mode');$('#auth').classList.remove('hidden');$('#app').classList.add('hidden');$('#auth-code').value='';$('#message').className='message';switchAuth()}
function switchAuth(){view='register';$('#auth-submit').textContent='Үргэлжлүүлэх'}
function assignmentStorageKey(){const user=currentUser();return `ca-awards-v1:${user?normalizeName(user.name):'guest'}`}
function submittedStorageKey(){const user=currentUser();return `ca-awards-submitted:${user?normalizeName(user.name):'guest'}`}
async function syncSubmission(){const user=currentUser();if(!user)return;const key=assignmentStorageKey(),submittedKey=submittedStorageKey();
  const submission=await getSubmission(user.name);if(submission){localStorage.setItem(key,JSON.stringify(submission.assignments||{}));localStorage.setItem(submittedKey,'true');return}
  const wasSubmitted=localStorage.getItem(submittedKey)==='true'||localStorage.getItem('ca-awards-submitted')==='true';
  if(wasSubmitted){localStorage.removeItem(key);localStorage.removeItem(submittedKey);localStorage.removeItem('ca-awards-v1');localStorage.removeItem('ca-awards-submitted');return}
  if(!localStorage.getItem(key)&&localStorage.getItem('ca-awards-v1')){localStorage.setItem(key,localStorage.getItem('ca-awards-v1'));localStorage.removeItem('ca-awards-v1')}
}
async function renderApp(){document.body.classList.remove('auth-mode');$('#auth').classList.add('hidden');$('#app').classList.remove('hidden');const user=currentUser();$('#user-chip').innerHTML=`<span class="online-dot"></span>${esc(user.name)}`;const logoutButton=document.createElement('button');logoutButton.className='logout-btn';logoutButton.type='button';logoutButton.textContent='\u0413\u0430\u0440\u0430\u0445';logoutButton.onclick=()=>{logout();authView()};$('#user-chip').append(logoutButton);try{await syncSubmission()}catch(error){console.error('Submission sync failed',error);alertBox('Өмнөх сонголтыг серверээс уншиж чадсангүй. Интернэтээ шалгаад дахин ачаална уу.')}drawCategories();await drawResults();}
async function updateProgress(){const count=Object.keys(loadAssignments()).length;$('#progress-count').textContent=`${count} / ${CANDIDATES.length}`;$('#progress-fill').style.width=`${count/CANDIDATES.length*100}%`}
function loadAssignments(){try{const saved=JSON.parse(localStorage.getItem(assignmentStorageKey())||localStorage.getItem('ca-awards-v1')||'{}'),result={},used=new Set();for(const name of CANDIDATES){const id=saved[name];if(CATEGORIES.some(category=>category.id===id)&&!used.has(id)){result[name]=id;used.add(id)}}return result}catch{return {}}}
function saveAssignments(assignments){localStorage.setItem(assignmentStorageKey(),JSON.stringify(assignments))}
function drawCategories(){
  const assignments=loadAssignments(),count=Object.keys(assignments).length,el=$('#categories'),assignedEl=$('#assigned-people'),assignedSection=$('#assigned-people-section'),actions=$('#roster-actions');
  const personCard=(name,i)=>{const category=CATEGORIES.find(item=>item.id===assignments[name]);return `<button class="category-card person-card${category?' selected':''}" data-person="${esc(name)}" style="--i:${i}"><img class="person-photo" src="/iot-logo.jpg" alt="" aria-hidden="true"><span class="category-num">${String(i+1).padStart(2,'0')}</span><strong>${esc(name)}</strong><span class="category-status">${category?esc(category.name):'Ангилал сонгох ›'}</span></button>`};
  el.innerHTML=CANDIDATES.filter(name=>!assignments[name]).map((name)=>personCard(name,CANDIDATES.indexOf(name))).join('');
  assignedEl.innerHTML=CANDIDATES.filter(name=>assignments[name]).map((name)=>personCard(name,CANDIDATES.indexOf(name))).join('');
  assignedSection.classList.toggle('hidden',count===0);
  document.querySelectorAll('#categories [data-person],#assigned-people [data-person]').forEach(button=>button.onclick=()=>openCategory(button.dataset.person));
  const submitted=localStorage.getItem(submittedStorageKey())==='true';
  actions.innerHTML=submitted?`<div class="roster-toolbar"><b>Бүх сонголт хадгалагдлаа</b></div>`:`<div class="roster-toolbar"><b>${count} / ${CANDIDATES.length} хүний ангилал сонгосон</b><div>${count<CANDIDATES.length?'<span>Сурагч бүрт ангилал сонгоно уу</span>':''}<button id="submit-awards" class="button primary" type="button" ${count===CANDIDATES.length?'':'disabled'}>Илгээх</button></div></div>`;
  if(!submitted)actions.querySelector('#submit-awards').onclick=async event=>{if(Object.keys(loadAssignments()).length!==CANDIDATES.length)return;const button=event.currentTarget;button.disabled=true;button.textContent='Хадгалж байна…';try{await saveSubmission(currentUser().name,assignments);localStorage.setItem(submittedStorageKey(),'true');drawCategories();alertBox('Сонголтууд серверт хадгалагдлаа.',true);await drawResults()}catch(error){button.disabled=false;button.textContent='Илгээх';alertBox(error.message||'Серверт хадгалах үед алдаа гарлаа.')}};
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
  if(localStorage.getItem(submittedStorageKey())==='true'){alertBox('Бүх сонголтыг илгээж хадгалсан байна.');return}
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
  const [settings,submissions]=await Promise.all([appSettings(),loadSubmissions()]);
  if(settings.resultsHidden){$('#results').innerHTML='<p class="muted center">\u04ae\u0440 \u0434\u04af\u043d \u0442\u04af\u0440 \u043d\u0443\u0443\u0433\u0434\u0441\u0430\u043d \u0431\u0430\u0439\u043d\u0430.</p>';$('#winners').innerHTML='';return}
  const counts=new Map();
  for(const submission of submissions){for(const [name,id] of Object.entries(submission.assignments||{})){const key=id+'\u0000'+name;counts.set(key,(counts.get(key)||0)+1)}}
  const results=CATEGORIES.map((category,index)=>{const choices=CANDIDATES.map(name=>({name,count:counts.get(category.id+'\u0000'+name)||0})).filter(item=>item.count).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'mn'));return {category,index,choices,winner:choices[0]}});
  $('#results').innerHTML=results.map(({category,index,choices,winner})=>'<article class="result-card" style="--i:'+index+'"><div class="result-head"><span class="eyebrow">'+esc(category.name)+'</span><span>'+(winner?winner.count+' \u0441\u0430\u043d\u0430\u043b':'\u041e\u0434\u043e\u043e\u0433\u043e\u043e\u0440 \u0441\u0430\u043d\u0430\u043b\u0433\u04af\u0439')+'</span></div><div class="assignment-result">'+(choices.map(choice=>'<p><strong>'+esc(choice.name)+'</strong> <span class="muted">'+choice.count+'</span></p>').join('')||'<span class="muted">\u0421\u043e\u043d\u0433\u043e\u043b\u0442 \u0438\u0440\u044d\u044d\u0433\u04af\u0439</span>')+'</div></article>').join('');
  const elected=results.filter(item=>item.winner);
  $('#winners').innerHTML=elected.length?elected.map(({category,winner})=>'<article class="winner-card"><span>\u2726 '+esc(category.name)+'</span><strong>'+esc(winner.name)+'</strong><small>'+winner.count+' \u0441\u0430\u043d\u0430\u043b</small></article>').join(''):'<p class="muted">\u0418\u043b\u0433\u044d\u044d\u0441\u044d\u043d \u0441\u043e\u043d\u0433\u043e\u043b\u0442\u0443\u0443\u0434 \u044d\u043d\u0434 \u0445\u0430\u0440\u0430\u0433\u0434\u0430\u043d\u0430.</p>';
}

async function adminPanel(){
  const code=prompt('Админы кодоо оруулна уу');
  if(code!==ADMIN_CODE){alertBox('Админы код буруу байна.');return}
  const [users,votes,submissions]=await Promise.all([loadUsers(),loadVotes(),loadSubmissions()]);
  const registered=users.map(u=>u.name),voters=new Set(votes.map(v=>v.voterKey));
  const dialog=document.createElement('div');
  dialog.className='admin-panel';
  dialog.innerHTML=`<div class="admin-box"><button class="modal-close">×</button><span class="eyebrow">УДИРДЛАГА</span><h2>Админ самбар</h2><div class="admin-stats"><span>Бүртгэлтэй<strong>${users.length} / 26</strong></span><span>Санал өгсөн<strong>${submissions.length}</strong></span><span>Санал өгөөгүй<strong>${Math.max(0,users.length-submissions.length)}</strong></span></div><div class="admin-list"><b>Бүртгэлтэй хүмүүс</b><p>${registered.map(esc).join(' · ')||'Одоогоор бүртгэлгүй'}</p><b>Санал өгсөн</b><p>${users.filter(u=>voters.has(u.name.toLocaleLowerCase('mn').replace(/[\s-]/g,''))).map(u=>esc(u.name)).join(' · ')||'Одоогоор санал алга'}</p></div><div class="admin-actions"><button data-action="hideResults">Үр дүн нуух</button><button data-action="openResults">Үр дүн нээх</button><button data-action="closeVotes">Санал хаах</button><button data-action="openVotes">Санал нээх</button><button data-action="resetVotes" class="danger">Бүх саналыг reset</button></div></div>`;
  const submissionList=submissions.map(item=>'<details><summary>'+esc(item.voterName||item.voterKey)+'</summary><p>'+Object.entries(item.assignments||{}).map(([name,id])=>esc(name)+' \u2014 '+esc(CATEGORIES.find(category=>category.id===id)?.name||id)).join('<br>')+'</p></details>').join('')||'<p>\u0418\u043b\u0433\u044d\u044d\u0441\u044d\u043d \u0441\u043e\u043d\u0433\u043e\u043b\u0442 \u043e\u0434\u043e\u043e\u0433\u043e\u043e\u0440 \u0430\u043b\u0433\u0430.</p>';
  dialog.querySelector('.admin-list').insertAdjacentHTML('beforeend','<b>\u0421\u0443\u0440\u0430\u0433\u0447 \u0431\u04af\u0440\u0438\u0439\u043d \u0438\u043b\u0433\u044d\u044d\u0441\u044d\u043d \u0441\u043e\u043d\u0433\u043e\u043b\u0442</b>'+submissionList);
  document.body.append(dialog);
  dialog.querySelector('.modal-close').onclick=()=>dialog.remove();
  dialog.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{const act=b.dataset.action;if(act==='resetVotes'&&!confirm('Бүх санал устгах уу?'))return;await adminAction(act);dialog.remove();await drawResults();alertBox('Тохиргоо хадгалагдлаа.',true)});
}

export function initUI(){
  const code=$('#auth-code');
  code.oninput=()=>{code.value=code.value.toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,10)};
  $('#auth-submit').onclick=async()=>{try{const user=await registerUser(code.value);renderApp();$('#welcome').textContent=`Тавтай морил, ${user}!`;$('#welcome').classList.remove('hidden');setTimeout(()=>$('#welcome').classList.add('hidden'),2600)}catch(e){alertBox(e.message)}};
  $('#vote-confirm').onclick=async()=>{if(!selectedNominee||!selectedCategory)return;$('#vote-modal').classList.add('hidden');const category=CATEGORIES.find(c=>c.id===selectedCategory);$('#confirm-title').textContent=`“${category.name}” ангиллыг ${selectedNominee}-д оноох уу?`;$('#confirm-modal').classList.remove('hidden')};
  $('#confirm-cancel').onclick=()=>{$('#confirm-modal').classList.add('hidden');unlockPage()};
  $('#confirm-yes').onclick=async()=>{try{const assignments=loadAssignments(),duplicate=Object.entries(assignments).find(([name,id])=>name!==selectedNominee&&id===selectedCategory);if(duplicate)throw Error('Энэ ангиллыг өөр хүнд аль хэдийн оноосон байна.');assignments[selectedNominee]=selectedCategory;saveAssignments(assignments);$('#confirm-modal').classList.add('hidden');unlockPage();confetti();alertBox('Ангилал хадгалагдлаа.',true);drawCategories();await drawResults()}catch(e){alertBox(e.message)}};
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal);const adminButton=$('#admin-open');if(adminButton)adminButton.onclick=adminPanel;document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>document.querySelector(b.dataset.scroll).scrollIntoView({behavior:'smooth'}));if(currentUser())renderApp();else authView();
}


