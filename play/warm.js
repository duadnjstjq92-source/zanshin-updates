// Browsers build the graphics programs of the game one after the other, which froze the first start for about a minute.
// Here all of them are built at the same time, in the game's own drawing context, while the game downloads. When the game later
// asks for a program with exactly the same source, it gets the finished one. Anything unknown is built the normal way.
// 2026-12-28: computers wait only for the programs of the first screen (`first` in shaders.json, order.mjs); the others are built behind the menu, those of a bout first.
window.zanWarm=(async()=>{
 const t0=performance.now()
 if(window.zanLite>0)return 'left out: short of memory'
 const few=window.zanPhone?12:0   // a phone builds a few at a time: all of them at once need too much memory
 try{
  const gl=document.getElementById('canvas').getContext('webgl2',{alpha:false,depth:true,stencil:false,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'default'})
  const ext=gl&&gl.getExtension('KHR_parallel_shader_compile')
  if(!ext)return 'no parallel'
  // the extensions the game itself switches on; they must be on before a program that uses them is built
  for(const e of 'WEBGL_multi_draw EXT_polygon_offset_clamp EXT_clip_control WEBGL_polygon_mode EXT_color_buffer_float EXT_color_buffer_half_float EXT_conservative_depth EXT_depth_clamp EXT_float_blend EXT_texture_filter_anisotropic EXT_texture_norm16 NV_shader_noperspective_interpolation OES_texture_float_linear WEBGL_blend_func_extended WEBGL_clip_cull_distance'.split(' '))gl.getExtension(e)
  const {lines,T,L,first,bout}=await(await fetch('shaders.json')).json(),text=T.map(t=>t.map(i=>lines[i]).join('\n'))
  const P=WebGL2RenderingContext.prototype,o={};for(const n of ['createShader','shaderSource','compileShader','getShaderParameter','createProgram','attachShader','bindAttribLocation','transformFeedbackVaryings','linkProgram','getProgramParameter','deleteProgram','deleteShader'])o[n]=P[n]
  // the game writes its switches (#define NAME) in a changing order; the order means nothing
  const memo=new Map(),same=t=>{let r=memo.get(t);if(r===undefined)memo.set(t,r=t.replace(/(?:^[ \t]*#define \w+[ \t]*\n|^[ \t]*\n)+/gm,b=>[...new Set(b.split('\n').map(x=>x.trim()).filter(Boolean))].sort().join('\n')+'\n'));return r}
  window.zanCount=L.length
  const sh=new Map(),list=[],done=new Map(),known=new Set(text.map(same))
  const key=(v,f,a,t)=>same(v)+'\0'+same(f)+'\0'+a.map(x=>x.join(':')).sort().join()+'\0'+(t?t[0].join()+t[1]:'')
  const shader=(type,i)=>{if(!sh.has(i)){const s=o.createShader.call(gl,type);o.shaderSource.call(gl,s,text[i]);o.compileShader.call(gl,s);sh.set(i,s)}return sh.get(i)}
  const make=q=>{const p=o.createProgram.call(gl);p._q=q;o.attachShader.call(gl,p,shader(gl.VERTEX_SHADER,q.s[0]));o.attachShader.call(gl,p,shader(gl.FRAGMENT_SHADER,q.s[1]))
   for(const [i,n] of q.a)o.bindAttribLocation.call(gl,p,i,n)
   if(q.t)o.transformFeedbackVaryings.call(gl,p,q.t[0],q.t[1])
   o.linkProgram.call(gl,p);return [p,key(text[q.s[0]],text[q.s[1]],q.a,q.t)]}
  // what the first screen of THIS device needed last time (its picture quality may be lower) goes first
  const split=!few&&first,sign=L.length+' '+text.length+' '+lines.length;let head=null
  if(split)try{const m=JSON.parse(localStorage.getItem('zanFirst'));if(m&&m.sign===sign&&m.i.length>100)head=new Set(m.i)}catch(e){}
  const now=!split?L:head?L.filter((_,i)=>head.has(i)):L.slice(0,first),later=!split?[]:head?L.filter((_,i)=>!head.has(i)):L.slice(first),used=new Set()
  for(const q of now){if(window.zanPhone&&q.d)continue;list.push(make(q))
   if(!few&&list.length%8===0)await new Promise(r=>setTimeout(r))
   if(few&&list.length%few===0)for(const t=performance.now();performance.now()-t<20000&&list.slice(-few).some(([p])=>!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR));){window.zanWarmed=Math.min(.99,list.length/L.length);await new Promise(r=>setTimeout(r,15))}}
  let left=list.slice()
  while(left.length&&performance.now()-t0<120000){
   left=left.filter(([p,k])=>{if(!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))return true;if(gl.getProgramParameter(p,gl.LINK_STATUS))(done.get(k)||done.set(k,[]).get(k)).push(p);return false})
   window.zanWarmed=1-left.length/list.length
   await new Promise(r=>setTimeout(r,50))}
  const tidy=()=>{for(const s of sh.values())o.deleteShader.call(gl,s)}   // finished programs do not need them any more
  if(!later.length)tidy()
  const wait=new Map()   // being built behind the menu
  // from here on the game's calls: _z on a program = what is known of it, _w = the finished program that stands in for it
  window.zanMiss=0;window.zanSpare=()=>[...done.values()].flat().map(p=>L.indexOf(p._q))   // prepared, never asked for
  gl.shaderSource=function(s,t){s._t=t;o.shaderSource.call(gl,s,t)}
  gl.compileShader=function(s){if(known.has(same(s._t)))s._late=true;else o.compileShader.call(gl,s)}
  gl.getShaderParameter=function(s,k){return s._late&&k===gl.COMPILE_STATUS?true:o.getShaderParameter.call(gl,s,k)}
  gl.attachShader=function(p,s){(p._z??={s:[],a:[],t:null}).s.push(s);o.attachShader.call(gl,p,s)}
  gl.bindAttribLocation=function(p,i,n){(p._z??={s:[],a:[],t:null}).a.push([i,n]);o.bindAttribLocation.call(gl,p,i,n)}
  gl.transformFeedbackVaryings=function(p,v,m){(p._z??={s:[],a:[],t:null}).t=[[...v],m];o.transformFeedbackVaryings.call(gl,p,v,m)}
  gl.linkProgram=function(p){const z=p._z,vf=z.s.map(s=>s._t);if(!vf[0]?.includes('gl_Position'))vf.reverse()
   const k=key(vf[0],vf[1],z.a,z.t);let w=done.get(k)?.pop()
   if(!w&&wait.get(k)?.length){const p=wait.get(k).pop();if(o.getProgramParameter.call(gl,p,gl.LINK_STATUS))w=p}   // nearly ready: quicker than starting again
   if(w){p._w=w;used.add(w._q);return}
   if(split){const q=later.find(q=>!used.has(q)&&key(text[q.s[0]],text[q.s[1]],q.a,q.t)===k);if(q){used.add(q);later.splice(later.indexOf(q),1);need.delete(q)}}   // built here and now: once is enough
   window.zanMiss++;if(window.zanNote)window.zanNote(vf,z.a,z.t)
   for(const s of z.s)if(s._late){s._late=false;o.compileShader.call(gl,s)}
   o.linkProgram.call(gl,p)}
  for(const n of ['getProgramParameter','getProgramInfoLog','useProgram','getUniformLocation','getUniformBlockIndex','uniformBlockBinding','getActiveUniform','getActiveUniforms','getActiveUniformBlockParameter','getActiveUniformBlockName','getAttribLocation','getActiveAttrib','getUniformIndices','getUniform','getFragDataLocation','validateProgram','getTransformFeedbackVarying']){
   const f=P[n];gl[n]=function(p,...a){return f.call(gl,p&&p._w||p,...a)}}
  gl.deleteProgram=function(p){if(p&&p._w)o.deleteProgram.call(gl,p._w);o.deleteProgram.call(gl,p)}
  // how many of the bout's are still missing: the loading screen before a bout waits for them (scripts/loading.gd)
  const need=new Set(later.filter(q=>L.indexOf(q)<bout)),got=q=>{need.delete(q);window.zanBout=need.size};got()
  if(split){const t=setInterval(()=>{if(!/^ZANSHIN/.test(document.title))return;clearInterval(t)
   setTimeout(()=>{try{localStorage.setItem('zanFirst',JSON.stringify({sign,i:[...used].map(q=>L.indexOf(q))}))}catch(e){}},2500)},500)}
  if(later.length)(async()=>{
   const nap=ms=>new Promise(r=>setTimeout(r,ms)),fly=[]
   while(later.length||fly.length){
    if(document.visibilityState==='hidden'){await nap(500);continue}
    // a bout is on the screen (scripts/quality.gd says so): only what a bout needs, one at a time; the rest waits for the menu
    while(later.length&&fly.length<(window.zanBusy?+(L.indexOf(later[0])<bout):4)){const e=make(later.shift());fly.push([...e,performance.now()]);(wait.get(e[1])||wait.set(e[1],[]).get(e[1])).push(e[0])}
    for(let n=fly.length-1;n>=0;n--){const [p,k,at]=fly[n]
     if(!o.getProgramParameter.call(gl,p,ext.COMPLETION_STATUS_KHR)&&performance.now()-at<20000)continue
     got(p._q);fly.splice(n,1);const l=wait.get(k),x=l.indexOf(p);if(x<0)continue   // the game has it already
     l.splice(x,1);if(o.getProgramParameter.call(gl,p,gl.LINK_STATUS))(done.get(k)||done.set(k,[]).get(k)).push(p)}
    await nap(fly.length?16:200)}
   tidy();window.zanAll=Math.round(performance.now()-t0);console.log('graphics all built:',window.zanAll,'ms')
  })().catch(()=>{window.zanBout=0})
  return `${[...done.values()].reduce((n,x)=>n+x.length,0)}/${list.length} in ${Math.round(performance.now()-t0)} ms`
 }catch(e){return 'failed '+e}
})()
window.zanWarm.then(r=>console.log('graphics prepared:',r))
