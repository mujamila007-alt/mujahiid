import {community} from './api/community.js'
import {special} from './api/special.js'
import storage from './api/supabase-storage.js'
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
 if(p==='/api/special')return json(410,'Layanan ditutup')
 if(p.startsWith('/api/')){
  try{return await backend(req,env,p)}catch{return json(400,'Permintaan gagal')}
 }
 if(!['GET','HEAD'].includes(req.method))return json(405,'Method')
 const asset=await env.ASSETS.fetch(req)
 if(!asset.headers.get('content-type')?.includes('text/html'))return asset
 const response=new Response(asset.body,asset)
 response.headers.set('Cache-Control','no-store')
 response.headers.set('X-Content-Type-Options','nosniff')
 response.headers.set('Referrer-Policy','no-referrer')
 response.headers.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'")
 return response
}}
