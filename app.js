const L=TrainLogic,$=id=>document.getElementById(id);let data,dir='out',selected=null;try{if(localStorage.getItem('direction')==='back')dir='back'}catch{};
const nice=d=>new Intl.DateTimeFormat('uk-UA',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
const wait=s=>{if(s<60)return 'Менше 1 хв до відправлення';let m=Math.ceil(s/60);return 'До відправлення '+(m>=60?Math.floor(m/60)+' год ':'')+(m%60?m%60+' хв':'')};
function render(){if(!data)return;let k=L.kyiv(),date=selected||k.date,records=data[dir],full=!!selected; $('now').textContent=nice(k.date)+' · Зараз '+k.time;$('route').textContent=dir==='out'?'Ворзель → Святошин':'Святошин → Ворзель';$('source').href='https://swrailway.gov.ua/timetable/eltrain/?sid1='+(dir==='out'?'92&sid2=85':'85&sid2=92');$('updated').textContent=(data.updated||data.checked).split('-').reverse().join('.');$('today').hidden=!full;$('date').min=k.date;$('notice').textContent='';if(k.date>L.add(data.checked,7))$('notice').textContent='Розклад давно не перевірявся. Звірте час на офіційному сайті.';let next=L.next(records,k.date,k.seconds),hero=$('hero');hero.className='hero';if(next){let t=next.train,reg=L.regional(t);if(reg)hero.classList.add('regional');let label=next.offset===0?'Найближча електричка':next.offset===1?'Найближча електричка завтра':'Найближча електричка · '+nice(next.date);hero.innerHTML=`<h2>${label}</h2><div class="departure">${t.departure}</div><div class="count">${next.offset?nice(next.date):wait(L.min(t.departure)*60-k.seconds)}</div><div class="details"><div>Прибуття<strong>${t.arrival}</strong></div><div>Час у дорозі<strong>${L.duration(t)} хв</strong></div></div><div class="number">${reg?'Регіональна електричка':'Електричка'} № ${t.number}</div><div class="train-route">${t.route}</div>${reg?'<div class="warning">Дорожчий квиток</div>':''}`}else hero.innerHTML='<h2>Немає підтверджених найближчих рейсів</h2><p>Перевірте офіційний розклад.</p>';hero.hidden=full;let rows=full?L.daily(records,date):L.upcoming(records,date,k.seconds).slice(1);$('list-title').textContent=full?'Розклад · '+nice(date):'Наступні електрички';$('table').hidden=!rows.length;$('empty').hidden=!!rows.length;$('empty').textContent=full?'Немає підтверджених рейсів на цю дату.':'Більше електричок сьогодні за розкладом немає.';$('rows').innerHTML=rows.map(t=>{let reg=L.regional(t),cls=reg?'regional-row':'';return `<tr class="${cls}"><td>${t.departure}</td><td>${t.arrival}</td><td>${L.duration(t)} хв</td></tr><tr class="meta ${cls}"><td colspan="3">${reg?'Регіональна № '+t.number+' · Дорожчий квиток':'№ '+t.number} · <span class="row-route">${t.route}</span></td></tr>`}).join('');}
$('switch').onclick=()=>{dir=dir==='out'?'back':'out';try{localStorage.setItem('direction',dir)}catch{}render()};$('choose').onclick=()=>{$('datebox').hidden=!$('datebox').hidden;if(!$('datebox').hidden){$('date').value=selected||L.kyiv().date;selected=$('date').value;render();$('date').focus()}};$('date').onchange=()=>{if($('date').value){selected=$('date').value;render()}};$('today').onclick=()=>{selected=null;$('datebox').hidden=true;render()};const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
const validTime=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const validRow=t=>t&&typeof t.number==='string'&&/^\d+$/.test(t.number)&&validTime(t.departure)&&validTime(t.arrival)&&validDate(t.start)&&validDate(t.end)&&t.start<=t.end&&Array.isArray(t.days)&&t.days.length&&t.days.every(n=>Number.isInteger(n)&&n>=0&&n<=6)&&typeof t.route==='string'&&t.route.trim()&&!/[<>]/.test(t.route);
let loading=false;
async function reloadSchedule(){
 if(loading)return;
 loading=true;
 try{
  const response=await fetch('timetable.json',{cache:'no-cache'});
  if(!response.ok)throw Error();
  const latest=await response.json();
  if(!validDate(latest.checked)||(latest.updated!=null&&!validDate(latest.updated))||
    !['out','back'].every(k=>Array.isArray(latest[k])&&latest[k].length&&latest[k].every(validRow)))throw Error();
  data=latest;
  render();
 }catch{
  if(!data)$('notice').textContent='Не вдалося завантажити розклад. Спробуйте ще раз із підключенням до інтернету.';
 }finally{loading=false}
}
reloadSchedule();
setInterval(render,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();reloadSchedule()}});
window.addEventListener('pageshow',e=>{if(e.persisted)reloadSchedule()});
window.addEventListener('online',reloadSchedule);
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
