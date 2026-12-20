const $=s=>document.querySelector(s)
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n].map(([tag,obj])=>'<'+tag+' '+Object.entries(obj).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const covers={paris:'파리',london:'런던',ocean:'바다',alps:'산과 호수',coast:'해안 마을',seine:'노을'}
const key='whieya-plans-v1'
let list=JSON.parse(localStorage.getItem(key)||'[]')
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('#theme').innerHTML=icon(dark?'Sun':'Moon')
}
$('header').innerHTML='<div><strong><i>'+icon('Plane')+'</i>Travel Planner</strong><a class="pair-login" href="login.html">둘만의 여행</a><button id="theme" aria-label="화면 테마 전환"></button></div>'
const themeKey='westbound:theme:'+new URL('.',location.href).pathname
function syncTheme(){let t=localStorage.getItem(themeKey)||'system';theme(t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme:dark)').matches))}
syncTheme()
window.addEventListener('pageshow',syncTheme)
$('#theme').onclick=()=>{let d=!document.documentElement.classList.contains('dark');theme(d);localStorage.setItem(themeKey,d?'dark':'light')}
function render(){
 const pair=document.querySelector('.pair-login')
 if(localStorage.getItem('planner-auth-v1')) pair.href='together.html'
 else pair.textContent='로그인'
 let today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())
 $('main').innerHTML='<section><h1>공개 일정 <span>'+ (list.length+1)+'</span></h1><button class="primary" id="new">'+icon('Plus')+'새 여행</button></section><div class="cards">'+[seed,...list].map((t,i)=>{
 let delta=days(today,t.start),count=days(t.start,t.end)
 let badge=delta>0?'D−'+delta:days(today,t.end)<0?'여행 완료':delta===0?'D-DAY':'여행 중'
 const link=i?'trip.html#plan='+encodeURIComponent(t.id):'trip.html'
 return '<article><a href="'+link+'"><div class="cover" style="background-image:url('+ (Object.hasOwn(covers,t.cover)?t.cover:'ocean')+'.webp)"><div class="badge">'+badge+'</div><div class="title"><small>'+(!i?'FRANCE & UNITED KINGDOM':'TRIP '+String(i+1).padStart(2,'0'))+'</small><h2>'+esc(t.name)+'</h2><div class="route">'+icon('MapPin')+esc(t.route)+'</div></div></div><footer>'+icon('CalendarDays')+'<span>'+esc(t.start.replaceAll('-','.'))+' – '+esc(t.end.replaceAll('-','.'))+'</span><em>'+(count?count+'박 '+(count+1)+'일':'당일')+'</em><b>'+icon('ArrowRight')+'</b></footer></a>'+(i?'<button class="edit" aria-label="여행 정보 수정" data-idx="'+(i-1)+'">'+icon('Pencil')+'</button>':'')+'</article>'
 }).join('')+'</div><p>'+icon('NotebookPen')+'공개 일정은 바로 볼 수 있어요. 편집하려면 로그인하세요.</p>'
 $('#new').onclick=()=>location.assign('together.html?edit=new')
 document.querySelectorAll('.edit').forEach(b=>b.onclick=()=>form(+b.dataset.idx))
}
const dlg=$('dialog')
function form(idx){
 const old=list[idx],t=old||{name:'',route:'',cover:'ocean',zone:'Asia/Tokyo',currency:'JPY',rate:''}
 const field=(label,name,type='text',ph='')=>'<label>'+label+'<input required name="'+name+'" type="'+type+'" value="'+esc(t[name]||'')+'" placeholder="'+ph+'" '+(type==='number'?'min="0.0001" step="any"':'maxlength="65"')+'></label>'
 const options=(items,selected)=>Object.entries(items).map(([v,n])=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+n+'</option>').join('')
 dlg.innerHTML='<form><section><h2>'+(old?'여행 정보 수정':'새 여행')+'</h2><button type="button" id="close" aria-label="닫기">'+icon('X')+'</button></section>'+field('여행 이름','name','text','오키나와 신혼여행')+field('여행 경로','route','text','나하 → 온나 → 모토부')+
 (old?'<p>'+t.start+' – '+t.end+'</p>':'<div class="pair">'+field('시작일','start','date')+field('종료일','end','date')+'</div>')+
 '<label>대표 사진</label><div class="photos">'+Object.entries(covers).map(([n,label])=>'<label><input type="radio" name="cover" value="'+n+'" '+(t.cover===n?'checked':'')+'><img alt="'+label+'" src="'+n+'.webp"></label>').join('')+'</div>'+
 '<label>현지 시간대<select name="zone">'+options(Object.fromEntries(Intl.supportedValuesOf('timeZone').map(z=>[z,z])),t.zone)+'</select></label>'+
 (old?'':'<div class="pair"><label>현지 통화<select name="currency">'+options({JPY:'JPY · 엔',EUR:'EUR · 유로',GBP:'GBP · 파운드',USD:'USD · 달러',THB:'THB · 바트',VND:'VND · 동',TWD:'TWD · 대만 달러',CNY:'CNY · 위안',IDR:'IDR · 루피아'},t.currency)+'</select></label>'+field('환율 (1단위당 원)','rate','number','직접 입력')+'</div>')+
 '<output></output><button class="primary">'+(old?'저장':'여행 만들기')+'</button></form>'
 $('#close').onclick=()=>dlg.close()
 $('form').onsubmit=e=>{
  e.preventDefault()
  let plan={id:crypto.randomUUID(),...old,...Object.fromEntries(new FormData(e.target))}
  if(!old)plan.id='local-'+plan.id
  if(!plan.name.trim()||!plan.route.trim())return $('output').textContent='여행 이름과 경로를 입력해 주세요.'
  if(days(plan.start,plan.end)<0||days(plan.start,plan.end)>89)return $('output').textContent='여행 기간을 1~90일로 지정해 주세요.'
  if(old)list[idx]=plan;else list.push(plan)
  localStorage.setItem(key,JSON.stringify(list));dlg.close();render()
 }
 dlg.showModal()
}
render()