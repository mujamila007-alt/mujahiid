import {community} from './api/community.js'
import {special} from './api/special.js'
import storage from './api/supabase-storage.js'
const pages=['admin-blk','admin-metode-iklan','admin-verifikasi','blk','metode','verifikasi-canva']
const json=(status,error)=>Response.json({error:{message:error}},{status})
async function backend(req,env,path){
 if(req.method!=='POST')return json(405,'Gunakan POST')
 if(req.headers.get('origin')!==new URL(req.url).origin)return json(403,'Origin')
 if(path==='/api/supabase-storage'){
  if(!env.ADMIN_EMAILS?.split(',').some(x=>x.trim())||!env.SUPABASE_SECRET_KEY)return json(503,'Konfigurasi BLK belum lengkap')
  let response,status=200
  await storage({method:req.method,headers:{authorization:req.headers.get('authorization')},body:await req.text()},{status(n){status=n;return this},json(v){response=Response.json(v,{status})}},env)
  return response
 }
 if(!req.headers.get('content-type')?.includes('application/json'))return json(415,'JSON')
 const body=await req.json()
 if(path==='/api/special'||path==='/api/special/admin')return special(req,env.SPECIAL_DB,body,path.endsWith('/admin'))
 if(path!=='/api/chat')return json(404,'API')
 if(!env.GROQ_API_KEY)return json(503,'AI belum dikonfigurasi')
 const messages=body.messages
 if(!Array.isArray(messages)||messages.length>12||JSON.stringify(messages).length>18000)return json(400,'Pesan terlalu panjang')
 return fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+env.GROQ_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'openai/gpt-oss-20b',messages,max_tokens:650})})
}
export default {async fetch(req,env){
 let u=new URL(req.url),p=u.pathname
 if(p==='/grup-whatsapp'||p==='/api/whatsapp')return community(req,env.SPECIAL_DB,p==='/grup-whatsapp')
 if(p.startsWith('/api/')){
  try{return await backend(req,env,p)}catch{return json(400,'Permintaan gagal')}
 }
 if(!['GET','HEAD'].includes(req.method))return json(405,'Method')
 if(p==='/'||p==='/index.html')p='/metode/index.html'
 if(pages.includes(p.slice(1).replace(/\/$/,'')))p=p.replace(/\/$/,'')+'/index.html'
 const ext=p.split('.').pop()
 if(p==="/admin-verifikasi/index.html")return env.ASSETS.fetch(req)
 if((pages.some(x=>p==='/'+x+'/index.html')||['/index.html','/theme.css','/theme.js','/ai-web-config.js','/muja-ai.js','/admin-blk/supabase-config.js','/muja-ai-chat.html','/muja-ai-config.html','/muja-translate.html','/muja-visitor-counter.html'].includes(p))){
  try{
   const source=await fetch('https://raw.githubusercontent.com/mujamila007-alt/mujahiid/main'+p+'?release=a7f1f76',{cf:{cacheEverything:true,cacheTtl:60}})
   if(source.ok){
    const text=await source.text()
    if(['/metode/index.html','/verifikasi-canva/index.html','/theme.js'].includes(p)&&!text.includes('/grup-whatsapp'))return env.ASSETS.fetch(req)
    if(p==="/metode/index.html" && text.includes('data-youtube-verifikasi-link')) return env.ASSETS.fetch(req);
    if((p==='/metode/index.html' && !text.includes('/ocean.css?v=5')) || (p==='/verifikasi-canva/index.html' && !text.includes('/ocean.css?v=4'))) return env.ASSETS.fetch(req)
    if(p==="/metode/index.html" && text.includes('<form id="special" style="display:grid;')) return env.ASSETS.fetch(req)
    if(!/gsk_[a-z0-9]{20}|canva\.com\/brand\/join\?token=|sb_secret_|-----BEGIN .*PRIVATE KEY/i.test(text))
     return new Response(text,{headers:{'Content-Type':({html:'text/html',css:'text/css',js:'application/javascript'})[ext]+'; charset=utf-8','Cache-Control':'public,max-age=60','X-Muja-Source':'github'}})
   }
  }catch{}
 }
 return env.ASSETS.fetch(req)
}}
