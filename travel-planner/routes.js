(()=>{
'use strict'
if(document.documentElement.dataset.artifactType)return
const places={
 icn:['인천공항 T2','인천국제공항 제2여객터미널, 대한민국'],
 cdg:['샤를 드골 T2E','Terminal 2E, Aéroport Paris Charles de Gaulle, Roissy-en-France'],
 rer:['공항 RER B역','Aéroport Charles de Gaulle 2 TGV, 95700 Roissy-en-France, France'],
 nord:['파리 북역','Gare du Nord, 18 Rue de Dunkerque, Paris, France'],
 eiffel:['에펠탑','Tour Eiffel, 5 Avenue Anatole France, Paris'],
 arc:['개선문','Arc de Triomphe, Place Charles de Gaulle, Paris'],
 concorde:['콩코르드 광장','Place de la Concorde, Paris'],
 boat:['바토무슈 선착장','Compagnie des Bateaux Mouches, Port de la Conférence, Paris'],
 garden:['튈르히 정원','Jardin des Tuileries, Paris'],
 lazare:['생라자르역','Gare Saint-Lazare, Paris'],
 magenta:['마젠타역','Gare de Magenta, Paris'],
 est:['파리 동역','Gare de l’Est, Place du 11 Novembre 1918, Paris'],
 stras:['스트라스부르역','Gare de Strasbourg, Place de la Gare, Strasbourg, France'],
 petite:['쁘띠 프랑스','La Petite France, Strasbourg, France'],
 market:['브로이 광장','Place Broglie, Strasbourg, France'],
 cathedral:['스트라스부르 대성당','Cathédrale Notre-Dame-de-Strasbourg, Strasbourg, France'],
 tree:['클레베르 광장','Place Kléber, Strasbourg, France'],
 opera:['가르니에','Palais Garnier, Place de l’Opéra, Paris'],
 laf:['라파예트 백화점','Galeries Lafayette Haussmann, 40 Boulevard Haussmann, Paris'],
 louvre:['루브르 박물관','Pyramide du Louvre, Paris'],
 royal:['팔레 루아얄 정원','Jardin du Palais Royal, Paris'],
 notre:['노트르담','Cathédrale Notre-Dame de Paris, Paris'],
 sacre:['사크레쾨르','Basilique du Sacré-Cœur de Montmartre, Paris'],
 disney:['디즈니랜드','Disneyland Park, Boulevard de Parc, Chessy, France'],
 chessy:['마른라발레역','Gare de Marne-la-Vallée Chessy, France'],
 pancras:['세인트 판크라스역','St Pancras International, London, UK'],
 gallery:['내셔널 갤러리','The National Gallery, Trafalgar Square, London'],
 covent:['코벤트 가든','Covent Garden Market, The Piazza, London'],
 eye:['런던 아이','London Eye, Westminster Bridge Road, London'],
 ben:['빅벤','Big Ben, London, UK'],
 buck:['버킹엄 궁전','Buckingham Palace, London, UK'],
 hyde:['하이드 파크','Hyde Park, London, UK'],
 paul:['세인트폴 대성당',"St Paul's Cathedral, London, UK"],
 tate:['테이트 모던','Tate Modern, Bankside, London'],
 borough:['버러 마켓','Borough Market, Borough High Street, London'],
 tower:['타워 브리지','Tower Bridge, London, UK'],
 soho:['소호','Soho, London, UK'],
 theatre:['손드하임 극장','Sondheim Theatre, Shaftesbury Avenue, London W1D 6BA, UK'],
 lhr:['히드로 T4','Heathrow Terminal 4, Hounslow, UK']
}
// Each key is the stable itinerary row ID, not a position in the visible list.
const routes={
 '1-1':'home icn r','1-3':'icn cdg air','1-4':'cdg rer w','1-5':'rer nord r|nord hotel r',
 '2-1':'hotel eiffel r|metro lazare r|lazare eiffel r','2-3':'eiffel arc w','2-5':'arc concorde w','2-6':'concorde boat w','2-9':'boat garden w','2-10':'garden hotel r|concorde lazare r',
 '3-1':'hotel est r|lazare magenta r|magenta est w','3-2':'est stras r','3-3':'stras petite w','3-5':'petite market w','3-6':'market cathedral w','3-7':'cathedral tree w','3-8':'tree petite w','3-9':'petite stras w','3-10':'stras est r','3-11':'est hotel r|est magenta w|magenta lazare r',
 '4-1':'hotel opera r|lazare opera w|opera laf w','4-2':'laf louvre w|opera louvre w','4-4':'louvre royal w','4-5':'royal notre w','4-6':'notre sacre r','4-7':'notre sacre r','4-8':'sacre hotel r',
 '5-1':'hotel disney r|lazare chessy r|chessy disney w','5-2':'disney hotel r|disney chessy w|chessy lazare r',
 '6-2':'hotel nord r|lazare magenta r|magenta nord w','6-3':'nord pancras r','6-4':'pancras london r',
 '7-1':'london gallery r','7-2':'gallery covent w','7-3':'covent eye w|eye ben w',
 '8-1':'london buck r','8-3':'buck hyde w',
 '9-1':'london paul r','9-2':'paul tate w','9-3':'tate borough w','9-4':'borough tower w',
 '10-1':'london soho r','10-2':'soho theatre w','13-1':'london lhr r|lhr icn air'
}
const elem=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e}
const url=params=>'https://maps.google.com/maps?'+params
const observer=new IntersectionObserver(entries=>{for(const x of entries)if(x.isIntersecting){
 const f=x.target
 if(!f.src)f.src=f.dataset.src
 observer.unobserve(f)
}},{rootMargin:'160px'})
function preview(legs){
 const view=elem('div','route-view'),top=elem('div','rv-head'),stage=elem('div','rv-stage'),buttons=elem('div','rv-options'),foot=elem('div','rv-foot')
 view.append(top,buttons,stage,foot)
 let active=0
 function show(index,override){
  active=index
  const [start,end,method]=legs[index],a=places[start],b=places[end],mode=override||method
  const isAir=method==='air',point=mode==='end'?b:a
  const qs=new URLSearchParams({hl:'ko',output:'embed'})
  if(isAir)qs.set('q',point[1])
  else{qs.set('saddr',a[1]);qs.set('daddr',b[1]);qs.set('dirflg',mode)}
  const link=elem('a','rv-open',isAir?'공항 지도 ↗':'길찾기 ↗')
  link.href=isAir?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(point[1]):'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',origin:a[1],destination:b[1],travelmode:mode==='w'?'walking':'transit'})
  link.target='_blank';link.rel='noopener noreferrer'
  const title=a[0]+' → '+b[0]
  top.replaceChildren(elem('strong','',title),link)
  const frame=elem('iframe','rv-frame')
  frame.title=title+' Google 지도'
  frame.referrerPolicy='no-referrer'
  frame.allowFullscreen=true
  frame.dataset.src=url(qs)
  if(stage.firstChild)observer.unobserve(stage.firstChild)
  stage.replaceChildren(frame);observer.observe(frame)
  buttons.replaceChildren()
  const option=(label,on,act)=>{const el=elem('button','',label);el.type='button';el.setAttribute('aria-pressed',on);el.onclick=act;buttons.append(el)}
  if(legs.length>1)legs.forEach(([s,e,m],i)=>option(m==='air'?'항공':places[e][0]+'까지',i===active,()=>show(i)))
  if(isAir){
   option('출발 공항',mode!=='end',()=>show(index,'air'))
   option('도착 공항',mode==='end',()=>show(index,'end'))
  }else{
   option('도보',mode==='w',()=>show(index,'w'))
   option('대중교통',mode==='r',()=>show(index,'r'))
  }
  foot.replaceChildren(elem('small','',isAir?'항공편은 공항 위치를 표시해요.':'Google 추천 경로 · 시간대에 따라 계획과 다를 수 있어요.'))
  const expand=elem('button','','크게 보기')
  expand.type='button'
  expand.onclick=()=>{
   const dialog=elem('dialog','rv-dialog'),close=elem('button','','닫기 ×')
   close.type='button';close.onclick=()=>dialog.close()
   const large=frame.cloneNode();large.src=frame.dataset.src
   dialog.append(elem('strong','',title),close,large)
   dialog.onclose=()=>dialog.remove()
   document.body.append(dialog);dialog.showModal()
  }
  foot.append(expand)
 }
 show(0)
 return view
}
async function init(){
 if(window.readyForTrip&&!await window.readyForTrip)return
 if(window.TRIP_CONFIG?.tripId!=='europe-2026')return
 if(window.readyForTrip){
  const {data}=await db.from('trip_route_locations').select('stops').eq('trip_id','europe-2026').maybeSingle()
  for(const key of ['home','hotel','metro','london'])if(data?.stops?.[key])places[key]=data.stops[key]
 }
 const main=document.getElementById('tripMain')
 function refresh(){
  if(document.body.matches('.hydrating,.editing'))return
  for(const row of main.querySelectorAll('.timeline-row[data-row-id^="default-"]')){
   const key=row.dataset.rowId.slice(8),def=routes[key],card=row.querySelector('.card')
   if(!def||!card||card.querySelector('.route-view'))continue
   const legs=def.split('|').map(s=>s.split(' ')).filter(([a,b])=>places[a]&&places[b])
   if(legs.length)card.append(preview(legs))
  }
 }
 let queued=false
 const watch=new MutationObserver(()=>{
 if(queued)return
 queued=true;requestAnimationFrame(()=>{queued=false;refresh()})
 })
 watch.observe(main,{childList:true,subtree:true})
 watch.observe(document.body,{attributes:true,attributeFilter:['class']})
 refresh()
}
init().catch(()=>console.warn('이동 경로를 불러올 수 없습니다.'))
})()
