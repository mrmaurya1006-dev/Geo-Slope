const $=s=>document.querySelector(s), by=id=>document.getElementById(id)
const fields=[
 ['soil','Soil moisture','%',1,75,'#bdfa76','M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2ZM9 15q0 2 2 3'],
 ['rain','Rainfall','mm/h',1,20,'#68caff','M6 14A4 4 0 0 1 6 6a6 6 0 0 1 11 2 3.5 3.5 0 0 1 1 7M9 13l-2 5m7-5-3 8m7-3-1 3'],
 ['tilt','Tilt angle','°',2,5,'#ffbd73','M22 20H2L18 3M10 12q4 3 4 8M3 16v-6h6'],
 ['vibration','Vibration','g',3,.08,'#c2a4ff','M1 12h5l3-9 5 18 3-12 2 3h4']
]
let hardware=false,selected=0,storm=false,port,reader,busy=false,stream,latest=0,online=false,points=[],page
const states=[0,1].map(i=>{try{return JSON.parse(localStorage.getItem('gs3'+i))||{rows:[],events:[]}}catch{return {rows:[],events:[]}}})
let state=states[0]
function save(){try{localStorage.setItem('gs3'+Number(hardware),JSON.stringify(state))}catch{$('#source').textContent='Browser storage full. History is temporary.'}}
const clock=t=>new Date(t).toLocaleTimeString('en-GB'), last=()=>state.rows.at(-1)
const tripped=p=>fields.filter(([k,,,,limit])=>p&&Math.abs(p[k])>=limit)
function log(type,msg,t=Date.now()){state.events.unshift({type,msg,t});state.events.length=Math.min(300,state.events.length)}
function accept(p){
 let old=last()
 if(!online&&hardware)log('Connection','Gateway connected',p.t)
 online=true
 for(let [key,name,u,d,lim] of fields){
 let now=Math.abs(p[key])>=lim
 if(now!==!!(old&&Math.abs(old[key])>=lim))log(now?'Threshold':'Recovery',name+(now?' reached ':' returned below the limit at ')+p[key].toFixed(d)+' '+u,p.t)
 }
 state.rows.push(p)
 if(state.rows.length>8000)state.rows.shift()
}
function sample(t){
 let x=t/3000,r=()=>Math.random()-.5
 accept({soil:42+Math.sin(x/7)*2+r()*2+(storm?34:0),rain:(storm?28:2.4)+Math.sin(x/4)*.6+r(),tilt:1.24+Math.sin(x/3)*.04+r()*.08,vibration:.016+r()*.014,rssi:Math.round(-74+r()*6),snr:8.5,packet:Math.floor(x)%65536,lat:12.9716,lon:77.5946,battery:92,t})
}
function simulate(){
 if(hardware)return
 let t=Date.now()
 if(!last()||t-last().t>900000)for(let i=300;i>0;i--)sample(t-i*3000)
 sample(t);save();render()
}
function cards(){
 let p=online&&last()
 return '<div class="strip">'+fields.map(([key,name,u,d,limit,c,path],i)=>{
 let a=state.rows.slice(-37).map(v=>v[key]),min=Math.min(...a),max=Math.max(...a)
 let line=a.map((v,j)=>(j?'L':'M')+j*3+' '+(34-29*(v-min)/(max-min||1))).join(' ')
 return `<button class="sensor" style="--c:${c}" onclick="choose(${i})"><div class="metric"><svg viewBox="0 0 24 24"><path d="${path}"/></svg>${name}</div><div class="value ${p&&Math.abs(p[key])>=limit?'warn':''}">${p?p[key].toFixed(d):'—'}<span class="unit">${u}</span></div>${p&&a.length>1?`<svg class="spark" viewBox="0 0 108 42" preserveAspectRatio="none"><defs><linearGradient id="g${page}${i}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="${line} V42H0Z" fill="url(#g${page}${i})" stroke="none"/><path d="${line}"/></svg>`:''}</button>`
 }).join('')+'</div>'
}
function choose(i){selected=i;if(page!=='dashboard')location.hash='dashboard';else render()}
function events(el,list){
 el.replaceChildren()
 if(!list.length)el.innerHTML='<p>No matching alerts recorded.</p>'
 list.forEach(e=>{
 let row=document.createElement('div');row.className='data';row.innerHTML='<p></p><small></small>'
 row.firstChild.textContent=e.msg;row.firstChild.style.marginBottom='3px';row.lastChild.textContent=e.type+' · '+new Date(e.t).toLocaleString();el.append(row)
 })
}
function render(){
 const p=last(),time=p?clock(p.t):'—',mode=hardware?'Hardware':'Simulation',alarm=online&&tripped(p).length
 $('#mode span').textContent=mode+' mode'
 $('#sim').classList.toggle('active',!hardware);$('#hw').classList.toggle('active',hardware)
 $('#connections').hidden=!hardware
 $('#explain').textContent=hardware?(online?'Receiving hardware packets.':location.protocol==='file:'?'Waiting for USB data.':'Waiting for a packet from USB or the local gateway.'):'Sample readings refresh every 3 seconds. Hardware history stays separate.'
 $('#usb').hidden=!!port;$('#disconnect').hidden=!port
 $('#source').textContent=mode+' · GS-01 · Latest 300 events'
 let status=!online?'Disconnected':alarm?'Threshold exceeded':'Node online'
 if(page==='home'){
 $('#status').textContent=online&&!alarm?'Live sensor readings':status
 $('#stamp').textContent='Last update  '+time
 $('#homeCards').innerHTML=cards();return
 }
 if(page==='alerts'){events($('#events'),state.events.filter(e=>$('#filter').selectedIndex===0||e.type===$('#filter').value));return}
 $('#summary').textContent=mode+' · '+status+' · Last packet '+time
 $('#scenario').hidden=hardware;$('#scenario').textContent=storm?'End rainfall':'Simulate rainfall'
 $('#dashCards').innerHTML=cards()
 $('#health').innerHTML='<span class="'+(!online||alarm?'warn':'')+'">'+status+'</span> · '+(hardware?(port?'USB':'Local gateway'):'Simulated')
 let gps=p&&p.lat!=null&&p.lon!=null?p.lat.toFixed(5)+', '+p.lon.toFixed(5):'—'
 $('#details').innerHTML=[['LoRa RSSI',p?p.rssi+' dBm':'—'],['Signal-to-noise',p?.snr!=null?p.snr+' dB':'—'],['Packet ID',p?.packet??'—'],['Battery',p?.battery!=null?p.battery+'%':'—'],['GPS coordinates',gps]].map(([k,v])=>'<div class="row data"><small>'+k+'</small>'+(online?v:'—')+'</div>').join('')
 events($('#recent'),state.events.slice(0,3))
 document.querySelectorAll('#sensors button').forEach((b,i)=>b.classList.toggle('active',i===selected))
 plot()
}
function route(){
 page=['dashboard','alerts'].includes(location.hash.slice(1))?location.hash.slice(1):'home'
 document.querySelectorAll('main').forEach(m=>m.hidden=m.id!==page)
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+page))
 document.body.classList.toggle('inside',page!=='home')
 if(page!=='dashboard')stopCamera()
 window.scrollTo(0,0);render()
}
$('#sensors').innerHTML=fields.map((f,i)=>'<button onclick="choose('+i+')">'+f[1]+'</button>').join('')
const canvas=$('canvas')
function plot(){
 if(page!=='dashboard')return
 let w=canvas.clientWidth,h=240,ctx=canvas.getContext('2d'),scale=devicePixelRatio
 canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale)
 let [key,name,u,d,limit,c]=fields[selected],end=Date.now(),span=+$('#range').value*60000,start=end-span
 let rows=state.rows.filter(p=>p.t>=start),a=rows.map(p=>p[key])
 $('#limits').textContent='Demo alert at |'+name.toLowerCase()+'| ≥ '+limit+' '+u+' · '+a.length+' readings'
 $('#tip').hidden=true;points=[]
 ctx.font='11px monospace';ctx.fillStyle='#adbec1'
 if(!a.length){ctx.fillText('Waiting for readings…',10,115);return}
 let lo=Math.min(...a),hi=Math.max(...a),pad=Math.max((hi-lo)*.2,10**-d)
 lo-=pad;hi+=pad
 for(let j=0;j<=4;j++){
 let y=14+j*46
 ctx.fillText((hi-(hi-lo)*j/4).toFixed(d),0,y+4);ctx.fillRect(48,y,w-58,.25)
 if(w>380||j%2===0)ctx.fillText(clock(start+span*j/4),Math.min(w-54,24+(w-58)*j/4),225)
 }
 ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath()
 rows.forEach((p,i)=>{
 let x=48+(w-58)*(p.t-start)/span,y=14+184*(hi-p[key])/(hi-lo)
 points.push({x,y,label:clock(p.t)+' · '+p[key].toFixed(d)+' '+u})
 if(!i||p.t-rows[i-1].t>15000)ctx.moveTo(x,y);else ctx.lineTo(x,y)
 if(rows.length<50){ctx.fillStyle=c;ctx.fillRect(x-2,y-2,4,4)}
 });ctx.stroke()
}
canvas.onpointermove=e=>{
 if(!points.length)return
 let v=points.reduce((a,b)=>Math.abs(a.x-e.offsetX)<Math.abs(b.x-e.offsetX)?a:b),tip=$('#tip')
 tip.hidden=false;tip.textContent=v.label;tip.style.left=Math.max(0,Math.min(canvas.clientWidth-tip.offsetWidth,v.x-65))+'px';tip.style.top=Math.max(0,v.y-36)+'px'
}
canvas.onpointerleave=()=>$('#tip').hidden=true
window.onresize=plot;$('#range').onchange=plot;$('#filter').onchange=render;window.onhashchange=route
$('#about').onclick=()=>$('#info').showModal();$('#mode').onclick=()=>$('#settings').showModal()
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.parentNode.parentNode.close())
$('#scenario').onclick=()=>{storm=!storm;simulate()}
$('#export').onclick=()=>{
 let keys=['t','soil','rain','tilt','vibration','rssi','snr','packet','lat','lon','battery']
 let a=document.createElement('a');a.download='GeoSlope-'+(hardware?'hardware':'simulation')+'.csv'
 a.href=URL.createObjectURL(new Blob([[keys.join(','),...state.rows.map(p=>keys.map(k=>p[k]).join(','))].join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function packet(p,t){
 if(!hardware||!p||!['soil','rain','tilt','vibration','packet','rssi'].every(k=>Number.isFinite(p[k]))||!['lat','lon','snr','battery'].every(k=>p[k]==null||Number.isFinite(p[k]))||p.soil<0||p.soil>100||p.rain<0||Math.abs(p.lat)>90||Math.abs(p.lon)>180||!Number.isSafeInteger(p.packet)||p.packet<0)return false
 accept({...p,t});save();render();return true
}
function offline(){
 if(online){online=false;log('Connection','GS-01 disconnected');save();render()}
}
async function poll(){
 if(!hardware)return
 if(online&&Date.now()-last().t>15000)offline()
 if(port||busy||location.protocol==='file:')return
 busy=true
 try{
 let res=await fetch('/api/latest',{cache:'no-store',signal:AbortSignal.timeout(2500)})
 let {id,age,data}=await res.json()
 if(hardware&&!port&&age<15000&&id!==latest&&packet(data,Date.now()-age))latest=id
 }catch{}finally{busy=false}
}
$('#hw').onclick=()=>{
 if(hardware)return
 storm=false;hardware=true;state=states[1];online=false;latest=0;render();poll()
}
$('#sim').onclick=async()=>{
 if(!hardware)return
 hardware=false;online=false;state=states[0];simulate();await reader?.cancel()
}
$('#disconnect').onclick=()=>reader?.cancel()
$('#usb').onclick=async()=>{
 let note=$('#usbnote')
 if(!navigator.serial){note.textContent='Open in desktop Chrome or Edge on localhost for USB.';return}
 try{
 let device=await navigator.serial.requestPort()
 if(!hardware)return
 await device.open({baudRate:115200});port=device
 reader=port.readable.getReader();render()
 let buf='',decode=new TextDecoder()
 while(hardware){
 let {value,done}=await reader.read();if(done)break
 buf+=decode.decode(value,{stream:true})
 let lines=buf.split('\n');buf=lines.pop().slice(-4096)
 for(let line of lines){try{if(!packet(JSON.parse(line),Date.now()))throw Error();note.textContent='USB connected'}catch{note.textContent='Invalid packet. Check JSON fields.'}}
 }
 }catch(e){note.textContent=e.message}
 finally{reader?.releaseLock();reader=null;await port?.close().catch(()=>{});if(port&&hardware)offline();port=null;render()}
}
let cameraRequest=0
function stopCamera(){
 cameraRequest++;stream?.getTracks().forEach(t=>t.stop());stream=null
 $('video').srcObject=null;$('img').removeAttribute('src');$('video').hidden=$('img').hidden=$('#stop').hidden=true
 $('#feed').hidden=false;$('#message').textContent='Use this device’s camera or a phone streaming MJPEG on the same network.'
}
$('#stop').onclick=stopCamera
$('#local').onclick=async()=>{
 stopCamera();let id=cameraRequest
 try{
 let s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false})
 if(id!==cameraRequest){s.getTracks().forEach(t=>t.stop());return}
 stream=s;$('video').srcObject=s;$('video').hidden=$('#stop').hidden=false;$('#feed').hidden=true;$('#message').textContent='Device camera'
 s.getVideoTracks()[0].onended=stopCamera
 }catch{$('#message').textContent='Camera unavailable. Allow camera access on localhost or try a phone stream.'}
}
$('#feed').onsubmit=e=>{
 e.preventDefault();let url=new URL($('input').value)
 if(!['http:','https:'].includes(url.protocol)){ $('#message').textContent='Use an HTTP or HTTPS stream.';return}
 stopCamera();$('#feed').hidden=true;$('img').hidden=$('#stop').hidden=false;$('#message').textContent='Connecting to phone…'
 $('img').onload=()=>$('#message').textContent='Phone camera'
 $('img').onerror=()=>{stopCamera();$('#message').textContent='Stream unavailable. Check the phone address and network.'}
 $('img').src=url.href
}
route();simulate();setInterval(simulate,3000);setInterval(poll,1000)
