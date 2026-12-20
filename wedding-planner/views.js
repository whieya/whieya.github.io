
const glyph=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyphs[name].map(([tag,o])=>`<${tag} ${Object.entries(o).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
const icons={home:'House',task:'ListChecks',budget:'Wallet',guest:'Users',meeting:'CalendarHeart',gift:'Gift',photo:'Camera',archive:'Trash2'}
let month='',selected='',calendar=false,limit=50
const dateKR=(s,full=false)=>new Date(s+'T12:00+09:00').toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',...(full?{year:'numeric'}:{}),month:'long',day:'numeric',weekday:full?'long':'short'})
const daysLeft=s=>Math.round((Date.parse(s)-Date.parse(today()))/86400000)
const dday=n=>n===0?'D-DAY':n>0?'D−'+n:'D+'+(-n)
const action=(icon,label,key,v='',css='')=>`<button type="button" class="act ${css}" data-${key}="${esc(v)}" aria-label="${esc(label)}" title="${esc(label)}">${glyph(icon)}<span>${esc(label)}</span></button>`
const add=k=>action('Plus',({meeting:'일정 추가',task:'할 일 추가',budget:'예산 추가',guest:'하객 추가',gift:'축의금 기록',other:'항목 추가',prop:'소품 추가',vendor:'업체 추가'})[k],'add',k,'solid')
function themeButton(){let dark=document.documentElement.classList.contains('dark');return action(dark?'Sun':'Moon',dark?'라이트 모드':'다크 모드','theme','','mini')}
document.documentElement.classList.toggle('dark',localStorage.getItem('wed-theme')==='dark')
function layout(){
 const signed=!!user&&items.length>0
 document.body.classList.toggle('signed',signed)
 tools.innerHTML=themeButton()+(signed?`<small id="sync">${connected?'실시간 연결':'연결 확인 중'}</small>`+action('LogOut','로그아웃','logout','','mini'):btn('로그인','login','','solid'))
 if(!signed){$('#rail').innerHTML=$('#dock').innerHTML='';return}
 const s=settings()
 const counts={task:tasks().filter(r=>!r.payload.done).length,meeting:meetings().length,guest:sum(all('guest'),'count')+'명'}
 const entry=k=>`<a class="nlink ${k===tab?'active':''}" href="#${k}" ${k===tab?'aria-current="page"':''}>${glyph(icons[k])}<span>${nav[k]}</span>${counts[k]?`<small>${counts[k]}</small>`:''}</a>`
 $('#rail').innerHTML=`<a class="brand" href="#home"><img src="rings.svg" width="33" alt="">Wedding Planner</a><div class="railDate">${esc(s.date.replaceAll('-','.'))}<b>${dday(daysLeft(s.date))}</b></div><nav>${Object.keys(nav).map(entry).join('')}</nav><div class="bottomTools">${extras()}</div>`
 $('#dock').innerHTML=['home','task','budget','guest','meeting'].map(entry).join('')+action('Menu','더보기','menu','','dockMore')
}
function extras(){return action('Settings','예식 정보','id',all('settings')[0].id)+`<a class="act" href="../travel-planner/">${glyph('Plane')}여행 플래너${glyph('ArrowUpRight',14)}</a>`+action('LogOut','로그아웃','logout')}
function showMenu(){
 modal.innerHTML=`<div class="bar"><h2>더보기</h2><button data-close>닫기</button></div><div class="menuList">${['gift','photo','archive'].map(k=>`<a class="nlink" href="#${k}" data-nav="${k}">${glyph(icons[k])}${nav[k]}${glyph('ChevronRight',16)}</a>`).join('')}${extras()}</div>`
 modal.showModal()
}
const metric=(k,label,value,hint)=>`<a href="#${k}" class="metric"><div class="bar"><span class="row">${glyph(icons[k],18)}${label}</span>${glyph('ChevronRight',15)}</div><strong>${esc(value)}</strong><small>${esc(hint)}</small></a>`
const block=(title,k,body)=>panel(`<div class="bar sect"><h3 class="row">${glyph(icons[k],20)}${title}</h3><a class="row moreLink" href="#${k}">전체 보기 ${glyph('ChevronRight',15)}</a></div>`+body)
function overview(){
 const s=settings(),ts=tasks(),n=ts.filter(r=>r.payload.done).length,g=all('guest'),b=all('budget').filter(r=>!r.payload.meal),pending=meetings(),rem=sum(b,'balance')
 const unpaid=b.filter(r=>r.payload.balance>0).sort((a,b)=>b.payload.balance-a.payload.balance)
 const pie=side.map(k=>sum(g.filter(r=>r.payload.side===k),'count')),share=pie[0]*100/(pie[0]+pie[1]||1)
 return `<div class="hero privateHero"><div><small>OUR WEDDING</small><h1>${dateKR(s.date,true)}</h1><div class="facts"><span>${glyph('Clock',17)}${esc(s.time)}</span><span>${glyph('MapPin',17)}${esc(s.name)}</span></div></div><div class="dateStamp"><strong>${dday(daysLeft(s.date))}</strong>${action('Pencil','예식 정보','id',all('settings')[0].id)}</div></div>
 <div class="quick">${['task','meeting','guest','budget'].map(add).join('')}</div>
 <div class="metrics">${metric('task','준비 진척도',Math.round(100*n/(ts.length||1))+'%',n+' / '+ts.length+'개 완료')+metric('budget','식대 제외 예산',won(sum(b,'total')),'남은 잔금 '+won(rem))+metric('guest','예상 하객',sum(g,'count')+'명','인원 미입력 '+g.filter(r=>r.payload.count==null).length+'건')+metric('meeting','예정된 일정',pending.length+'건','완료한 일정 '+meetings(true).length+'건')}</div>
 <div class="cols"><div>${block('다가오는 준비 일정','task',`<progress value="${n}" max="${ts.length||1}"></progress>`+checklist(ts.filter(r=>!r.payload.done).slice(0,5)))+
 block('다가오는 약속','meeting',pending.length?meetupList(pending.slice(0,3)):`<div class="vacant">예정된 일정가 없어요.${add('meeting')}</div>`)}</div><div>${
 block('남은 결제','budget',unpaid.slice(0,4).map(r=>`<button class="payrow" data-id="${r.id}"><span>${esc(nameOf(r))}</span><b>${won(r.payload.balance)}</b></button>`).join('')||empty('남은 잔금이 없어요.'))+
 block('양가 예상 인원','guest',`<div class="gauge"><div class="donut" style="--share:${share}%"><b>${sum(g,'count')}명</b></div><div>${side.map((s,i)=>`<div class="bar"><span>${s}측</span><b>${pie[i]}명</b></div>`).join('')}</div></div>`)}
 <a class="sheetLink" target="_blank" rel="noreferrer" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(s.sheet)}/edit">${glyph('NotebookPen')}원본 시트 열기 ${glyph('ArrowUpRight',16)}</a><small class="caption">수정 내용은 플래너에만 저장돼요.</small></div></div>`
}
function render(){
 if(!user||!items.length)return
 const keep=$('#finished')?.open,details=$('.breakdown')?.open,focus=document.activeElement?.id,caret=focus==='query'?$('#query').selectionStart:0
 const scroll=$('#results .scroll')?.scrollLeft||0,y=window.scrollY
 layout()
 main.innerHTML=`<div class="pageTop"><b>${nav[tab]}</b><div>${glyph('CalendarHeart',16)}${dateKR(settings().date)}${pill(dday(daysLeft(settings().date)))}</div></div>`+page()
 if(keep&&$('#finished'))$('#finished').open=true
 if(details&&$('.breakdown'))$('.breakdown').open=true
 if($('#results .scroll'))$('#results .scroll').scrollLeft=scroll
 if(focus==='query'&&$('#query')){$('#query').focus({preventScroll:true});$('#query').setSelectionRange(caret,caret)}
 window.scrollTo(0,y)
}
function navigate(){
 if(modal.open)modal.close()
 let k=location.hash.slice(1);tab=Object.hasOwn(nav,k)?k:'home';search=filter=status=group=selected='';limit=50;calendar=false;if(tab==='meeting')month=(meetings().find(r=>r.payload.date>=today())?.payload.date||today()).slice(0,7);render();window.scrollTo(0,0)
}


function landing(message=''){
 layout()
 const milestones=[['120일 전','양가 하객 명단 정리'],['90일 전','청첩장 문구와 인쇄 수량 확인'],['60일 전','참석 여부 확인'],['45일 전','사회자와 본식 순서 조율'],['30일 전','업체 잔금과 결제일 확인'],['14일 전','보증인원 확정 기한 확인'],['7일 전','의상·부케·반지와 당일 동선 확인'],['전날','준비물 최종 점검']]
 const list=[['guest','양가 명단과 참석 여부'],['meeting','청모와 결혼 일정'],['budget','계약금과 남은 결제'],['gift','축의금과 감사 인사'],['photo','촬영 소품과 스냅 업체']]
 main.innerHTML=`<div class="welcome"><div class="hero"><small>OUR WEDDING</small><h1>우리의 결혼 준비</h1><p>첫 준비부터 예식 당일까지, 둘이 함께.</p>${action('LockKeyhole','둘만의 플래너 열기','login')}</div><div class="gateBar">${glyph('LockKeyhole',16)}여행 플래너와 같은 계정으로 로그인하세요.<a href="../travel-planner/">여행 플래너 ↗</a></div></div>
 <div class="cols welcomeCols">${panel(`<div class="bar sect"><h3 class="row">${glyph('CalendarDays')}예식 전 체크리스트</h3>${pill('추천 일정')}</div>`+milestones.map(([d,t])=>`<button class="planLink" data-login="task"><span>${d}</span><b>${t}</b>${glyph('ChevronRight',16)}</button>`).join(''))+
 panel(`<div class="bar sect"><h3>바로 가기</h3>${glyph('LockKeyhole',16)}</div>`+list.map(([k,t])=>`<button class="launch" data-login="${k}"><i>${glyph(icons[k],21)}</i><div><b>${nav[k]}</b><small>${t}</small></div>${glyph('ChevronRight',16)}</button>`).join(''))}</div>`
 if(message)toast(message)
}
function monthView(){
 const [year,m]=month.split('-').map(Number),off=new Date(Date.UTC(year,m-1,1)).getUTCDay(),days=new Date(Date.UTC(year,m,0)).getUTCDate()
 const data=[...tasks(),...all('meeting')]
 const pick=data.filter(r=>selected?dateOf(r.payload)===selected:dateOf(r.payload).startsWith(month))
 const hasWedding=settings().date.startsWith(month)
 const cal=`<div class="bar calTop">${action('ChevronLeft','이전 달','shift','-1','mini')}<h3>${year}년 ${m}월</h3>${action('ChevronRight','다음 달','shift','1','mini')}</div><div class="month">${[...'일월화수목금토'].map(d=>`<small>${d}</small>`).join('')+'<span></span>'.repeat(off)+Array.from({length:days},(_,i)=>{
 const ds=month+'-'+String(i+1).padStart(2,'0'),rows=data.filter(r=>dateOf(r.payload)===ds)
 return `<button class="${selected===ds?'picked':ds===today()?'today':''}" data-pick="${ds}">${i+1}<div>${rows.some(r=>r.kind==='task')?'<i></i>':''}${rows.some(r=>r.kind==='meeting')?'<i class="rose"></i>':''}${settings().date===ds?'♥':''}</div></button>`
 }).join('')}</div><div class="legend"><i></i>준비 일정 <i class="rose"></i>결혼 일정 <span>♥ 예식</span></div>`
 return '<div class="cols calCols">'+panel(cal)+panel(`<div class="bar sect"><h3>${selected?dateKR(selected):m+'월 일정'}</h3>${add('task')}</div>`+(hasWedding&&(!selected||selected===settings().date)?`<div class="note">♥ ${dateKR(settings().date)} · ${esc(settings().name)}</div>`:'')+(pick.length?pick.sort((a,b)=>dateOf(a.payload).localeCompare(dateOf(b.payload))).map(r=>r.kind==='meeting'?meetupList([r]):checklist([r])).join(''):empty('준비 일정과 약속이 없어요.'))+add('meeting'))+'</div>'
}
function taskPage(){
 const ts=tasks(),done=ts.filter(r=>r.payload.done).length
 return head('준비 일정',done+' / '+ts.length+'개 완료 · 추천 날짜는 예식일에 맞춰 바뀌어요.',add('task'))+
 `<div class="segments">${action('List','목록','mode','list',!calendar?'on':'')+action('CalendarDays','달력','mode','cal',calendar?'on':'')}</div>`+
 (calendar?monthView():filters(choose('filter','전체 상태',['진행 중','완료'],filter))+'<div id="results">'+content()+'</div>')
}
function taskGroups(rows){
 const groups=Object.create(null)
 for(let r of rows){let d=dateOf(r.payload),k=d?d.slice(0,7).replace('-','년 ')+'월':'날짜 미정'
 ;(groups[k]??=[]).push(r)}
 return Object.entries(groups).map(([k,a])=>panel(`<div class="bar sect"><h3>${k}</h3>${pill(a.filter(r=>r.payload.done).length+' / '+a.length)}</div>`+checklist(a))).join('')||empty('해당하는 일정이 없어요.')
}
function tr(r,cells){
 const labels={budget:['항목','분류','업체','최종 금액','계약금','중도금','잔금','결제자'],guest:['이름','구분','관계','소속','인원','참석','청첩장','메모'],gift:['이름','구분','관계','금액','전달 방식','감사 인사','메모']}[r.kind]
 const p=r.payload
 return `<tr data-id="${r.id}">${cells.map((v,i)=>{
 const field=i===0?btn(v,'id',r.id):r.kind==='gift'&&i===5?btn(p.thanks?'✓ 완료':'인사 완료','thanks',r.id,'inlineState '+(p.thanks?'yes':'')):r.kind==='guest'&&i===5?`<button class="inlineState ${p.status==='확정'?'yes':''}" data-toggle="${r.id}" aria-label="${esc(nameOf(r))} 참석 상태">${esc(p.status||'미정')} ▾</button>`:esc(v)
 return `<td data-col="${labels[i]}" class="${(v==null||v===''||v==='—')&&!(r.kind==='guest'&&i===5)?'blank ':''}${String(v).startsWith('₩')?'num':''}">${field}</td>`
 }).join('')}</tr>`
}
function quickStatus(r){
 const p=r.payload
 modal.innerHTML=`<div class="bar"><h2>${esc(nameOf(r))}</h2><button data-close>닫기</button></div><p>참석 여부와 인원을 함께 변경해요.</p><div class="menuList">${states.map((s,i)=>btn(s+(i===1?' · '+(p.count||1)+'명':i===2?' · 0명':''),'set',i)).join('')}</div>`
 modal.showModal()
 modal.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{const s=states[+b.dataset.set];save(r,'guest',{...p,status:s,count:s==='불참'?0:s==='확정'&&!p.count?1:p.count},false)})
}
function budgetChart(b){
 const totals=Object.create(null)
 for(let {payload:p} of b)if(p.total>0)totals[p.category]=(totals[p.category]||0)+p.total
 const top=Object.entries(totals).sort((a,b)=>b[1]-a[1]).slice(0,5)
 return `<details class="breakdown"><summary>항목별 비용 상위 5개</summary>${top.map(([label,value])=>`<div class="bar"><span>${esc(label)}</span><progress value="${value}" max="${top[0][1]}"></progress><b>${won(value)}</b></div>`).join('')}</details>`
}
function viewClick(a,el){
 if('theme'in a){const d=document.documentElement.classList.toggle('dark');localStorage.setItem('wed-theme',d?'dark':'light');el.outerHTML=themeButton();return true}
 if('menu'in a){showMenu();return true}
 if('thanks'in a){const r=items.find(x=>x.id===a.thanks);if(r)void save(r,r.kind,{...r.payload,thanks:!r.payload.thanks},false);return true}
 if('toggle'in a){quickStatus(items.find(r=>r.id===a.toggle));return true}
 if('more'in a){limit+=50;$('#results').innerHTML=content();return true}
 if(a.mode){calendar=a.mode==='cal';if(calendar&&!selected){const first=tasks().concat(meetings()).filter(r=>!r.payload.done&&dateOf(r.payload)>=today()).sort((a,b)=>dateOf(a.payload).localeCompare(dateOf(b.payload)))[0];month=first?dateOf(first.payload).slice(0,7):today().slice(0,7)}render();return true}
 if(a.shift){let [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m-1+Number(a.shift),1)).toISOString().slice(0,7);selected='';render();return true}
 if('agenda'in a){filter=a.agenda;selected='';render();return true}
 if('clearDay'in a){selected='';render();return true}
 if(a.pick){selected=a.pick===selected?'':a.pick;render();return true}
}

