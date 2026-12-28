import {sha} from './special.js'
const headers={'Cache-Control':'no-store, max-age=0','Referrer-Policy':'no-referrer'}
function whatsapp(value){
 try{
  const url=new URL(value)
  if(url.origin==='https://chat.whatsapp.com'&&!url.username&&!url.password&&/^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname))return url.href
 }catch{}
 return null
}
export async function community(req,db,redirect){
 const reply=(message,status=200,extra={})=>Response.json({message,...extra},{headers,status})
 try{
  if(req.method==='GET'||req.method==='HEAD'){
   const row=await db.prepare("SELECT url FROM community_links WHERE name='whatsapp'").first()
   const link=whatsapp(row?.url)
   if(!redirect)return reply('',200,{link:link||''})
   if(!link)return new Response('Tautan WhatsApp belum tersedia. Silakan hubungi admin.',{status:503,headers})
   return new Response(null,{status:302,headers:{...headers,Location:link}})
  }
  if(redirect||req.method!=='POST')return reply('Metode tidak tersedia.',405)
  if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.includes('application/json'))return reply('Permintaan ditolak.',403)
  const {adminKey,link}=await req.json()
  const row=await db.prepare('SELECT admin FROM special WHERE id=1').first()
  if(!row||typeof adminKey!=='string'||await sha(adminKey.trim())!==row.admin)return reply('Kunci admin salah.',403)
  const url=whatsapp(link)
  if(!url)return reply('Gunakan tautan undangan https://chat.whatsapp.com/…',400)
  await db.prepare("INSERT INTO community_links(name,url) VALUES('whatsapp',?) ON CONFLICT(name) DO UPDATE SET url=excluded.url").bind(url).run()
  return reply('Tautan WhatsApp tersimpan dan langsung berlaku.',200,{link:url})
 }catch{return reply('Layanan grup belum tersedia. Silakan coba lagi.',503)}
}
