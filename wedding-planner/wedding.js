'use strict'
const db=supabase.createClient('https://kqoaqrtdfcpslhbsbnmo.supabase.co','sb_publishable_hqAEJ-N6z8qoDwal_x2JWw_RMBovBWY',{auth:{storageKey:'planner-auth-v1',detectSessionInUrl:false}})
const $=s=>document.querySelector(s),main=$('#main'),modal=$('#modal'),tools=$('#tools')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const won=n=>n==null?'—':'₩'+Number(n).toLocaleString('ko-KR')
const sum=(a,k)=>a.reduce((s,r)=>s+Number(r.payload[k]||0),0)
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())
let items=[],tab='home',user=null,connected=false,search='',filter='',status='',group='',timer,channel,fetchId=0
const all=kind=>items.filter(r=>r.kind===kind&&!r.archived).sort((a,b)=>(a.payload.seq??9999)-(b.payload.seq??9999)||(a.created_at||'').localeCompare(b.created_at||''))
const nameOf=r=>r.payload.name||r.payload.affiliation||'이름 미입력'
const settings=()=>all('settings')[0].payload
const nav={home:'한눈에',task:'준비 일정',budget:'예산',guest:'하객',meeting:'캘린더',gift:'축의금',photo:'웨딩 촬영',archive:'휴지통'}
const typeName={settings:'예식 정보',task:'준비 일정',guest:'하객',meeting:'결혼 일정',gift:'축의금',prop:'촬영 소품',vendor:'촬영 업체',budget:'예산 항목',other:'별도 예산'}
const side=['신랑','신부'],states=['미정','확정','불참']
const schemas={
 meeting:'host:참석 category:일정종류:s name:일정명 date:날짜:d time:시간:t place:장소 people:참석자 memo:메모:m done:완료:c',
 settings:'name:예식장 date:예식일:d time:예식시각:t memo:메모:m',
 task:'name:할일 category:분류 date:예정일:d owner:담당 memo:메모:m done:완료:c',
 guest:'side:구분:s group:관계 name:이름 affiliation:소속 count:예상인원:h status:참석여부:s invitation:청첩장:s memo:메모:m',
 gift:'side:구분:s name:이름 group:관계 amount:금액:n method:전달방식 thanks:감사인사완료:c memo:메모:m',
 prop:'name:소품 owner:담당 memo:메모:m done:준비완료:c',
 vendor:'name:업체명 price:정가·할인가 coverage:촬영범위:m gear:장비:m original:원본·영상:m retouch:보정본:m delivery:전달일정:m card:땡큐카드 instagram:인스타그램 followers:팔로워수 memo:메모:m',
 other:'name:항목 total:예상금액:n memo:메모:m',
 budget:'category:분류 name:세부항목 company:업체명 payer:결제자 quote:견적금액:n discount:할인·차감:n total:최종금액:n deposit:계약금:n depositDate:계약금결제일 depositMethod:계약금결제방식 interim:중도금:n interimDate:중도금결제일 interimMethod:중도금결제방식 balance:잔금:n balanceDate:잔금결제일 balanceMethod:잔금결제방식 memo:메모:m'
}
const choices={category:['청모','촬영','드레스','예복','상담','시식','예식','신혼여행','기타'],side,status:states,invitation:['미정','종이','모바일','둘 다','전달 완료']}
function toast(s){clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',3500)}
const btn=(text,key,val,cl='')=>'<button class="'+cl+'" data-'+key+'="'+esc(val)+'">'+esc(text)+'</button>'

const metrics=rows=>'<div class="metrics">'+rows.map(([a,b,c])=>'<div class="metric"><small>'+a+'</small><strong>'+esc(b)+'</strong><small>'+esc(c)+'</small></div>').join('')+'</div>'
const head=(title,sub,action='')=>'<div class="bar heading"><div><h2>'+title+'</h2><p>'+sub+'</p></div>'+action+'</div>'
const empty=s=>'<p class="empty">'+s+'</p>'
const pill=(s,c='')=>'<span class="pill '+c+'">'+esc(s)+'</span>'
const table=(headers,body)=>'<div class="scroll"><table><thead><tr>'+headers.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'

function dateOf(p){if(p.offset==null)return p.date||'';return new Date(Date.parse(settings().date)-p.offset*86400000).toISOString().slice(0,10)}
function tasks(){return all('task').sort((a,b)=>(dateOf(a.payload)||'9999').localeCompare(dateOf(b.payload)||'9999'))}
function checklist(list){
 return list.map(r=>{
 const p=r.payload,d=dateOf(p)
 return '<div class="item"><button aria-label="'+esc(nameOf(r))+' 완료 전환" aria-pressed="'+!!p.done+'" class="check '+(p.done?'done':'')+'" data-check="'+r.id+'">'+(p.done?'✓':'')+'</button><div><strong>'+esc(nameOf(r))+'</strong><small>'+esc([p.category,p.owner,p.memo].filter(Boolean).join(' · '))+'</small></div>'+(d?pill(d.slice(5).replace('-','.')+(p.source==='추천'?' 추천':''),d<today()&&!p.done?'warm':''):'')+btn('수정','id',r.id)+'</div>'
 }).join('')||empty('표시할 항목이 없어요.')
}
const panel=body=>'<section class="panel">'+body+'</section>'

function choose(key,label,opts,value){return '<select aria-label="'+label+'" data-filter="'+key+'"><option value="">'+label+'</option>'+opts.map(x=>'<option '+(x===value?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>'}
function filters(extra=''){return '<div class="filters"><input type="search" id="query" placeholder="이름, 항목, 메모 검색" aria-label="검색" value="'+esc(search)+'">'+extra+'</div>'}
const match=r=>!search||Object.values(r.payload).join(' ').toLowerCase().includes(search.toLowerCase())
function content(){
 let list=all(tab),rows=list.filter(match)
 if(tab==='task'){
  rows=tasks().filter(r=>match(r)&&(!filter||(r.payload.done?'완료':'진행 중')===filter))
  return taskGroups(rows)
 }
 if(tab==='budget'){
  rows=rows.filter(r=>!r.payload.meal&&(!filter||filter===r.payload.category)&&(!status||(status==='잔금 있음'?r.payload.balance>0:r.payload.total==null)))
  return table(['세부항목','분류','업체','최종 금액','계약금','중도금','잔금','결제자'],rows.map(r=>{let p=r.payload;return tr(r,[p.name,p.category,p.company,...['total','deposit','interim','balance'].map(k=>won(p[k])),p.payer])}).join(''))+empty(rows.length+'건 · '+won(sum(rows,'total')))
 }
 if(tab==='guest'||tab==='gift'){
  rows=rows.filter(r=>(!filter||r.payload.side===filter)&&(!group||r.payload.group===group)&&(!status||(status==='인원 미입력'?r.payload.count==null:(r.payload.status||'미정')===status)))
  let guest=tab==='guest'
  return '<p class="note">'+rows.length+'건 · '+(guest?'입력 인원 '+sum(rows,'count')+'명':'합계 '+won(sum(rows,'amount')))+'</p>'+table(guest?['이름','구분','관계','소속','인원','참석','청첩장','메모']:['이름','구분','관계','금액','전달 방식','감사 인사','메모'],rows.slice(0,limit).map(r=>{let p=r.payload;return tr(r,guest?[p.name||'이름 미입력',p.side,p.group,p.affiliation,p.count??'—',p.status,p.invitation,p.memo]:[p.name,p.side,p.group,won(p.amount),p.method,p.thanks?'완료':'미완료',p.memo])}).join(''))+(rows.length>limit?btn('50건 더 보기 · 남은 '+(rows.length-limit)+'건','more','', 'ghost loadMore'):'')
 }
 return ''
}
function byTime(a,b){
 const stamp=r=>r.payload.date+'T'+(r.payload.time||'24:00')
 return stamp(a).localeCompare(stamp(b))
}
function meetings(done=false){
 const rows=all('meeting'),info=all('settings')[0]
 if(info?.payload.date){
  const {date,time,name}=info.payload
  rows.push({...info,payload:{date,time,name:'우리 결혼식',place:name,host:'함께',category:'본식',done:date<today()}})
 }
 return rows.filter(r=>!!r.payload.done===done).sort((a,b)=>byTime(a,b)*(done?-1:1))
}
function meetupList(rows){
 return rows.map(r=>{
 const p=r.payload,dt=new Date(p.date+'T12:00:00+09:00')
 const date=dt.toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric',weekday:'short'})
 if(r.kind==='settings')return '<div class="item ceremony"><span aria-hidden="true">♥</span><div><strong>'+hostBadge('함께')+' 우리 결혼식</strong><div>'+esc(date+' '+(p.time||''))+'</div><small>'+esc(p.place)+'</small></div>'+btn('수정','id',r.id)+'</div>'
 const mark=p.date===today()?'오늘':p.date<today()?'지난 일정':''
 const detail=[p.people,p.place,p.memo].filter(Boolean).map(esc).join(' · ')
 return '<div class="item meeting"><button type="button" class="check '+(p.done?'done':'')+'" data-check="'+r.id+'" aria-label="'+esc(p.name)+(p.done?' 완료 취소':' 완료')+'" aria-pressed="'+p.done+'">'+(p.done?'✓':'')+'</button><div><strong>'+hostBadge(p.host)+' '+pill(p.category||'청모')+' '+esc(p.name)+'</strong><div>'+esc(date+' '+(p.time||''))+' '+(!p.done&&mark?pill(mark,'warm'):'')+'</div><small>'+detail+'</small></div>'+btn('수정','id',r.id)+'</div>'
 }).join('')
}
const hosts=['신랑','신부','함께']
function hostBadge(h){
 const i=hosts.indexOf(h)
 return '<span class="who who'+i+'">'+(hosts[i]||'미정')+'</span>'
}
function meetupPanel(){
 const match=r=>!filter||(filter==='청모'?(r.payload.category||'청모')==='청모':filter==='기타 일정'&&r.payload.category&&r.payload.category!=='청모')
 const next=meetings().filter(match),done=meetings(true).filter(match)
 const prep=(!filter||filter==='준비')?tasks().filter(r=>dateOf(r.payload)):[]
 const ordered=[...next,...done].sort(byTime)
 const tabs='<div class="segments agendaFilters">'+['','청모','기타 일정','준비'].map(f=>'<button data-agenda="'+f+'" class="'+(filter===f?'on':'')+'" aria-pressed="'+(filter===f)+'">'+(f||'전체')+'</button>').join('')+'</div>'
 if(!month)month=today().slice(0,7)
 const [year,m]=month.split('-').map(Number),off=new Date(Date.UTC(year,m-1,1)).getUTCDay()
 const groups=new Map()
 for(const r of ordered){
  const ds=r.payload.date
  if(!groups.has(ds))groups.set(ds,[])
  groups.get(ds).push(r.payload)
 }
 const taskDates=new Set(prep.map(r=>dateOf(r.payload)))
 let grid=[...'일월화수목금토'].map(d=>'<small>'+d+'</small>').join('')+'<span></span>'.repeat(off)
 for(let i=1;i<=new Date(Date.UTC(year,m,0)).getUTCDate();i++){
  const ds=month+'-'+String(i).padStart(2,'0'),rows=groups.get(ds)||[]
  const labels=rows.map(p=>(p.category||'청모')+' '+(p.host||'미정')+' '+(p.time||'')+' '+p.name).join(', ')
  grid+='<button data-pick="'+ds+'" aria-label="'+esc(ds+' '+labels)+'" aria-pressed="'+(selected===ds)+'" class="'+(ds===today()?'now':'')+'"><b>'+i+'</b>'+
   (taskDates.has(ds)?'<span class="dayNote">준비</span>':'')+
   (rows.length>1?'<span class="dayNote">'+rows.length+'건</span>':'')+rows.map(p=>'<span class="meetTag '+(p.done?'was':'')+'">'+(p.time?'<time>'+esc(p.time)+'</time>':'')+hostBadge(p.host)+'<small>'+esc(p.category||'청모')+'</small><em>'+esc(p.name)+'</em></span>').join('')+'</button>'
 }
 const cards=selected?ordered.filter(r=>r.payload.date===selected):next
 const cal=panel('<div class="bar calTop">'+action('ChevronLeft','이전 달','shift','-1','mini')+'<h3>'+year+'년 '+m+'월</h3>'+action('ChevronRight','다음 달','shift','1','mini')+'</div><div class="meetGrid">'+grid+'</div>')
 const planned=prep.filter(r=>selected?dateOf(r.payload)===selected:dateOf(r.payload).startsWith(month))
 const extra=(planned.length?'<h3 class="prepLabel">준비 일정</h3>'+checklist(planned):'')
 const list=panel('<div class="bar sect"><h3>'+(selected?dateKR(selected):(filter==='준비'?m+'월 준비':'예정된 일정'))+' '+pill(cards.length+planned.length+'건')+'</h3>'+(selected?'<button data-clear-day>전체 보기</button>':'')+'</div>'+(meetupList(cards)+extra||empty(selected?'이날은 일정이 없어요.':'예정된 일정이 없어요.'))+(selected?add(filter==='준비'?'task':'meeting'):''))
 const finished=panel('<details id="finished"><summary>완료한 일정 · '+done.length+'건</summary>'+(meetupList(done)||empty('완료한 일정이 여기에 모여요.'))+'</details>')
 return head('결혼 캘린더','날짜를 눌러 일정을 확인하거나 추가하세요.',add(filter==='준비'?'task':'meeting'))+tabs+'<div class="meetLayout">'+cal+'<div>'+list+(selected||filter==='준비'?'':finished)+'</div></div>'

}

function page(){
 if(tab==='home')return overview()
 if(tab==='meeting')return meetupPanel()
 if(tab==='archive')return head('휴지통','보관한 항목을 다시 가져올 수 있어요.')+panel(items.filter(r=>r.archived).map(r=>'<div class="item"><div>'+(r.kind==='meeting'?hostBadge(r.payload.host)+' ':'')+esc(nameOf(r))+' · '+typeName[r.kind]+'</div>'+btn('복원','restore',r.id)+'</div>').join('')||empty('보관한 항목이 없어요.'))
 const list=all(tab),distinct=k=>[...new Set(list.map(r=>r.payload[k]).filter(Boolean))]
 if(tab==='task')return taskPage()

 const result='<div id="results">'+content()+'</div>'
 if(tab==='budget'){
  const b=list.filter(r=>!r.payload.meal),meal=list.find(r=>r.payload.meal),p=meal.payload,unit=p.quote-p.discount,price=unit*p.quantity
  return head('결혼 예산','최종 금액과 잔금은 각 열에 입력한 값만 합산해요.',add('budget'))+
   metrics([['식대 제외',won(sum(b,'total')),'금액 미입력 '+b.filter(r=>r.payload.total==null).length+'건'],['잔금',won(sum(b,'balance')),'명시된 잔금 합계'],['예상 식대',won(price),won(unit)+' × '+p.quantity+'명'],['식대 포함',won(sum(b,'total')+price),'별도 예산 제외']])+
   panel('<div class="bar"><div><h3>예식 식대</h3><small>'+esc(p.company)+' · 인당 '+won(p.quote)+' − 할인 '+won(p.discount)+'</small></div>'+btn('인원·단가 수정','id',meal.id,'ghost')+'</div>')+
   budgetChart(b)+head('항목별 내역','항목을 눌러 계약과 결제 내역을 수정하세요.')+filters(choose('filter','전체 분류',distinct('category'),filter)+choose('status','전체 금액',['잔금 있음','최종금액 미입력'],status))+panel(result)+head('별도 관리','위 합계에 포함되지 않아요.',add('other'))+panel(all('other').map(r=>'<div class="item"><div>'+esc(nameOf(r))+'<small>'+esc(r.payload.memo)+'</small></div>'+btn(won(r.payload.total)+' · 수정','id',r.id)+'</div>').join(''))
 }
 if(tab==='guest'||tab==='gift'){
  const guest=tab==='guest',by=s=>list.filter(r=>r.payload.side===s)
  return head(guest?'하객 명단':'축의금',guest?'참석 상태를 눌러 변경하세요. 미입력 인원은 합계에서 제외해요.':'받은 금액과 감사 인사 여부를 기록하세요.',add(tab))+
   metrics([...side.map(s=>[s+'측',guest?sum(by(s),'count')+'명':won(sum(by(s),'amount')),by(s).length+'건']),['전체',guest?sum(list,'count')+'명':won(sum(list,'amount')),list.length+'건'],guest?['인원 미입력',list.filter(r=>r.payload.count==null).length+'건','0명과 구분해요.']:['감사 인사',list.filter(r=>r.payload.thanks).length+'건','전달 완료']])+
   filters(choose('filter','양가 전체',side,filter)+choose('group','모든 관계',distinct('group'),group)+(guest?choose('status','전체 상태',[...states,'인원 미입력'],status):''))+panel(result)
 }
 const providers=all('vendor'),props=all('prop')
 return head('웨딩 촬영 소품',props.filter(r=>r.payload.done).length+' / '+props.length+'개 준비 완료',add('prop'))+panel(checklist(props))+
 head('스냅 업체 비교','업체명을 누르면 상세 정보를 수정할 수 있어요.',add('vendor'))+
 '<div class="scroll panel"><table class="compare"><tbody><tr><th>업체</th>'+providers.map(r=>'<td>'+btn(nameOf(r)+' ✎','id',r.id)+'</td>').join('')+'</tr>'+
 schemas.vendor.split(' ').slice(1).map(f=>{const [k,label]=f.split(':');return '<tr><th>'+label+'</th>'+providers.map(r=>'<td>'+esc(r.payload[k]||'—')+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div>'
}

function formField(f,p){
 if(f.startsWith('host:'))return '<fieldset class="wide hosts"><legend>누구 일정인가요?</legend>'+hosts.map(h=>'<label><input required type="radio" name="host" value="'+h+'" '+(p.host===h?'checked':'')+'>'+hostBadge(h)+'</label>').join('')+'</fieldset>'
 let [k,label,t]=f.split(':'),v=p[k]??''
 if(k==='date'&&p.offset!=null)v=dateOf(p)
 const fld=' name="'+k+'" '+(['name','side','amount','quantity'].includes(k)||p.sheet&&['date','time'].includes(k)?'required':'')
 let input=t==='s'?'<select '+fld+'>'+choices[k].map(x=>'<option '+(v===x?'selected':'')+'>'+x+'</option>').join('')+'</select>':
 t==='m'?'<textarea maxlength="2500" '+fld+'>'+esc(v)+'</textarea>':
 t==='c'?'<input type="checkbox" '+fld+(v?' checked':'')+'>':
 '<input '+fld+' type="'+({n:'number',h:'number',t:'time',d:'date'}[t]||'text')+'" '+(['n','h'].includes(t)?'min="0" step="'+(t==='h'?'0.5':'1')+'"':'maxlength="350"')+' value="'+esc(v)+'">'
 return '<label class="'+(t==='m'?'wide':'')+'">'+label+input+'</label>'
}
function editor(kind,r){
 const p=r?.payload||((kind==='meeting'||kind==='task')&&selected?{date:selected}:{}),schema=p.meal?'name:항목 company:업체 quantity:기준인원:n quote:인당견적:n discount:인당할인:n memo:메모:m':schemas[kind]
 if(!r&&kind==='meeting'&&filter==='기타 일정')p.category='기타'
 const fields=schema.split(' ')
 modal.innerHTML='<form><div class="bar"><h2>'+typeName[kind]+(r?' 수정':' 추가')+'</h2><button type="button" data-close>닫기</button></div><div class="fields">'+fields.map(f=>formField(f,p)).join('')+'</div><output></output><div class="bar foot">'+(r&&!p.meal&&kind!=='settings'?'<button type="button" class="danger" id="archive">휴지통으로</button>':'<span></span>')+'<button class="solid">저장</button></div></form>'
 if(kind==='guest')modal.querySelector('[name=name]').required=false
 if(kind==='budget'&&!p.meal){
 const calc=document.createElement('div');calc.className='calc wide';const grid=modal.querySelector('.fields')
 grid.querySelector('[name=total]').closest('label').after(calc)
 function update(){
 const money=k=>grid.querySelector('[name='+k+']').value
 const amount=money('quote')-money('discount')
 calc.textContent='견적 − 할인  '+(money('quote')?won(amount):'—')
 if(money('quote')&&amount>=0&&money('total')===''){
 const b=document.createElement('button');b.type='button';b.textContent='최종 금액에 적용'
 b.onclick=()=>{grid.querySelector('[name=total]').value=amount;update()};calc.append(b)
 }}
 grid.addEventListener('input',update);update()
 }
 if(kind==='meeting'){modal.querySelector('[name=date]').required=true;modal.querySelector('[name=name]').placeholder='예: 사진 셀렉, 대학 동기 모임'}
 modal.showModal()
 if($('#archive'))$('#archive').onclick=()=>save(r,kind,p,true)
 modal.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  let data=new FormData(e.target),next={...p}
  for(const f of fields){
   const [k,,t]=f.split(':'),v=String(data.get(k)||'').trim()
   next[k]=t==='c'?data.has(k):t==='n'||t==='h'?v===''?null:Number(v):v
  }
  if(!next.name&&!(kind==='guest'&&next.affiliation)){$('output').textContent='이름 또는 항목을 입력해 주세요.';return}
  if(p.meal)next.memo=next.quantity+'명 기준'
  if(p.meal&&(next.quote==null||next.discount>next.quote)){$('output').textContent='단가와 할인액을 확인해 주세요.';return}
  if(p.offset!=null&&next.date!==dateOf(p)){delete next.offset;delete next.source}
  if(kind==='guest'&&next.status==='불참')next.count=0
  if(kind==='guest'&&next.status==='확정'&&!next.count){$('output').textContent='참석 인원을 입력해 주세요.';return}
  save(r,kind,next,false)
 }
}
let saving=false
async function save(r,kind,payload,archived){
 if(saving)return
 saving=true
 try{
 const q=db.from('wedding_items')
 const {data,error}=await (r?q.update({payload,archived}).eq('id',r.id).eq('revision',r.revision):q.insert({id:crypto.randomUUID(),kind,payload})).select().maybeSingle()
 if(error)throw error
 if(!data){modal.close();await refresh();toast('다른 기기에서 먼저 수정했어요. 최신 내용을 다시 확인해 주세요.');return}
 if(kind==='meeting'&&tab==='meeting'&&!archived&&(!r||r.payload.date!==payload.date)){
  month=payload.date.slice(0,7);if(selected)selected=payload.date
 }
 fetchId++;items=items.filter(x=>x.id!==data.id).concat(data)
 if(kind==='meeting'&&tab==='meeting'&&!archived&&(!r||r.payload.category!==payload.category))filter=''
 if(modal.open)modal.close()
 render();toast(archived?'휴지통으로 옮겼어요.':kind==='meeting'&&payload.done?'완료한 일정으로 옮겼어요.':'저장했어요.')
 }catch(e){const msg='저장하지 못했어요. 연결 상태와 로그인 정보를 확인해 주세요.';if(modal.open&&$('output'))$('output').textContent=msg;else{if(modal.open)modal.close();toast(msg)}}
 finally{saving=false}
}
async function refresh(){
 if(!user)return
 const fid=++fetchId,rows=[]
 for(let i=0;;i+=600){
 const {data,error}=await db.from('wedding_items').select('*').order('id').range(i,i+599)
 if(error)throw error
 rows.push(...data);if(data.length<600)break
 }
 if(!user||fid!==fetchId)return
 if(!rows.some(r=>r.kind==='settings'))throw Error()
 if(items.length&&items.length===rows.length&&rows.every((r,i)=>items[i].id===r.id&&items[i].revision===r.revision))return;items=rows;render()
}

function login(){
 modal.innerHTML='<form><div class="bar"><h2>둘만의 플래너</h2><button data-close type="button">닫기</button></div><p>여행 플래너에 등록한 계정으로 로그인하세요.</p><div class="fields"><label class="wide">이메일<input name="email" autocomplete="username" type="email" required></label><label class="wide">비밀번호<input name="password" type="password" autocomplete="current-password" required></label></div><output></output><button class="solid">로그인</button></form>'
 modal.showModal()
 modal.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const f=e.target
 f.querySelector('.solid').disabled=true
 const {error}=await db.auth.signInWithPassword({email:f.elements.email.value.trim(),password:f.elements.password.value})
 if(error){$('output').textContent='계정이나 비밀번호를 확인해 주세요.';f.querySelector('.solid').disabled=false;return}
 modal.close();modal.replaceChildren();await init()
 }
}
async function init(){
 try{
 const {data}=await db.auth.getUser()
 if(!data.user){landing();return}
 const member=await db.rpc('planner_member')
 if(member.data!==true){landing('접근 권한을 확인할 수 없어요.');return}
 user=data.user
 navigate()
 await refresh()
 let delayed
 channel=db.channel('wedding-items').on('postgres_changes',{schema:'public',table:'wedding_items',event:'*'},()=>{
 clearTimeout(delayed);delayed=setTimeout(()=>refresh().catch(()=>toast('새로고침이 필요해요.')),400)
 }).subscribe(state=>{
 connected=state==='SUBSCRIBED'
 if($('#sync'))$('#sync').textContent=connected?'실시간 연결':'다시 연결 중'
 if(connected)refresh().catch(()=>toast('연결을 확인해 주세요.'))
 })
 }catch{user=null;items=[];landing('불러오지 못했어요. 페이지를 새로고침해 주세요.')}
}
db.auth.onAuthStateChange((event,session)=>{
 if(user&&user.id!==session?.user?.id){
  user=null;items=[];if(modal.open)modal.close();modal.replaceChildren();landing();if(channel)void db.removeChannel(channel)
 }
})
document.addEventListener('click',async e=>{
 const el=e.target.closest('button,[data-id]');if(!el)return
 const a=el.dataset
 if(viewClick(a,el))return
 if('close'in a){modal.close();return}
 if('login'in a){if(a.login)history.replaceState(null,'','#'+a.login);login();return}
 if('logout'in a){await db.auth.signOut({scope:'local'});location.replace('./');return}
 if(!user)return
 if(a.add){editor(a.add);return}
 const r=items.find(x=>x.id===(a.id||a.check||a.restore))
 if(!r)return
 if(a.id){if(modal.open)modal.close();editor(r.kind,r)}
 if(a.check)await save(r,r.kind,{...r.payload,done:!r.payload.done},false)
 if(a.restore)await save(r,r.kind,r.payload,false)
})
main.addEventListener('input',e=>{if(e.target.id==='query'){search=e.target.value;limit=50;$('#results').innerHTML=content()}})
main.addEventListener('change',e=>{
 const k=e.target.dataset.filter
 if(!k)return;limit=50
 if(k==='filter')filter=e.target.value
 if(k==='status')status=e.target.value
 if(k==='group')group=e.target.value
 $('#results').innerHTML=content()
})
window.addEventListener('hashchange',navigate)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('pagehide',()=>document.documentElement.style.visibility='hidden')
window.addEventListener('focus',()=>{if(user)refresh().catch(()=>toast('연결 상태를 확인해 주세요.'))})
init()
