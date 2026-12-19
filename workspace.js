import {seed,change,demoUsers,slots,stages} from './demo-model.js';
const store='syntera-static-demo-v1', app=document.querySelector('#app');
let state=seed(), memoryOnly=false;
try {const saved=JSON.parse(localStorage.getItem(store));if(saved?.version===1&&Array.isArray(saved.visits)&&Array.isArray(saved.events))state=saved;} catch { memoryOnly=true; }
let role='doctor',view='home',id='A-102',notice='',error=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const navs={
 doctor:[['home','Обзор','⌂'],['visits','Визиты','▤'],['results','Результаты','◈'],['questions','Вопросы','◌'],['handoff','Передача','⇄'],['journal','История','≡']],
 patient:[['home','Главная','⌂'],['visit','Анкета','▤'],['booking','Запись','◷'],['plan','Мой план','✓'],['results','Результаты','◈'],['questions','Вопросы','◌']],
 manager:[['home','Обзор','⌂'],['visits','Расписание','◷'],['handoff','Назначения','⇄'],['exceptions','Исключения','!'],['journal','История','≡']]
};
const nav=(key,label)=>'<button type="button" class="btn" data-view="'+key+'">'+label+'</button>';
const action=(key,label,klass='primary')=>'<button type="button" class="btn '+klass+'" data-action="'+key+'">'+label+'</button>';
const card=(title,body,sub='')=>'<section class="card"><header><h2>'+title+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</header>'+body+'</section>';
const empty=message=>'<p class="empty">'+message+'</p>';
const field=(key,label,value='',max=500,required=true)=>'<label>'+label+'<textarea name="'+key+'" maxlength="'+max+'" rows="3" '+(required?'required ':'')+'>'+esc(value)+'</textarea></label>';
const submit=(key,caption,body)=>'<form data-act="'+key+'">'+body+'<button class="btn primary" type="submit">'+caption+'</button></form>';
const stat=(a,b)=>'<div class="stat"><strong>'+a+'</strong><span>'+b+'</span></div>';
const status=(label)=>'<span class="pill">'+esc(label)+'</span>';
const captions={home:'Рабочее пространство',visits:'Расписание визитов',visit:'Анкета и протокол',plan:'Мой план',results:'Контроль результатов',booking:'Запись на приём',questions:'Вопросы по плану',handoff:'Передача визита',journal:'История действий',exceptions:'Очередь исключений'};
function selected(){return state.visits.find(x=>x.id===id)??state.visits[0];}
function visitSelector(){
 return '<label class="picker">Визит<select id="visit-selector">'+state.visits.map(v=>'<option value="'+esc(v.id)+'" '+(v.id===id?'selected':'')+'>'+esc(v.id+' · '+v.patient)+'</option>').join('')+'</select></label>';
}
function record(v,admin=false){
 return '<div class="record"><span class="glyph">◷</span><div><strong>'+esc(v.title)+'</strong><small>'+esc(v.id+' · '+(v.id==='A-102'&&state.booking?state.booking:v.time)+' · '+v.owner)+'</small></div>'+(admin?status(v.handoff?'Ожидает принятия':'Назначен'):'<button class="btn" type="button" data-open="'+esc(v.id)+'">Открыть <span aria-hidden="true">↗</span></button>')+'</div>';
}
function content(v){
 if(view==='home'){
  const copy={doctor:['Рабочее пространство','Расписание, план визита и результаты в одном месте.'],patient:['Ваш кабинет','Запишись на тестовый приём, отправь анкету и проверь следующий шаг.'],manager:['Управление клиникой','Контролируй расписание, передачи и незакрытые задачи без клинических текстов.']}[role];
  const pending=state.visits.filter(x=>x.result.stage<5).length, waiting=state.visits.filter(x=>x.handoff).length;
  return '<section class="hero"><div><p class="eyebrow">SYNTERA / '+demoUsers[role].toUpperCase()+'</p><h1>'+copy[0]+'</h1><p>'+copy[1]+'</p>'+nav(role==='patient'?'booking':'visits',role==='patient'?'Открыть запись':'Открыть расписание')+'</div><div class="orbit" aria-hidden="true"><i></i><i></i><i></i><span>✦</span></div></section>'+
  '<div class="stats">'+(role==='patient'?stat(state.booking??'—','Запись')+stat(v.plan?'Готов':'—','План визита')+stat(v.tasks.filter(x=>!x.done).length,'Открытые шаги'):stat(state.visits.length,'Тестовые визиты')+stat(pending,'Результаты в работе')+stat(waiting,'Передачи в ожидании'))+'</div>'+
  '<div class="grid">'+(role==='patient'?card('Подготовка к приёму',empty(v.intake?'Анкета отправлена. Её можно обновить.':'Заполни короткую тестовую анкету.')+nav('visit','Открыть анкету'))+card('После приёма',empty(v.plan?'Врач утвердил план.':'Здесь появится утверждённый врачом план.')+nav('plan','Посмотреть план')):card('Расписание',state.visits.map(x=>record(x,role==='manager')).join(''))+card('Требует внимания',empty(role==='manager'?'Незавершённые результаты и ожидающие назначения.':'Сводка этапов исследований по визитам.')+nav(role==='manager'?'exceptions':'results','Открыть очередь')))+'</div>';
 }
 if(view==='visits')return card('Сегодня',state.visits.map(x=>record(x,role==='manager')).join(''),'Тестовое расписание');
 if(view==='visit'){
  if(role==='patient'){
   const a=v.intake?.latest??{};
   return card('Перед визитом',submit('intake','Отправить анкету',field('symptoms','Что изменилось? Используй только вымышленные данные',a.symptoms)+field('medicines','Лекарства (тестовый пример)',a.medicines,500,false)+field('allergies','Аллергии (тестовый пример)',a.allergies,500,false)),v.intake?'Версия анкеты: '+v.intake.revision:'Анкета ещё не отправлена.');
  }
  const i=v.intake,d=v.draft??v.plan??{};
  const diff=i?'<dl>'+Object.entries({symptoms:'Изменения',medicines:'Лекарства',allergies:'Аллергии'}).map(([k,label])=>'<dt>'+label+'</dt><dd>'+esc(i.latest[k]||'Не указано')+(i.previous&&i.previous[k]!==i.latest[k]?'<small>Ранее: '+esc(i.previous[k]||'не указано')+'</small>':'')+'</dd>').join('')+'</dl><details><summary>Источник и версия</summary><p>Анкета пациента, версия '+i.revision+'. '+(i.previous?'Есть предыдущая версия.':'Предыдущей версии нет.')+'</p></details>':empty('Пациент ещё не отправил анкету.');
  return '<div class="grid">'+card('Что изменилось',diff,'Сравнение версий анкеты этого визита')+card('Протокол и план',i?submit('draft','Сохранить черновик',field('protocol','Внутренний протокол врача',d.protocol,800)+field('instructions','План для пациента',d.instructions,800)+field('task','Следующий шаг',d.task,150))+(v.draft?'<div class="buttonline">'+action('approve','Утвердить план')+'</div>':'')+(v.plan?'<p>'+status('Утверждена версия '+v.plan.number)+'</p>':''):empty('Редактирование откроется после анкеты.'),'Внутренний протокол пациенту не показывается.')+'</div>';
 }
 if(view==='plan'){
  if(!v.plan)return card('План визита',empty('План появится здесь после утверждения врачом.'));
  return '<div class="grid">'+card('Утверждённый план', '<p class="value">'+esc(v.plan.instructions)+'</p>'+nav('questions','Задать вопрос'), 'Версия '+v.plan.number)+card('Следующий шаг','<p class="value">'+esc(v.tasks[0]?.title)+'</p>'+(v.tasks[0]?.done?status('Выполнено'):action('task','Отметить выполненным')))+'</div>';
 }
 if(view==='booking'){
  const opts=slots.filter(x=>x!==state.booking).map(x=>'<option value="'+x+'">'+x+'</option>').join('');
  return '<div class="grid">'+card('Свободное время',submit('book',state.booking?'Перенести запись':'Подтвердить запись','<label>Время демонстрационного приёма<select name="slot" required><option value="">Выбери время</option>'+opts+'</select></label>')+(state.booking?'<div class="buttonline">'+action('cancel','Отменить запись','')+'</div>':''),state.booking?'Текущая запись: '+state.booking:'Записи нет')+card('Лист ожидания',empty(state.wait?'Ты в списке. Демо не отправляет уведомлений.':'Добавь себя в локальный демонстрационный список.')+action('wait',state.wait?'Убрать из списка':'Добавить в список',''))+'</div>';
 }
 if(view==='results'){
  const r=v.result, steps='<ol class="steps">'+stages.map((s,i)=>'<li class="'+(i<=r.stage?'checked':'')+'" '+(i===r.stage?'aria-current="step"':'')+'>'+s+'</li>').join('')+'</ol>';
  if(role==='patient')return card('Результат по визиту',r.stage<3?empty('Врач ещё не опубликовал результат.'):'<p class="value">'+esc(r.message)+'</p>'+(r.stage===3?submit('result','Подтвердить ознакомление','<input type="hidden" name="stage" value="3">'):status('Ознакомление подтверждено'))+(r.next?'<p><strong>Следующее действие:</strong> '+esc(r.next)+'</p>':''),'В кабинете только опубликованные врачом сведения.');
  const fields={0:['source','Источник получения','Зафиксировать получение'],1:['summary','Служебное описание','Отметить рассмотрение'],2:['message','Сообщение для пациента','Опубликовать результат'],4:['next','Следующее действие','Записать следующий шаг']};
  const f=fields[r.stage];
  return '<div class="grid">'+card('Этапы результата',steps)+card('Работа с результатом',r.source?'<p><strong>Источник:</strong> '+esc(r.source)+'</p>':'')+'</div>'+
   card('Следующее действие',f?submit('result',f[2],'<input type="hidden" name="stage" value="'+r.stage+'">'+field(f[0],f[1])):empty(r.stage===3?'Ожидается подтверждение пациента.':'Шаг записан: '+esc(r.next)), 'Ответственный: '+esc(v.owner));
 }
 if(view==='questions'){
  return card('Переписка', (role==='patient'&&v.plan?submit('question','Отправить вопрос',field('question','Вопрос по утверждённому плану')):'')+(v.questions.length?v.questions.map(q=>'<article class="thread"><small>План v'+q.plan+'</small><p class="value">'+esc(q.question)+'</p>'+(q.response?'<p><strong>Ответ:</strong> '+esc(q.response)+'</p>':role==='doctor'?submit('answer','Ответить','<input type="hidden" name="q" value="'+q.id+'">'+field('response','Ответ врача')):status('Ожидает ответа'))+'</article>').join(''):empty('Вопросов пока нет.')),'Сообщения видны только в этом демо. Они не отправляются наружу.');
 }
 if(view==='handoff')return card('Назначение визита','<p class="value">Сейчас отвечает: '+esc(v.owner)+'</p>'+(v.handoff?'<p>'+status('Запрошена передача: '+v.handoff)+'</p>'+(role==='doctor'?'<p class="muted">Демо-переключатель позволяет принять запрос от имени получателя.</p><div class="buttonline">'+action('accept','Принять как получатель')+action('decline','Отклонить как получатель','')+'</div>':''):action('handoff','Запросить передачу')),'Назначение не меняется без принятия получателем.');
 if(view==='exceptions')return card('Требуется действие',state.visits.map(x=>'<div class="record"><span class="glyph">!</span><div><strong>'+esc(x.id)+'</strong><small>'+esc(x.owner)+'</small></div>'+status(x.handoff?'Ожидает передачи':x.result.stage===5?'Шаг записан':stages[x.result.stage])+'</div>').join(''),'Операционные статусы без анкет и протоколов.');
 if(view==='journal')return card('Локальный журнал',state.events.length?'<ol class="history">'+state.events.map(e=>'<li><span>'+esc(e.id+' · '+demoUsers[e.role])+'</span><strong>'+esc(e.text)+'</strong><small>'+esc(new Date(e.time).toLocaleString('ru-RU'))+'</small></li>').join('')+'</ol>':empty('Действия появятся после работы с демо.'),'Сохраняются только события, не содержание медицинских полей.');
 return '';
}
function render(focus=false){
 const v=selected(), navList=navs[role];
 app.innerHTML='<header class="top"><div class="topin"><a class="brand" href="./workspace.html"><i>✦</i>SYNTERA</a><span class="top-note">Рабочая платформа</span><label class="role"><span>Демо-роль</span><select id="demo-role" aria-label="Демо-роль">'+Object.entries(demoUsers).map(([key,title])=>'<option value="'+key+'" '+(key===role?'selected':'')+'>'+title+'</option>').join('')+'</select></label></div></header>'+
 '<div class="layout"><aside class="sidebar"><div class="sidebar-note">РАБОЧАЯ СРЕДА</div><nav aria-label="Разделы">'+navList.map(([key,label,icon])=>'<button type="button" data-view="'+key+'" '+(view===key||(view==='visit'&&key==='visits')?'aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('')+'</nav><div class="sidefoot"><span class="dot"></span> Браузерное демо</div></aside>'+
 '<main id="main" tabindex="-1"><div class="banner"><span><strong>Демо.</strong> Только вымышленные данные. '+(memoryOnly?'Хранилище недоступно: изменения до обновления страницы.':'Изменения остаются в этом браузере.')+'</span><button class="link" id="reset" type="button">Сбросить демо</button></div>'+
 (view!=='home'?'<div class="heading"><h1>'+captions[view]+'</h1>'+(role!=='patient'&&['visit','results','questions','handoff'].includes(view)?visitSelector():'')+'</div>':'')+
 '<div class="notice '+(error?'error':'')+'" role="status">'+esc(notice)+'</div>'+content(v)+'<footer>SYNTERA · Демо без сервера. Переключение ролей не заменяет авторизацию.</footer></main></div>';
 if(focus) document.querySelector('#main').focus();
}
function save(){try{localStorage.setItem(store,JSON.stringify(state));}catch{memoryOnly=true;}}
function operate(key,data){
 try{state=change(state,role,id,key,data);save();notice='Изменения сохранены.';error=false;render(true);}
 catch(e){notice=e.message;error=true;const el=app.querySelector('.notice');el.textContent=notice;el.classList.add('error');}
}
app.addEventListener('change',e=>{
 if(e.target.id==='demo-role'){role=e.target.value;id='A-102';view='home';notice='';render();document.querySelector('#demo-role').focus();}
 if(e.target.id==='visit-selector'){id=e.target.value;notice='';render();document.querySelector('#visit-selector').focus();}
});
app.addEventListener('submit',e=>{e.preventDefault();if(e.target.dataset.act)operate(e.target.dataset.act,Object.fromEntries(new FormData(e.target)));});
app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='reset'){if(!confirm('Сбросить изменения только этого демо в браузере?'))return;state=seed();save();view='home';id='A-102';notice='Демо сброшено.';error=false;render(true);return;}
 if(b.dataset.action){operate(b.dataset.action,{});return;}
 if(b.dataset.open){id=b.dataset.open;view='visit';notice='';render(true);return;}
 if(b.dataset.view){view=b.dataset.view;notice='';render(true);}
});
render();
