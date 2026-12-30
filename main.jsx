
import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Phone,ArrowRight,Menu,X,Heart,ShieldCheck,Blocks,HandHeart,MapPin,MessageCircle,Sun,Palette} from 'lucide-react'
import '@fontsource-variable/nunito/index.css'
import '@fontsource-variable/baloo-2/index.css'
import '@fontsource-variable/fredoka/index.css'
import './style.css'
import './worlds.css'
import Adventure from './Adventure.jsx'
import {HomeContent,SchoolFooter} from './Home.jsx'

import Wings from './WingsPage.jsx'
import {qrToken,frontendOnly} from './events/api.js'
const Admin=React.lazy(()=>import('./events/Admin.jsx'))
const pages=['Home','About Us','Day Care','Admissions','Contact','Enquire Now']
const themes=['Rainbow','Storybook','Sunshine','Pop','Scrapbook','Ocean','Orbit','Postcard','Mosaic','Parade','Skyride','Express','Firefly','Showtime','Paintbox','Wings']
const address='2/2/5B Nangavalli Main Road Kunjandiyur'
const call='tel:+919791846364'
const map='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address)
const titles=[['Glittering','Play School'],['About our','play school'],['A day of','loving care'],['Day care','admissions'],['Come say','hello!'],['Enquire about','day care']]
const intro=['A safe and caring environment for your little ones to play, learn and grow.','At Glittering Play School in Kunjandiyur, we give little ones a caring place to play, learn and feel at home.','Our focus is day care only. We bring nurturing, learning and loving care together through everyday play.','Looking for day care in 2026–2027? Talk to us about availability, fees and how to enrol.','Call Glittering Play School or find us on Nangavalli Main Road in Kunjandiyur.','Tell us what you’d like to know about admissions for 2026–2027.']
const features=[[ShieldCheck,'Safe Environment','A safe space for little ones to explore.'],[HandHeart,'Nurturing Care','A gentle welcome and a helping hand.'],[Blocks,'Playful Learning','Little discoveries through play.'],[Heart,'Loving Care','Kindness and comfort throughout the day.']]
function Logo(){
 return <a href="#home" className="logo"><svg viewBox="0 0 100 90" width="65" aria-hidden="true">{['#ffb72b','#ff6876','#9768df','#22bdac','#4ea8fc'].map((c,i)=><g key={c} transform={'rotate('+((i-2)*37)+' 50 63)'}><ellipse cx="50" cy="37" rx="14" ry="26" fill={c}/><circle cx="50" cy="26" r="6" fill="white" opacity=".7"/></g>)}<path fill="#294492" stroke="white" strokeWidth="3" d="M32 66Q33 61 39 54A14 14 0 1 1 61 54Q85 85 50 85Q32 85 32 66Z"/><circle cx="45" cy="44" r="2" fill="white"/><circle cx="55" cy="44" r="2" fill="white"/><path fill="gold" d="M44 48h12l-6 6Z"/></svg><span>Glittering<small>Play School</small></span></a>
}
function Form({visit=false}){
 const [draft,set]=useState('')
 return <form onSubmit={e=>{e.preventDefault();const data=new FormData(e.target);set('Hello Glittering Play School! I’m '+data.get('parent').trim()+'. I’m interested in day care for 2026–2027. '+data.get('question').trim())}}>
 {draft?<><h2>Your enquiry</h2><p>{draft}</p><a className="btn" href={'https://wa.me/919791846364?text='+encodeURIComponent(draft)} target="_blank" rel="noopener noreferrer">Open WhatsApp <MessageCircle/></a><button type="button" onClick={()=>set('')}>Edit</button><p>Press Send in WhatsApp to finish.</p></>:null}
 <div hidden={!!draft}><label>Parent or guardian name<input required pattern=".*\S.*" name="parent" maxLength="70" autoComplete="name"/></label><label>Your question<textarea required name="question" rows="4" maxLength="500" defaultValue={visit?"Could we arrange a visit? Please let me know when I can come by.":"Could you please share the timings, fees and available places?"}/></label><button className="btn">Review enquiry <ArrowRight/></button><small>You can send your message through WhatsApp after reviewing it.</small></div></form>
}
function App(){
 const [route,change]=useState(location.hash)
 const [open,toggle]=useState(false)
 const [picker,pick]=useState(false)
 const selected=themes.indexOf(new URLSearchParams(location.search).get('design'))
 const theme=qrToken||selected<0?15:selected
 const links=pages.map(p=>'#'+p.toLowerCase().replace(' ','-'))
 const page=route==="#visit"?5:Math.max(0,links.indexOf(route))
 useEffect(()=>{const go=()=>{change(location.hash);if(theme!==15)window.scrollTo(0,0);toggle(false);pick(false)};window.addEventListener('hashchange',go);return ()=>window.removeEventListener('hashchange',go)},[])
 const enquire=<a href={links[5]} className="btn">Enquire Now <ArrowRight size={20}/></a>
 const phone=<a href={call} className="phone"><Phone size={19}/>9791846364</a>
 const selector=<aside className={picker?"expanded":""}>{picker&&themes.map((t,i)=><a key={t} aria-current={theme===i?'true':undefined} href={'/?design='+t+(theme===15?'':route)}><span className={'preview v'+i}/>{(i+1)+'. '+(['Classroom','Storybook','Garden','Enrolment','Family'][i]||t)}</a>)}<button aria-label="Choose design" onClick={()=>pick(!picker)} aria-expanded={picker}>{picker?<X size={18}/>:<Palette size={18}/>} <span>Designs · {theme+1}/{themes.length}</span></button></aside>
 const nav=<nav className={open?'open':''}>{pages.slice(0,5).map((p,i)=><a key={p} onClick={()=>toggle(false)} href={links[i]} aria-current={page===i?'page':undefined}>{p}</a>)}</nav>
 const badge=<a className="badge" href={links[3]}><Sun size={21} fill="#ffb011"/> Admissions Open 2026–2027</a>
 const title=route==="#visit"?<h1>Request <span>a visit</span></h1>:<h1>{titles[page][0]} <span>{titles[page][1]}</span></h1>
 const care=<strong>Day Care Only <i>•</i> <b lang="ta">பகல்நேர பராமரிப்பு மட்டும்</b></strong>
 const body=<><p>{intro[page]}</p>{page===4&&<a className="location" href={map}><MapPin size={20}/> {address} ↗</a>}</>
 const actions=<div className="actions">{page===5?<button className="btn" onClick={()=>document.querySelector("form input")?.focus()}>Write message <MessageCircle size={17}/></button>:enquire}{phone}</div>
 const scene=<div className="scene" role="img" aria-label={['A flying storybook','A group hug','Building blocks','Walking to school','Calling the school','A letter to school'][page]} style={{backgroundPosition:(page%2?'99.5%':'0.5%')+' '+[.35,50,99.65][Math.floor(page/2)]+'%'}}/>
 const photo=<div className="photo" role="img" aria-label="Caregiver playing with children from the school poster"/>
 const headings=[['Little hands,','big discoveries.'],['A happy place','to grow.'],['Play, laugh,','grow together.'],['Come play','with us!'],['Care that feels','like home.']]
 const heading=page||theme>=5?title:<h1>{headings[theme][0]} <span>{headings[theme][1]}</span></h1>
 const visit=<a className="visit" href="#visit"><MapPin size={19}/>Request a visit</a>
 if(theme===15)return <div className="site theme15 page0"><Wings {...{map,address,Logo,phone,open,toggle,enquire,visit,care}}/>{!qrToken&&selector}</div>
 const mainActions=page?actions:<div className="actions">{enquire}{visit}</div>
 const info=<>{badge}{heading}{care}{body}{mainActions}</>
 const dock=<div className="shortcuts wrap">{[[Blocks,'Explore day care',links[2]],[Heart,'Admissions',links[3]],[MapPin,'Find us',links[4]],[Phone,'9791846364',call]].map(([Icon,label,url])=><a key={url} href={url}><Icon/>{label}<ArrowRight size={18}/></a>)}</div>
 const hero=[
 <section className="cinema"><div className="wrap"><article>{info}</article></div><small>Classroom illustration</small></section>,
 <section className="tale wrap"><div className="picture">{scene}<Buddy n={page}/></div><article>{info}<div className="chapters">{pages.map((label,i)=><a key={i} href={links[i]} aria-label={label} aria-current={page===i?'page':undefined}/>)}</div></article></section>,
 <section className="garden"><div className="land"/><article>{badge}{heading}{care}{page!==0&&body}{mainActions}</article>
 <div className="flutter" aria-hidden="true"><span/><span/></div><div className="flutter second" aria-hidden="true"><span/><span/></div></section>,
 <section className="welcome"><div className="wrap"><article>{badge}{heading}{care}{page!==0&&body}<img src="/kids.png" alt="Children building a tower together"/></article><div className="inbox"><h2>{route==='#visit'?'Request a visit':'Day care enquiry'}</h2><Form visit={route==='#visit'}/>{phone}</div></div></section>,
 <section className="family wrap"><div className="familyTitle">{heading}<div>{badge}{care}</div></div><div className="familyBody">{page?scene:photo}<article><Buddy n={page+1}/>{body}{mainActions}</article></div></section>
 ][theme]
 return <div className={'site theme'+theme+' page'+page}>
 {theme<5&&theme!==2&&<div className="strip"><div className="wrap"><a href={map}><MapPin size={16}/> Kunjandiyur</a><a href={links[2]}>Glittering Play School · Day Care</a>{phone}</div></div>}<header><div className="wrap bar"><Logo/>{nav}{page===5?phone:enquire}<button className="menu" aria-label="Navigation" aria-expanded={open} onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button></div></header>
  <main key={route}>
 {page===0&&theme<5?<>{hero}{theme!==3&&dock}
</>:<World {...{page,theme,links,scene,care,badge,enquire,visit,phone,route}}/>} {page===0?<HomeContent {...{theme,visit,enquire,phone,map,address,Buddy}}/>:page!==5&&<section className="parents wrap"><div><h2>Questions from parents</h2>{visit}</div><div>
 <details><summary>Do you offer preschool classes?</summary><p>Glittering Play School offers day care only for 2026–2027.</p></details>
 <details><summary>What are the hours and fees?</summary><p>Call <a href={call}>9791846364</a> to check timings, fees and availability for your child’s age.</p></details>
 <details><summary>How can I visit?</summary><p>Request a visit and wait for the school to confirm a time. You’ll find us at <a href={map}>{address} ↗</a>.</p></details>
 </div></section>}</main>
 <SchoolFooter {...{theme,Logo,links,pages,address,map,phone,visit,Buddy}}/>
 {selector}
 </div>
}
function Buddy({n}){
 const [jump,play]=useState(false)
 return <button className={'buddy '+(jump?'jump':'')} onClick={()=>{play(true);setTimeout(()=>play(false),710)}} onAnimationEnd={e=>{if(e.animationName==='hop')play(false)}} aria-label="Make the little friend jump">
 <svg viewBox="0 0 120 120" aria-hidden="true">
 <g stroke="#352346" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M41 89l-4 18h-8m47-18 5 18h8M22 65Q7 68 6 49"/><path className="arm" d="M98 63q16 1 15-22"/></g>
 <g fill={['#ffce34','#ff8592','#86d9ce','#ffa23a','#b8a0ff','#ff91d7'][n%6]} stroke="#372743" strokeWidth="3">
 {n%3===0?<path d="M60 4L73 20L95 13L96 35L115 46L103 64L110 83L88 87L78 105L59 95L39 104L31 86L11 82L18 62L6 45L25 35L26 14L47 20Z"/>:n%3===1?<path d="M19 65Q15 43 31 36C5-12 61-4 57 31H64C61-6 113-9 90 37Q107 44 101 72C96 109 20 107 19 65Z"/>:<rect x="19" y="19" width="82" height="80" rx="24" transform="rotate(-9 60 60)"/>}</g>
 <g fill="#372743" className="eyes"><ellipse cx="46" cy="55" rx="5" ry="8"/><ellipse cx="74" cy="55" rx="5" ry="8"/></g>
 <path d="M51 69Q60 82 70 69" stroke="#372743" strokeWidth="4" fill="none" strokeLinecap="round"/><path d="M34 67h6m41 0h6" stroke="#fb635d" strokeWidth="7" strokeLinecap="round"/>
 </svg></button>
}






function Illustration({index,kind='paper'}){
 return <div aria-hidden="true" className={'drawing '+kind} style={{backgroundPosition:[.3,50,99.7][index%3]+'% '+(index<3?.5:99.5)+'%'}}/>
}

const homeLines=[['A sea of','little wonders'],['Little stars,','big smiles'],['Love from','Glittering'],['Ready, set,','play!'],['Join the','happy parade'],['Up, up and','away!'],['All aboard','for play!'],['Little lights,','big dreams.'],['Time to','shine!'],['Make a','colourful mess!']]
const innerLines=[[],['Meet','Glittering'],['Our day','in play'],['Joining','Glittering'],['Let’s get','in touch'],['Ask us','anything']]
const prompts=[
 ['A caring place','Tell us what helps your child feel safe, from a familiar song to a favourite toy.'],
 ['Learning together','Small moments matter. Sharing a block or naming a colour can spark a conversation.'],
 ['Family visits','Come with your questions about settling in, daily routines and the people who will care for your child.']]
const playIdeas=[
 ['Build a tower','Stack blocks together. Count them as you go and let your child decide what comes next.'],
 ['Tell a story','Choose a picture and ask what might happen next. Follow your child’s imagination.'],
 ['Sing a rhyme','Clap along to a familiar song. Pause and leave room for your child to join in.']]
const joining=[
 ['Ask about a place','Share your child’s age and when you’d like care to begin.'],
 ['Plan a visit','Confirm a time with the school and ask about hours, fees and daily routines.'],
 ['Confirm enrolment','Check which documents to bring and agree on a start date with the school.']]

function ParentTools({page,theme,visit,phone,links,route}){
 const [active,select]=useState(0)
 const [checked,tick]=useState([])
 if(page===5)return <Form visit={route==='#visit'}/>
 if(page===4)return <div className="directory"><a href={call}><Phone/>9791846364</a><a href={map}><MapPin/>{address} ↗</a><a href="#visit"><Heart/>Request a visit</a></div>
 if(page===0)return <div className="directory">{[1,2,3,4].map(i=><a key={i} href={links[i]}>{pages[i]} <ArrowRight/></a>)}</div>
 const items=[[],prompts,playIdeas,joining][page]
 return <section className="guide"><h2>{['','What matters to us','Play ideas for little ones','Your enrolment checklist'][page]}</h2>
 {page===3?<>{items.map(([name,desc],i)=><label key={name}><input type="checkbox" checked={checked.includes(i)} onChange={()=>tick(checked.includes(i)?checked.filter(j=>j!==i):[...checked,i])}/><span>{name}<small>{desc}</small></span></label>)}<small>{checked.length} of 3 marked for your reference</small></>:theme%3===0?<div className="tabs"><div>{items.map(([name],i)=><button key={name} aria-pressed={i===active} onClick={()=>select(i)}>{name}</button>)}</div><p key={active}>{items[active][1]}</p></div>:theme%3===1?items.map(([name,desc],i)=><details key={name} open={i===0}><summary>{name}</summary><p>{desc}</p></details>):<div className="ideas">{items.map(([name,desc],i)=><div key={name}><h3>{name}</h3><p>{desc}</p></div>)}</div>}
 </section>
}
function World(props){
 const {theme:t,page:p,links,scene,care,badge,enquire,visit,phone,route}=props
 const lines=route==='#visit'?['Plan a','school visit']:p?innerLines[p]:homeLines[t-5]
 const title=<h1>{lines[0]} <span>{lines[1]}</span></h1>
 const label=<div className="crumb">{p?<><a href="#home">Home</a>　/　{route==='#visit'?'Visit':pages[p]}</>:badge}</div>
 const desc=<div className="summary">{p===0&&care}<p>{route==='#visit'?'Send a request and wait for the school to confirm a time.':intro[p]}</p></div>
 const actions=<div className="actions">{p===5?<><button className="btn" onClick={()=>{
 const target=document.querySelector('.tools form input:not([disabled])')
 const form=document.querySelector('.tools form')
 form.scrollIntoView({block:'center'})
 if(target?.offsetParent)target.focus({preventScroll:true})
 else form.querySelector('a')?.focus()
}}>Write message <MessageCircle size={18}/></button>{phone}</>:p===4?<a className="btn" href={map}>Get directions <MapPin/></a>:enquire}{p!==5&&(p===4?enquire:visit)}</div>
 const copy=<div className="words">{label}{title}{desc}{actions}</div>
 const tools=<div className="tools"><ParentTools {...props}/></div>
 const paper=<Illustration index={p}/>
 const toy=<Illustration index={p} kind="friends"/>
 const buddy=<Buddy n={t+p}/>
 const stars=<div className="glints" aria-hidden="true">✦　✧　✦</div>
 const next=(p+1)%6
 const turn=<div className="paging"><a href={links[(p+5)%6]}>← {pages[(p+5)%6]}</a><a href={links[next]}>{pages[next]} →</a></div>
 const lead=<div className="words">{label}{title}{desc}</div>
 if(t>=10)return <Adventure {...{t,p,copy,tools,label,title,desc,actions,turn}}/>
 const layouts=[
 <><div className="chalk">{copy}<div className="portrait">{toy}{stars}{buddy}</div></div><div className="shelf">{tools}</div></>,
 <><div className="spread"><div>{scene}{turn}</div>{copy}</div>{tools}</>,
 <><div className="meadow"><div className="land"/>{copy}<div className="flutter"><span/><span/></div></div><div className="trail">{paper}{tools}</div></>,
 <><div className="desk"><div>{lead}{toy}{actions}</div>{tools}</div>{turn}</>,
 <><div className="journal">{label}{title}<div className="journalGrid"><div>{paper}{buddy}</div><div>{desc}{actions}{tools}</div></div></div></>,
 <><div className="ocean">{paper}{copy}<div className="foam"/></div><div className="harbour">{buddy}{tools}</div></>,
 <><div className="orbit"><div className="planet">{toy}{buddy}</div>{copy}{stars}</div>{tools}{turn}</>,
 <><div className="letter"><div>{label}{scene}{title}</div><div>{desc}{actions}{tools}</div></div>{turn}</>,
 <><div className="tiles">{lead}{paper}<div className="tileAction">{buddy}{actions}</div>{tools}</div></>,
 <><div className="parade">{label}{title}<div className="band">{toy}<div>{desc}{actions}</div>{paper}</div></div>{tools}<div className="train">{pages.map((name,i)=><a key={name} aria-current={i===p?'page':undefined} href={links[i]}>{name}</a>)}</div></>
 ]
 return <section className={'world w'+t}>{layouts[t]}</section>
}

createRoot(document.getElementById('root')).render(!frontendOnly&&location.pathname.split('/')[1]==='admin'?<React.Suspense fallback="Loading…"><Admin/></React.Suspense>:<App/>)




