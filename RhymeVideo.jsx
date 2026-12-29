import React,{useEffect,useRef,useState} from 'react'
import {Volume2,VolumeX,Play} from 'lucide-react'

// rhyme.mp4 holds the picture in its top half and a transparency mask in its bottom half.
// This draws both onto a see-through canvas, so the characters sit directly on the page in every browser.
function transparentPlayer(canvas,video){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false})
 if(!gl)return null
 const program=gl.createProgram()
 const add=(type,code)=>{const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(program,s)}
 add(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}')
 add(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 v;uniform sampler2D t;void main(){
  float y=clamp(v.y,.002,.998)*.5;
  float a=clamp((texture2D(t,vec2(v.x,y+.5)).g-.02)/.96,0.,1.);
  gl_FragColor=vec4(min(texture2D(t,vec2(v.x,y)).rgb,vec3(a)),a);}`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)

 const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const [k,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,value)
 return ()=>{
  if(video.readyState<2||gl.isContextLost())return false
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,video)
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  return true
 }
}

// The song is on unless the visitor turned it off; that choice is remembered.
const KEY='rhyme-sound'
const wanted=()=>{try{return localStorage.getItem(KEY)!=='off'}catch{return true}}
const remember=on=>{try{localStorage.setItem(KEY,on?'on':'off')}catch{}}

// Browsers may block sound until the visitor's first tap or key press. Until then the video plays silently.
export default function RhymeVideo({playing,setPlaying,onFinish}){
 const box=useRef(null)
 const video=useRef(null)
 const canvas=useRef(null)
 const heard=useRef(false)
 const [sound,setSound]=useState(false)
 const [visible,setVisible]=useState(true)
 const [ready,setReady]=useState(false)

 useEffect(()=>{
  const v=video.current
  const draw=transparentPlayer(canvas.current,v)
  if(!draw)return
  const perFrame='requestVideoFrameCallback' in v
  let id=0,last=-1,live=true
  function tick(){
   if(!live)return
   if(perFrame||v.currentTime!==last){last=v.currentTime;if(draw()&&v.currentTime>.4)setReady(true)}
   next()
  }
  function next(){id=perFrame?v.requestVideoFrameCallback(tick):requestAnimationFrame(tick)}
  next()
  return ()=>{live=false;perFrame?v.cancelVideoFrameCallback(id):cancelAnimationFrame(id)}
 },[])

 // Stop the picture and the song once the hero is scrolled away.
 useEffect(()=>{
  if(!window.IntersectionObserver)return
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.intersectionRatio>=.2),{threshold:[0,.2]})
  observer.observe(box.current)
  return ()=>observer.disconnect()
 },[])

 useEffect(()=>{
  const v=video.current
  if(!playing||!visible){v.pause();return}
  let live=true
  const failed=e=>{if(live&&e.name!=='AbortError')setPlaying(false)}
  v.muted=!wanted()
  v.play().then(()=>{if(live&&!v.muted){heard.current=true;setSound(true)}}).catch(e=>{
   if(!live||v.muted||e.name!=='NotAllowedError')return failed(e)
   v.muted=true
   setSound(false)
   v.play().catch(failed)
  })
  return ()=>{live=false}
 },[playing,visible])

 function turnOn(){
  const v=video.current
  if(!heard.current){v.currentTime=0;heard.current=true}
  v.muted=false
  setSound(true)
 }
 // Sound was blocked: start the song on the first tap or key press anywhere on the page.
 useEffect(()=>{
  if(sound||!playing||!visible)return
  const events=['click','touchend','keydown']
  const first=e=>{
   if(!wanted()||e.key==='Escape'||e.target.closest?.('.wSound,.wControls,.wVideo canvas'))return
   if(navigator.userActivation&&!navigator.userActivation.isActive)return
   turnOn()
   video.current.play().catch(()=>{})
  }
  events.forEach(name=>document.addEventListener(name,first,true))
  return ()=>events.forEach(name=>document.removeEventListener(name,first,true))
 },[sound,playing,visible])

 function toggleSound(){
  const v=video.current
  const on=!sound
  remember(on)
  if(!on){v.muted=true;return setSound(false)}
  turnOn()
  setPlaying(true)
  v.play().catch(()=>{})
 }
 return <div className={'wVideo'+(ready?' ready':'')} ref={box}>
 <img src="/rhyme.webp?v=5" alt="" width="960" height="720"/>
 <canvas ref={canvas} width="960" height="720" role="img" aria-label="Animated Twinkle Twinkle Little Star sing-along with Glittering Play School" onClick={()=>setPlaying(!playing)}/>
 <video ref={video} src="/rhyme.mp4?v=5" playsInline preload="auto" aria-hidden="true" tabIndex={-1} onEnded={onFinish}/>
 <button type="button" className={'wSound'+(sound?' on':'')} onClick={toggleSound}>{sound?<><VolumeX/>Stop sound</>:<><Volume2/>Play sound</>}</button>
 {!playing&&<button type="button" className="wPlay" aria-label="Play video" onClick={()=>setPlaying(true)}><Play fill="currentColor"/></button>}
 </div>
}
