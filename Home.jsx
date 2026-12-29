import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight, ArrowUp, ArrowLeft, MapPin, Music, Palette, Sprout, BookOpen, Heart, Sun, Star} from 'lucide-react'
import './home.css'

const ideas=[
 ['Mix a new colour','Put two colours of washable paint side by side. Ask your little artist what might happen where they meet.',Palette],
 ['Copy my rhythm','Tap a short beat with your hands. Take turns leading and listening as the other person copies.',Music],
 ['Tell me a story','Pause on a picture in a favourite book. Ask what the character might do next and let your child finish the story.',BookOpen],
 ['Look a little closer','Find a leaf together. Trace its edges and look for a second leaf with a different shape.',Sprout]]
const captions=['A child greeting a caregiver','Children painting a rainbow','Two children playing music','Reading a picture book together','Children exploring a garden','A mother carrying her smiling child']
const questions=[
 ['Is this a preschool programme?','Glittering Play School offers day care only for 2026–2027. பகல்நேர பராமரிப்பு மட்டும்'],
 ['Can I visit with my child?','Send a visit request with your preferred day. Please wait for the school to confirm a time before coming.'],
 ['What are the timings and fees?','Call 9791846364 to confirm the hours, fees and current availability for your child’s age.'],
 ['What should I bring for enrolment?','Check with the school before your visit for the documents and personal items your child will need.']]
const steps=[['Get in touch','Tell us your child’s age and when you need care.','#enquire-now'],['Come for a visit','Arrange a time to meet us in Kunjandiyur.','#visit'],['Confirm the details','Check hours, fees, documents and a start date.','#admissions']]
function Art({n}){
 return <div className="moment" role="img" aria-label={captions[n]} style={{backgroundPosition:(n%2?'99.2%':'.8%')+' '+[.5,50,99.5][Math.floor(n/2)]+'%'}}/>
}
function More({href,children}){return <a href={href} className="more">{children} <ArrowRight size={19}/></a>}
function Activity({i}){const [name,text,Icon]=ideas[i];return <div className="activity"><Art n={i+1}/><div><h3><Icon/>{name}</h3><p>{text}</p></div></div>}
function Switcher({mode}){
 const [i,set]=useState(0)
 const story=mode==='reader'
 const slides=story?[[0,'A little hello','Maya held on to her mother’s hand. From the doorway, someone smiled and waved. Maya waved back.'],[1,'The missing colour','“My rainbow needs a little green,” said Maya. She dipped a finger in yellow and drew a line through blue. There it was!'],[2,'A song for two','Tap, tap, tum! A new friend shook his maracas to match her beat. Soon they were both laughing.'],[5,'A story to take home','“Guess what I made today?” Maya asked Mum. “A rainbow?” “Yes,” said Maya, “and a friend.”']]:ideas.map(([name,text],j)=>[j+1,name,text])
 const [n,name,text]=slides[i]
 return <div className={'switcher '+mode}>
 {!story&&<div className="choices">{ideas.map(([, ,Icon],j)=><button key={j} aria-pressed={i===j} onClick={()=>set(j)}><Icon/> {['Art','Music','Stories','Nature'][j]}</button>)}</div>}
 <div className="slide" key={i} aria-live="polite"><Art n={n}/><div>{story&&<em>Page {i+1} of 4</em>}<h3>{name}</h3><p>{text}</p><div className="turners"><button aria-label="Previous" onClick={()=>set((i+3)%4)}><ArrowLeft/></button><button onClick={()=>set((i+1)%4)}>{i===3?'Start again':story?'Turn page':'Next idea'} <ArrowRight/></button></div></div></div>
 </div>
}
function VisitList(){
 const [done,set]=useState([])
 return <div className="packing"><h2>Questions for your visit</h2><p>Tick each topic as you discuss it with the school.</p>{['Hours and pick-up times','Meals, naps and comfort items','Fees and availability','First day and required documents'].map((s,i)=><label key={s}><input type="checkbox" checked={done.includes(i)} onChange={()=>set(done.includes(i)?done.filter(j=>j!==i):[...done,i])}/>{s}</label>)}<progress value={done.length} max="4" aria-label="Visit topics discussed"/> {done.length}/4</div>
}
function Answers({compact=false}){
 return <div className="answers">{questions.map(([q,a],i)=><details key={q} open={!compact&&i===0}><summary>{q}</summary><p>{a}</p></details>)}</div>
}
function Section({type,children}){return <section className={'zone '+type}><div className="wrap">{children}</div></section>}
function Steps(){return <div className="pathway">{steps.map(([name,text,url],i)=><a key={url} href={url}><span>{i+1}</span><div><h3>{name}</h3><p>{text}</p></div><ArrowRight/></a>)}</div>}
function Intro({name='A little place of their own'}){
 return <div><h2>{name}</h2><p>At Glittering Play School in Kunjandiyur, we offer day care only. A familiar song, a favourite toy or a word from home can help a child feel welcome. Tell us what makes yours smile.</p><More href="#about-us">Meet Glittering</More></div>
}

export function HomeContent({theme:t,visit,enquire,phone,map,address,Buddy}){
 const ref=useRef(null)
 useEffect(()=>{
 const root=ref.current
 if(!window.IntersectionObserver||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
 if(isIntersecting){target.classList.add('seen');observer.unobserve(target)}
 }),{rootMargin:'0px 0px 50px'})
 root.querySelectorAll('.zone>.wrap>*,.activity,.pathway>a').forEach(node=>{node.classList.add('watch');observer.observe(node)})
 return ()=>observer.disconnect()
 },[t])
 const pal=<Buddy n={t+1}/>
 const all=ideas.map((_,i)=><Activity key={i} i={i}/>)
 const join=<div className="join"><h2>Day care admissions</h2><p>Looking for a place in 2026–2027? Ask us about availability and arrange a time to meet.</p>{enquire} {visit}</div>
 const find=<div className="find"><h2>Come say hello</h2><a href={map}><MapPin/>{address} ↗</a>{phone}{visit}</div>
 const qa=<><div><h2>Parents often ask</h2>{pal}</div><Answers/></>
 const content=[
 <>
 <Section type="hello"><Art n={0}/><Intro name="A warm welcome to Glittering"/></Section>
 <Section type="studio"><h2>Learning through play</h2><p>Pick an activity to try together at home.</p><Switcher mode="studioTabs"/></Section>
 <Section type="steps"><h2>Joining our day care</h2><Steps/></Section>
 <Section type="faq">{qa}</Section></>,
 <>
 <Section type="storybook"><h2>Maya’s first rainbow</h2><p>A short story to read together</p><Switcher mode="reader"/></Section>
 <Section type="ribbon">{pal}<Intro name="Every child has a story"/>{visit}</Section>
 <Section type="index"><div><h2>The parent’s bookshelf</h2><Answers compact/></div><div><Art n={3}/>{join}</div></Section></>,
 <>
 <Section type="grow"><Sprout size={52}/><Intro name="Little roots, big feelings"/></Section>
 <Section type="gardenPath"><h2>A play trail for home</h2>{[all[3],all[0],all[1]]}</Section>
 <Section type="gate">{find}<Art n={5}/></Section>
 <Section type="greenFaq"><h2>Before your visit</h2><Answers compact/></Section></>,
 <>
 <Section type="stepBoard"><h2>From enquiry to enrolment</h2><Steps/></Section>
 <Section type="notepad"><VisitList/><div><Art n={0}/>{visit}</div></Section>
 <Section type="deck"><div><h2>Play while you wait</h2><p>Four simple ideas for family time.</p>{pal}</div><Switcher mode="cards"/></Section>
 <Section type="phoneBox"><Answers compact/>{find}</Section></>,
 <>
 <Section type="familyNote"><Intro name="A note to parents"/><div className="print"><Art n={5}/><em>Little moments together ♡</em></div></Section>
 <Section type="prints"><h2>Make a memory today</h2><div>{[all[2],all[3],all[0]]}</div></Section>
 <Section type="journalFaq"><Art n={0}/><div><h2>From one parent to another</h2><Answers/></div></Section>
 <Section type="invitation">{pal}{join}</Section></>,
 <>
 <Section type="beach"><div className="porthole"><Art n={0}/></div><Intro name="A safe harbour for little ones"/></Section>
 <Section type="lagoon"><h2>Dive into play</h2><p>Choose an idea for your next afternoon together.</p><Switcher mode="waves"/></Section>
 <Section type="islands"><h2>Three stops to enrolment</h2><Steps/></Section>
 <Section type="shore">{find}<Answers compact/></Section></>,
 <>
 <Section type="starIntro">{pal}<Intro name="A small world of care"/><Star size={64}/></Section>
 <Section type="galaxy"><h2>Explore a universe of play</h2><p>Pick a planet for a family activity.</p><Switcher mode="planets"/></Section>
 <Section type="mission"><VisitList/>{join}</Section>
 <Section type="signal">{qa}</Section></>,
 <>
 <Section type="mail"><div><em>From Kunjandiyur, with love</em><Intro name="Dear families,"/>{visit}</div><Art n={5}/></Section>
 <Section type="stamps"><h2>Play ideas to take home</h2>{all}</Section>
 <Section type="postOffice"><div><h2>Your questions, answered</h2><Answers compact/></div>{find}</Section></>,
 <>
 <Section type="collage"><Intro name="Small steps. Big smiles."/><Art n={0}/><div>{pal}<More href="#day-care">Day care</More></div><div>{join}</div></Section>
 <Section type="tilesPlay"><h2>Pick a way to play</h2><Switcher mode="blocks"/></Section>
 <Section type="gridFaq"><h2>Good to know</h2><Answers compact/>{find}</Section></>,
 <>
 <Section type="march"><h2>Meet the play parade</h2><div className="dancers">{[0,1,2,3,4].map(n=><Buddy key={n} n={n}/>)}</div><p>Tap a friend to make them jump!</p></Section>
 <Section type="trainPlay"><h2>Family play stops</h2><div>{[all[1],all[2],all[3]]}</div></Section>
 <Section type="ticket"><Art n={0}/>{join}<More href="#admissions">Admission steps</More></Section>
 <Section type="lastStop"><Intro name="Our day care in Kunjandiyur"/><Answers/></Section></>
 ,<>
 <Section type="skyWelcome"><Intro name="A soft place to land"/><Art n={0}/></Section>
 <Section type="clouds"><h2>Ideas for a rainy day</h2><div>{[all[0],all[1],all[2]]}</div></Section>
 <Section type="landing">{join}<Answers compact/></Section></>,
 <>
 <Section type="stations"><h2>Next stop, day care</h2><Steps/></Section>
 <Section type="carriage"><div>{pal}<h2>Games for the journey</h2><p>Pick an activity to try together.</p></div><Switcher mode="cards"/></Section>
 <Section type="platform"><VisitList/>{find}</Section></>,
 <>
 <Section type="glow"><Art n={3}/><Intro name="Small moments that glow"/></Section>
 <Section type="lantern"><h2>Choose a little adventure</h2><Switcher mode="starlight"/></Section>
 <Section type="moonlit"><Answers compact/>{join}</Section></>,
 <>
 <Section type="matinee"><h2>Today’s story</h2><p>Maya’s first rainbow · A read-aloud adventure</p><Switcher mode="reader"/></Section>
 <Section type="encore"><Art n={2}/><div><h2>Take a bow!</h2><p>Turn a favourite rhyme into a family performance. Let your little one choose the movements and lead the applause.</p><More href="#day-care">More ways to play</More></div></Section>
 <Section type="boxOffice">{find}<Answers compact/></Section></>,
 <>
 <Section type="galleryWall"><h2>Open the playbox</h2>{[all[3],all[2],all[1],all[0]]}</Section>
 <Section type="canvasNote"><div>{pal}<Intro name="Every child adds a colour"/></div><VisitList/></Section>
 <Section type="paletteEnd">{join}<Answers compact/></Section></> ]
 return <div ref={ref} className={'homeBody home'+t}>{content[t]}</div>
}

export function SchoolFooter({theme:t,Logo,links,pages,map,address,phone,visit,Buddy}){
 return <footer className={'schoolEnd end'+t}>
 <div className="wrap"><div className="endMain">
 <div><Logo/><p>Day Care Only<br/><span lang="ta">பகல்நேர பராமரிப்பு மட்டும்</span></p></div>
 <div><h3>Explore</h3>{pages.slice(1,4).map((p,i)=><a key={p} href={links[i+1]}>{p}</a>)}<a href="/poster.jpg" target="_blank" rel="noreferrer">School poster ↗</a></div>
 <div><h3>Get in touch</h3><a href={links[4]}>Contact us</a><a href={links[5]}>Enquire now</a>{visit}</div>
 <div><h3>Kunjandiyur</h3><a href={map}>{address} ↗</a>{phone}</div>
 </div><div className="endLine"><span>© 2026 Glittering Play School</span><button onClick={()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>Back to top <ArrowUp size={18}/></button></div></div></footer>
}

