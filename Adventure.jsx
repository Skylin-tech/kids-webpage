import React,{useState} from 'react'
import {Pause,Play,RotateCcw,Cloud,Paintbrush} from 'lucide-react'
import './adventure.css'

function Railway(){
 return <div className="railway" aria-hidden="true"><svg viewBox="0 0 296 102">
 {[0,86].map((x,i)=><g key={x} transform={'translate('+x+' 0)'}><rect x="3" y="34" width="78" height="48" rx="8" fill={i?'#ffba27':'#ed5242'}/><path stroke="#174236" strokeWidth="8" strokeLinecap="round" d="M5 34h74"/>{[12,37,62].map(j=><rect key={j} x={j} y="44" rx="4" width="13" height="20" fill="#fff6c1"/>)}</g>)}
 <path d="M180 78V21h49v21h49v36Z" fill="#19876d"/><rect x="192" y="30" width="23" height="24" rx="5" fill="#fff4bc"/><path d="M174 21h60M247 23h26M260 24v16" fill="none" stroke="#e63f32" strokeWidth="11" strokeLinecap="round"/>
 <path d="M2 78H289" stroke="#193c35" strokeWidth="9"/>
 {[21,63,107,149,201,261].map(x=><g key={x} className="wheel"><circle cx={x} cy="85" r="14" fill="#ffda5c" stroke="#183c35" strokeWidth="5"/><path d={'M'+(x-11)+' 85h22m-11 -11v22'} stroke="#c32c1e" strokeWidth="4"/></g>)}
 </svg></div>
}

function Scene({t,p}){
 const [paused,pause]=useState(false)
 const [round,replay]=useState(0)
 const kind=t-10
 const art=p?{backgroundImage:'url(/moments.png)',backgroundSize:'204% 306%',backgroundPosition:(p%2?'99%':'1%')+' '+[1,50,99][Math.floor(p/2)]+'%'}:undefined
 return <div className={'motionScene '+(paused?'frozen':'')}>
 <div key={round} className="animationLayer" aria-hidden="true">
 <div className="stageArt" style={art}/>
 {kind===0&&<><Cloud className="puff" fill="white"/><Cloud className="puff far" fill="white"/><svg className="airship" viewBox="0 0 100 130"><path stroke="#593624" fill="none" strokeWidth="3" d="M31 78l8 32m30-32-8 32"/><path fill="#fa5446" d="M36 94Q-20 44 18 14C37-4 66-3 84 16Q117 49 64 94Z"/><path fill="#ffdf53" d="M44 94Q12 20 50 2Q88 20 56 94Z"/><rect x="35" y="105" width="30" height="20" rx="5" fill="#a5531b"/></svg></>}
 {kind===1&&<Railway/>}
 {kind===2&&Array.from({length:20},(_,i)=><span key={i} className="spark" style={{left:(i*37%94+3)+'%',top:(i*73%85+8)+'%',animationDelay:-i*.61+'s',animationDuration:4+i%5+'s'}}/>)}
 {kind===3&&<><div className="velvet"/><div className="velvet right"/></>}
 {kind===4&&<><Paintbrush className="brush" fill="#fff7cc" size={72}/>{['#ff6774','#679fee','#ffcf21','#168675'].map((c,i)=><span className="daub" key={c} style={{background:c,left:8+i*24+'%',animationDelay:i*.24+'s'}}/>)}</>}
 </div>
 <div className="motionControls">{kind<3&&<button aria-label={paused?'Play animation':'Pause animation'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>}
 <button aria-label="Replay animation" onClick={()=>{pause(false);replay(round+1)}}><RotateCcw/></button></div>
 </div>
}

export default function Adventure({t,p,copy,tools,label,title,desc,actions,turn}){
 const scene=<Scene {...{t,p}}/>
 const shapes=[
 <div className="skyHero">{copy}{scene}</div>,
 <div className="railHero">{scene}<div className="pass">{copy}</div></div>,
 <div className="duskHero"><div>{label}{title}</div>{scene}<div>{desc}{actions}</div></div>,
 <div className="showHero"><div className="bill">{label}{title}</div>{scene}<div className="program">{desc}{actions}</div></div>,
 <div className="paintHero"><div>{label}{title}</div>{scene}<div>{desc}{actions}</div></div>
 ]
 return <section className={'world adventure w'+t}>{shapes[t-10]}{p>0&&<>{tools}{turn}</>}</section>
}
