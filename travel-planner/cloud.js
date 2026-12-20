const db=window.supabase.createClient('https://kqoaqrtdfcpslhbsbnmo.supabase.co','sb_publishable_hqAEJ-N6z8qoDwal_x2JWw_RMBovBWY',{auth:{detectSessionInUrl:false,storageKey:'planner-auth-v1'}})
const home='together.html'
const signin='login.html'

const requested=new URLSearchParams(location.search).get('edit')||''
const intent=/^(new|d[1-9]|d1[0-3]|prep|check|money|expense)$/.test(requested)?requested:''
const target=intent==='new'?home+'?edit=new':intent?'shared-trip.html?edit='+intent:home
const leave=(login=false)=>{
 document.documentElement.style.visibility='hidden'
 const viewing=location.pathname.endsWith('/shared-trip.html')
 location.replace(login?signin+'?edit='+intent:viewing?'trip.html':'index.html')
}
async function requireMember(){
 const {data:{user}}=await db.auth.getUser()
 if(!user){leave(Boolean(intent));return}
 const {data,error}=await db.rpc('planner_member')
 if(error)throw error
 if(!data){await db.auth.signOut({scope:'local'});leave();return}
 db.auth.onAuthStateChange((event,session)=>{if(!session||session.user.id!==user.id)leave()})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 window.addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden'})
 return user
}
function fail(){
 document.body.className=''
 document.body.innerHTML='<main style="margin:60px auto;max-width:420px;padding:20px"><h2>공유 일정을 불러오지 못했어요</h2><p>인터넷 연결과 로그인 상태를 확인해 주세요.</p><a href="login.html">다시 로그인</a> · <a href="index.html">공개 일정</a></main>'
}
if(document.querySelector('#signin')){
 const form=document.querySelector('#signin'),out=form.querySelector('output')
 const code=new URLSearchParams(location.hash.slice(1)).get('start')
 history.replaceState(null,'',location.pathname+location.search)
 if(code){
  document.querySelector('h1').textContent='첫 비밀번호 설정'
  form.querySelector('button').textContent='설정하고 시작하기'
  form.querySelector('small').textContent='등록한 이메일과 새 비밀번호를 입력해 주세요. 이 링크는 비밀번호를 설정한 후 만료됩니다.'
  form.elements.secret.autocomplete='new-password'
  form.elements.secret.minLength=12
  form.elements.secret.placeholder='새 비밀번호 12자 이상'
  form.elements.again.parentElement.hidden=false
  form.elements.again.required=true
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const password=form.elements.secret.value
  if(code&&password!==form.elements.again.value){out.textContent='두 비밀번호가 일치하지 않아요.';return}
  form.querySelector('button').disabled=true;out.textContent='확인 중…'
  try{
   const {error}=await db.auth.signInWithPassword({email:form.elements.email.value.trim(),password:code||password})
   if(error)throw error
   if(code){
    const result=await db.auth.updateUser({password})
    if(result.error){await db.auth.signOut({scope:'local'});out.textContent='다른 비밀번호를 사용해 주세요.';return}
   }
   const res=await db.rpc('planner_member')
   if(res.data!==true){await db.auth.signOut({scope:'local'});throw Error()}
   location.replace(target)
  }catch{out.textContent=code?'이메일을 확인해 주세요. 이미 설정했다면 일반 로그인을 이용하세요.':'이메일과 비밀번호 또는 연결 상태를 확인해 주세요.'}
  finally{form.querySelector('button').disabled=false}
 }
}
