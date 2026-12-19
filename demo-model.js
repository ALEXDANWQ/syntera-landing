export const stages=['Назначено','Получено','Рассмотрено','Опубликовано','Пациент ознакомился','Следующий шаг записан'];
export const demoUsers={doctor:'Врач',patient:'Пациент',manager:'Администратор'};
export const slots=['10:30','13:00','16:30'];
export function seed(){
 return {version:1,visits:[
  {id:'A-102',title:'Повторный приём',patient:'Демо-пациент 01',time:'09:15',owner:'Врач А',intake:null,draft:null,plan:null,result:{stage:0,source:'',summary:'',message:'',next:''},tasks:[],questions:[],handoff:null},
  {id:'B-201',title:'Первичная консультация',patient:'Демо-пациент 02',time:'11:15',owner:'Врач Б',intake:null,draft:null,plan:null,result:{stage:0,source:'',summary:'',message:'',next:''},tasks:[],questions:[],handoff:null}],
  events:[],wait:false,booking:null};
}
export function change(state,role,id,action,data={},now=new Date().toISOString()){
 const s=structuredClone(state), v=s.visits.find(x=>x.id===id);
 const bad=(msg='Это действие недоступно в текущем состоянии.')=>{throw new Error(msg)};
 const allow=(...roles)=>{if(!roles.includes(role)||!v||(role==='patient'&&v.id!=='A-102'))bad()};
 const value=(k,max=500)=>{const a=String(data[k]??'').trim();if(!a||a.length>max)bad('Заполни поле: от 1 до '+max+' символов.');return a};
 const optional=(k,max=500)=>{const a=String(data[k]??'').trim();if(a.length>max)bad('Сократи текст до '+max+' символов.');return a};
 const log=(text)=>s.events.unshift({time:now,role,id,text});
 switch(action){
  case 'intake':{allow('patient');const last=v.intake?.latest??null;v.intake={revision:(v.intake?.revision??0)+1,latest:{symptoms:value('symptoms'),medicines:optional('medicines'),allergies:optional('allergies')},previous:last};log('Анкета отправлена');break}
  case 'draft':allow('doctor');if(!v.intake)bad('Сначала отправь анкету в кабинете пациента.');v.draft={revision:v.intake.revision,protocol:value('protocol',800),instructions:value('instructions',800),task:value('task',150)};log('Сохранён черновик протокола и плана');break;
  case 'approve':allow('doctor');if(!v.draft||v.draft.revision!==v.intake?.revision)bad('Анкета изменилась: сначала обнови черновик.');v.plan={...v.draft,number:(v.plan?.number??0)+1};v.draft=null;v.tasks=[{title:v.plan.task,done:false}];log('План утверждён врачом');break;
  case 'result':{const r=v?.result;allow(r?.stage===3?'patient':'doctor');if(r.stage>=5||Number(data.stage)!==r.stage)bad();const k=['source','summary','message',null,'next'][r.stage];if(k)r[k]=value(k);r.stage++;log('Результаты: '+stages[r.stage]);break}
  case 'task':allow('patient');if(!v.tasks[0]||v.tasks[0].done)bad();v.tasks[0].done=true;log('Пациент отметил шаг выполненным');break;
  case 'book':allow('patient');if(!slots.includes(data.slot)||data.slot===s.booking)bad('Выбери другое свободное время.');log(s.booking?'Запись перенесена':'Добавлена запись');s.booking=data.slot;break;
  case 'cancel':allow('patient');if(!s.booking)bad();s.booking=null;log('Запись отменена');break;
  case 'wait':allow('patient');s.wait=!s.wait;log(s.wait?'Добавлен в лист ожидания':'Удалён из листа ожидания');break;
  case 'question':allow('patient');if(!v.plan)bad('Врач ещё не утвердил план.');v.questions.unshift({id:v.questions.length+1,question:value('question'),response:'',plan:v.plan.number});log('Вопрос по плану отправлен');break;
  case 'answer':{allow('doctor');const q=v.questions.find(q=>String(q.id)===data.q);if(!q||q.response)bad();q.response=value('response');log('Врач ответил на вопрос');break}
  case 'handoff':allow('doctor','manager');if(v.handoff)bad();v.handoff=v.owner==='Врач А'?'Врач Б':'Врач А';log('Запрошена передача визита');break;
  case 'accept':allow('doctor');if(!v.handoff)bad();v.owner=v.handoff;v.handoff=null;log('Получатель принял визит');break;
  case 'decline':allow('doctor');if(!v.handoff)bad();v.handoff=null;log('Получатель отклонил передачу');break;
  default:bad();
 }
 s.events=s.events.slice(0,120);return s;
}
