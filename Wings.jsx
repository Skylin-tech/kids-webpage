import React,{useEffect,useState,useRef} from 'react'
import {flushSync} from 'react-dom'
import {ArrowLeft,ArrowRight,Pause,Play,Star,Heart,Sun,Music,Paintbrush,BookOpen,MapPin,Phone,Blocks,Cloud,Flower2,HandHeart,ChevronRight} from 'lucide-react'
import './wings.css'
import './wing-pages.css'
import RhymeVideo from './RhymeVideo.jsx'

const covers=[
 ['Sing along.','Play along.','Twinkle Twinkle with our little friends. Turn on the sound and sing it together.','rhyme',''],
 ['Little wings.','Big dreams.','A safe, caring place in Kunjandiyur for your little one to play, learn and grow.','/flight.png','Two children flying a cardboard plane'],
 ['Small hands.','Big ideas.','Explore the colours, stories and sounds that make everyday play a chance to learn.','/kids.png','Two children building a block tower'],
 ['A warm','welcome.','Come meet us on Nangavalli Main Road and tell us what your little one needs.',0,'A caregiver welcoming a child']
]
const inside=[
 null,['Hello from','Glittering.','Get to know our day care in Kunjandiyur and the little things that help children feel at home.',5],
 ['Time to','play.','Our focus is day care only. We bring together gentle care, curiosity and the joy of playing together.',2],
 ['Join our','little crew.','Day care admissions are open for 2026–2027. Ask about a place for your child and arrange a visit.',5],
 ['Come say','hello.','Find Glittering Play School on Nangavalli Main Road, Kunjandiyur. Call us before your visit to confirm a time.',4],
 ['What’s on','your mind?','Ask about fees, hours or availability. Review your message before opening WhatsApp.',3],
 ['Plan a','visit.','Tell us when you’d like to visit with your child. Please wait for the school to confirm a time.',0]
]
const play=[
 [Paintbrush,'Colour play','Mix two colours','Start with two colours of washable paint. Ask your child to guess what will happen when they meet. Make a mark together and give the new colour a name.',1],
 [Music,'Music','Take turns with a beat','Clap twice and let your child echo the sound. Let them invent the next rhythm. A little pause gives them time to decide what comes next.',2],
 [BookOpen,'Stories','Let a picture speak','Open a favourite picture book and cover the words. Ask who is in the picture, where they might be going and what happens next.',3],
 [Flower2,'Nature','A closer look','Look for a leaf together. Trace its edges, find the smallest veins and compare it with another leaf. What feels different?',4]
]
const faq=[
 ['Do you offer preschool classes?','Glittering Play School offers day care only for 2026–2027. பகல்நேர பராமரிப்பு மட்டும்'],
 ['What ages do you accept?','Share your child’s age and preferred start date with the school so we can check whether a place is available.'],
 ['What are the timings and fees?','Call 9791846364 to confirm the current hours and fees for your care needs.'],
 ['Can I visit with my child?','Yes, you can request a visit with your child. Please wait for a confirmed time before coming.'],
 ['What do I need for admission?','Ask the school which documents and personal items to bring before your visit.']
]
function Picture({n}){
 return <div className="wPicture" aria-hidden="true" style={{backgroundPosition:(n%2?'99%':'1%')+' '+[1,50,99][Math.floor(n/2)]+'%'}}/>
}
function Banner({page,route,enquire,visit,care,map,phone}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const [slide,change]=useState(0)
 const [auto,setAuto]=useState(!reduce&&!page)
 const [moved,setMoved]=useState(false)
 const [seen,setSeen]=useState(true)
 const hero=useRef(null)
 const touch=useRef(null)
 const [singing,sing]=useState(!reduce)
 const onVideo=!page&&slide===0
 // Old slide leaves one way while the new one comes in from the other.
 function go(to,back=false){
 const next=(to+covers.length)%covers.length
 if(next===slide)return
 if(next===0)sing(!reduce)
 if(reduce||!document.startViewTransition)return change(next)
 document.documentElement.dataset.slide=back?'back':'next'
 const start=()=>document.startViewTransition(()=>flushSync(()=>{setMoved(true);change(next)})).ready.catch(()=>{})
 // Wait for the picture so that it never slides in half loaded.
 const src=covers[next][3]
 if(!String(src).startsWith('/'))return start()
 const picture=new Image()
 picture.src=src
 picture.decode().then(start,start)
 }
 // Picture slides move every 3 seconds. The video slide moves on when the song ends.
 useEffect(()=>{
 if(page||!auto||!seen||slide===0)return
 const timer=setTimeout(()=>go(slide+1),3000)
 return ()=>clearTimeout(timer)
 },[page,auto,seen,slide])
 useEffect(()=>{
 if(page)return
 covers.forEach(c=>{if(String(c[3]).startsWith('/'))new Image().src=c[3]})
 if(!window.IntersectionObserver)return
 const observer=new IntersectionObserver(([entry])=>setSeen(entry.isIntersecting),{threshold:.3})
 observer.observe(hero.current)
 return ()=>observer.disconnect()
 },[page])
 function swipe(e){
 const from=touch.current,to=e.changedTouches[0]
 touch.current=null
 if(!from||page)return
 const x=to.clientX-from.clientX
 if(Math.abs(x)>50&&Math.abs(x)>1.5*Math.abs(to.clientY-from.clientY))go(slide+(x<0?1:-1),x>0)
 }
 const [a,b,caption,img,alt]=page?inside[route==='#visit'?6:page]:covers[slide]
 const running=onVideo?singing:auto
 function toggle(){setAuto(!running);if(onVideo)sing(!running)}
 return <section className={'wSky '+(page?'wInner':'')+(!auto&&!page?' resting':'')+(moved?' moved':'')} ref={hero} onTouchStart={e=>{touch.current=e.touches.length===1?{clientX:e.touches[0].clientX,clientY:e.touches[0].clientY}:null}} onTouchEnd={swipe}>
 <div className="wrap wHero">
 <div className="wMessage">
 <a className="wOpen" href="#admissions"><Sun size={22}/>Admissions open · 2026–2027</a>
 <div key={slide} className="wText" aria-live={auto?'off':'polite'}><h1>{a}<br/><mark>{b}<svg viewBox="0 0 420 28" aria-hidden="true"><path d="M4 21Q180 -9 415 16Q212 8 7 27Z" fill="currentColor"/></svg></mark></h1>
 <p>{caption}</p></div>{care}
 <div className="actions">{page===5?<><button className="btn" onClick={()=>{const f=document.querySelector('.wPanel form');f.scrollIntoView({block:'center',behavior:reduce?'instant':'smooth'});(f.querySelector('a')||f.querySelector('input')).focus({preventScroll:true})}}>Write message <ArrowRight/></button>{phone}</>:<>{page===4?<a className="btn" href={map}><MapPin/> Get directions</a>:enquire}{page===4?phone:visit}</>}</div>
 </div>
 <div className="wVisual" key={String(img)}>
 <div className="wSun"/>
 <svg className="wTrail" viewBox="0 0 600 500" aria-hidden="true"><path d="M-95 398C45 490 77 314 17 332S31 496 312 455 667 256 610 125Q585 70 512 93" fill="none" stroke="white" opacity=".78" strokeWidth="2.5" strokeDasharray="7 9" strokeLinecap="round"/></svg>
 <Star className="wStar" fill="currentColor"/><Heart className="wHeart"/><Cloud className="wCloud" fill="currentColor"/>
 {onVideo?<RhymeVideo playing={singing} setPlaying={on=>{sing(on);setAuto(on)}} onFinish={()=>go(1)}/>:typeof img==='string'?<img src={img} alt={alt}/>:<Picture n={img}/>}
 </div>
 {!page&&<div className="wControls"><button aria-label="Previous slide" onClick={()=>go(slide-1,true)}><ArrowLeft/></button>
 {covers.map(([title],i)=><button key={i} className="wDot" aria-label={title} aria-pressed={i===slide} onClick={()=>go(i,i<slide)}/>)}
 <button aria-label="Next slide" onClick={()=>go(slide+1)}><ArrowRight/></button>
 <button aria-label={(running?'Pause ':'Play ')+(onVideo?'video':'slideshow')} onClick={toggle}>{running?<Pause/>:<Play/>}</button></div>}
 </div>
 <svg className="wSlope" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-12 45Q200 118 474 56T973 55T1452 22V120H-12Z"/></svg>
 </section>
}

function PlayLab({extra=false}){
 const [item,pick]=useState(0)
 const choices=extra?[...play,[Blocks,"Blocks","Build it together","Stack blocks one at a time and count out loud. Let your child choose the next colour, then take turns knocking the tower down.",0]]:play
 const [,,heading,copy,n]=choices[item]
 return <section className="wLab"><div className="wrap">
 <h2>How little ones learn</h2><p>Choose a play idea to try together at home.</p>
 <div className="wTabs">{choices.map(([Icon,name],i)=><button key={name} aria-pressed={i===item} onClick={()=>pick(i)}><Icon/>{name}</button>)}</div>
 <div className="wPair wDemo" key={item} aria-live="polite">{item===4?<img className="wBlockKids" src="/kids.png" alt="Children playing with blocks"/>:<Picture n={n}/>}<div><h3>{heading}</h3><p>{copy}</p><button className="wLink" onClick={()=>pick((item+1)%choices.length)}>Next activity <ArrowRight/></button></div></div>
 </div></section>
}
function FlightPath({type}){
 return <svg className={'flightPath '+type} viewBox="0 0 1000 140" preserveAspectRatio="none" aria-hidden="true">
 <path d={type==='journey'?'M162 70 Q228 -12 340 58 T500 70 Q592 3 681 71 T838 70':'M-8 26 C176 205 322 -40 452 78 C536 154 555 0 484 42 C391 98 735 180 1010 25'} fill="none" stroke="currentColor" strokeDasharray="5 9" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinecap="round"/>
 </svg>
}
function PaperPlane(){
 return <svg viewBox="0 0 100 80" className="wGlider" aria-hidden="true">
 <path d="M2 30L97 3 69 76 45 51 29 65 31 41Z" fill="#ffbf2f"/>
 <path d="M31 41L97 3 45 51 29 65Z" fill="#f78924"/>
 <path d="M29 65L45 51 50 56Z" fill="#a34c35"/>
 </svg>
}
function Questions({visit}){
 return <section className="wrap wPair wQuestions"><div className="wAsk"><PaperPlane/><h2>Questions from<br/>parents</h2><p>Want to see the space together?</p>{visit}</div><div>{faq.map(([q,a],i)=><details key={q} open={i===0}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
}
export default function Wings(props){
 const {page,enquire,visit,address,map,phone}=props
 const ref=useRef(null)
 useEffect(()=>{
 if(!window.IntersectionObserver||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('wSeen');observer.unobserve(e.target)}}),{rootMargin:'50px'})
 ref.current.querySelectorAll('.wReveal').forEach(el=>{el.classList.add('wAwait');observer.observe(el)})
 return ()=>observer.disconnect()
 },[])
 return <main className={page?"wings wInside":"wings"} ref={ref}>
 <Banner {...props}/>
 {page===0?<><section className="wrap wPair wAbout wReveal"><div className="wFrame"><Picture n={0}/><Heart fill="#ff7989"/></div><div>
 <span className="wKicker"><Star fill="currentColor"/> About Glittering</span>
 <h2>A place to feel at home</h2><p>A favourite song. A familiar word in Tamil. A moment to hold your hand before saying goodbye. At Glittering Play School, we want to know what helps your child settle in.</p><a className="wLink" href="#about-us">Get to know us <ArrowRight/></a></div></section>
 <section className="wValues wrap wReveal">{[[HandHeart,'Loving care','A gentle welcome and time to settle in.'],[Blocks,'Playful learning','Small discoveries through everyday play.'],[Heart,'A caring space','A safe place for little ones to be themselves.']].map(([Icon,title,body])=><div key={title}><span><Icon/></span><h3>{title}</h3><p>{body}</p></div>)}</section>
 <div className="wrap wBridge"><FlightPath type="loop"/><PaperPlane/></div><section className="wBand"><div className="wrap wPair wReveal"><div><span className="wKicker">Day care only</span><h2>What makes your little one smile?</h2><p>Maybe it’s turning the pages of a picture book or building a tower just to knock it down. When you visit, tell us about your child’s favourite games and daily routines.</p><a className="btn" href="#day-care">Explore day care <ArrowRight/></a></div><Picture n={3}/></div></section>
 <PlayLab/>
 <section className="wrap wSteps wReveal"><h2>Getting started</h2><div><FlightPath type="journey"/>{[['Ask about a place','Share your child’s age and preferred start date.','#enquire-now'],['Plan a visit','Arrange a time to look around and meet us.','#visit'],['Confirm enrolment','Check fees, timings and required documents.','#admissions']].map(([name,body,url],i)=><a key={name} href={url}><span>{i+1}</span><h3>{name}<ChevronRight/></h3><p>{body}</p></a>)}</div></section></>:<InnerJourney {...props}/>}
 {page!==5&&<Questions visit={visit}/>}
 <section className="wFinal"><div className="wrap"><div><h2>Visit us in Kunjandiyur</h2><a href={map}><MapPin size={18}/> {address} ↗</a></div>{page===5?phone:enquire}</div></section>
 </main>
}





function LittleBee(){
 const trail=useRef(null)
 useEffect(()=>{
  const node=trail.current
  const curve=node.querySelector('path')
  const length=curve.getTotalLength()
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0
  function update(){
   frame=0
   const {top,height}=node.getBoundingClientRect()
   const amount=media.matches ? .68 : Math.min(.95,Math.max(.05,1-(top+height/2)/innerHeight))
   const point=curve.getPointAtLength(length*amount)
   node.style.setProperty('--bx',point.x/10+'%')
   node.style.setProperty('--by',point.y/1.4+'%')
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){schedule();window.addEventListener('scroll',schedule,{passive:true})}
   else window.removeEventListener('scroll',schedule)
  },{rootMargin:'120px'})
  observer.observe(node)
  update()
  window.addEventListener('resize',schedule)
  media.addEventListener('change',schedule)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);media.removeEventListener('change',schedule)}
 },[])
 return <div ref={trail} className="wrap wBeeTrail" aria-hidden="true">
 <FlightPath type="loop"/>
 <svg className="wBee" viewBox="0 0 118 96">
 <g stroke="#442365" strokeWidth="3.5" strokeLinecap="round" fill="none">
 <g className="wFlap" fill="#b6f5ff"><path d="M54 44C19 47 6 14 26 11Q41 8 54 44Z"/><path fill="white" d="M54 44C36 3 65-7 69 12Q71 26 54 44Z"/></g>
 <path d="M21 63L5 56 18 51" fill="#442365"/>
 <rect x="15" y="33" width="86" height="55" rx="28" fill="#ffce34"/>
 <path d="M38 35Q22 60 38 86M57 34Q43 60 57 87" strokeWidth="8"/>
 <path d="M74 32Q71 19 79 17M87 35Q91 21 99 25"/>
 <path d="M70 55v4M90 55v4" strokeWidth="5"/>
 <path d="M76 67q5 7 10 0"/>
 <path d="M63 66h4m26 0h4" stroke="#fc787d" strokeWidth="6"/>
 </g></svg>
 </div>
}

function StoryPicture({index}){
 return <div className="wStoryPicture" aria-hidden="true"><Picture n={index}/><Star fill="#ffd443"/><Heart fill="#ff86a0"/></div>
}
function CareStory(){
 const [topic,setTopic]=useState(0)
 const topics=[
 ['Settling in','A familiar start','Tell us about a song or a word your child knows from home. A small detail can make a first hello easier.',0],
 ['Play','Room for imagination','A picture book gives a child a chance to ask questions, point to a favourite animal or invent a whole new ending.',3],
 ['Family visits','Come and look around','Bring your questions about daily routines and comfort items. We can talk about what matters most to your family.',5]]
 const [,title,copy,n]=topics[topic]
 return <section className="wrap wPair wChapter wReveal"><StoryPicture key={n} index={n}/><div>
 <span className="wKicker"><HandHeart/>What matters to us</span>
 <div className="wTopics">{topics.map(([name],i)=><button key={name} aria-pressed={topic===i} onClick={()=>setTopic(i)}>{name}</button>)}</div>
 <div key={topic} className="wText" aria-live="polite"><h2>{title}</h2><p>{copy}</p></div>
 <a className="wLink" href="#day-care">Discover day care <ArrowRight/></a></div></section>
}
function InnerJourney(props){
 const {page,route,enquire,visit,phone,map,address,ParentTools,Form}=props
 const visiting=route==='#visit'
 const follow=[
 null,['A little about you','What brings a smile to your child’s face? Tell us about their favourite games and the things that help them feel comfortable.',4,visit],
 ['From home to day care','A favourite rhyme or game gives us a place to start. Come and talk about your child’s interests and the care you’re looking for.',4,visit],
 ['A first visit together','Bring your little one along. Ask us about daily routines, pick-up times and what to pack for the first day.',0,visit],
 ['Before you set out','Send us a day that works for you. Please wait for the school to confirm a time before making the trip.',5,visit],
 visiting?['Getting here',address,4,<a className="wLink" href={map}><MapPin/> Get directions</a>]:['Would you like to meet us?','Visit Glittering Play School on Nangavalli Main Road in Kunjandiyur. Send a visit request to agree on a time.',5,visit]]
 const [title,description,n,action]=follow[page]
 return <div className={'wJourney wJourney'+page}>
 {page===1&&<CareStory/>}
 {page===2&&<PlayLab extra/>}
 {page===3&&<section className="wrap wPair wChapter wAdmission"><div><span className="wKicker"><Star/>2026–2027 · Day care only</span><ParentTools {...props} theme={15}/></div><div className="wReveal"><img className="wBlockKids" src="/kids.png" alt="Children building a tower under a rainbow"/>{enquire}</div></section>}
 {page===4&&<section className="wrap wPair wChapter wContact"><div><span className="wKicker"><MapPin/>Kunjandiyur</span><h2>Glittering Play School</h2><a href={map} className="wAddress">{address} ↗</a><div className="actions">{phone}{enquire}</div></div><div className="wReveal"><StoryPicture index={0}/></div></section>}
 {page===5&&<section className="wrap wPair wChapter wPanel"><div><span className="wKicker">{visiting?'Meet the team':'2026–2027 · Day care'}</span><h2>{visiting?'Request a visit':'Message the school'}</h2><Form visit={visiting}/></div><div className="wFormArt wReveal"><div role="img" aria-label={visiting?'A little elephant walking to school':'A little elephant holding a letter'} className="scene" style={{backgroundPosition:visiting?'99% 50%':'99% 99.5%'}}/><p>{visiting?'Include a day and time that suit your family. The visit is confirmed once the school replies.':'You can edit your question before sending it. For a quick conversation, call us directly.'}</p></div></section>}
 <LittleBee/>
 <section className="wrap wPair wChapter wFollow wReveal"><StoryPicture index={n}/><div><h2>{title}</h2><p>{description}</p>{action}</div></section>
 </div>
}


export { Banner, Questions, PlayLab, LittleBee }
