// Renders scene.html to JPEG frames with headless Chrome.  usage: node render.mjs <work folder> [frame,frame,...]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),work=path.resolve(process.argv[2]),only=process.argv[3],out=path.join(work,only?'test':'frames'),N=only?1:4
const chrome=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
fs.mkdirSync(out,{recursive:true});let left=N,count=0;const kids=[]
const type={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}
const stop=c=>{kids.forEach(k=>k.kill());server.close();setTimeout(()=>process.exit(c),300)}
const server=http.createServer((q,r)=>{
 const u=new URL(q.url,'http://x').pathname
 if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{r.end()
  if(u.startsWith('/frame/')){fs.writeFileSync(path.join(out,String(parseInt(u.slice(7))).padStart(4,'0')+'.jpg'),Buffer.concat(b));count++}
  else if(u==='/err'){console.error('PAGE ERROR',Buffer.concat(b).toString());stop(1)}
  else if(--left===0){console.log(count+' frames');stop(0)}});return}
 const base=u.startsWith('/work/')?work:root,f=path.join(base,u.startsWith('/work/')?u.slice(6):u)
 if(!f.startsWith(base)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404).end();return}
 r.writeHead(200,{'content-type':type[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)
}).listen(0,'127.0.0.1',()=>{const p=server.address().port
 for(let k=0;k<N;k++)kids.push(spawn(chrome,['--headless=new','--mute-audio','--no-first-run','--user-data-dir='+path.join(work,'chrome'+k),`http://127.0.0.1:${p}/video/scene.html?`+(only?'f='+only:`n=${N}&k=${k}`)],{stdio:'ignore'}))
 setTimeout(()=>{console.error('timeout after',count);stop(1)},9*60e3)})
