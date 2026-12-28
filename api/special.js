const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
export const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
async function derive(password,salt){
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256))
}
const reply=(status,message,extra={})=>Response.json({message,...extra},{status,headers:{'Cache-Control':'no-store'}})
export async function special(req,db,body,admin){
 if(!db)return reply(503,'Penyimpanan belum tersedia.')
 const row=await db.prepare('SELECT * FROM special WHERE id=1').first()
 const {password,invite,adminKey}=body
 if(admin){
  if(typeof adminKey!=='string'||await sha(adminKey.trim())!==row.admin)return reply(403,'Kunci admin salah.')
  if(typeof password!=='string'||password.trim().length<8||password.length>256||password.trim()!==password||password===adminKey.trim())return reply(400,'Gunakan password tersendiri, minimal 8 karakter, tanpa spasi di awal atau akhir.')
  const link=invite||row.invite
  if(link){
   let url
   try{url=new URL(link)}catch{}
   if(!url||url.origin!=='https://www.canva.com'||url.pathname!=='/brand/join'||!url.searchParams.get('token')||url.username||url.password)return reply(400,'Gunakan tautan undangan tim Canva yang valid.')
  }
  const salt=crypto.randomUUID()
  await db.prepare('UPDATE special SET salt=?,digest=?,invite=COALESCE(?,invite) WHERE id=1').bind(salt,await derive(password,salt),invite||null).run()
  return reply(200,link?'Password Akses Spesial tersimpan.':'Password tersimpan. Tambahkan tautan undangan agar akses bisa digunakan.')
 }
 if(!row.digest||!row.invite)return reply(503,'Belum tersedia')
 if(typeof password!=='string'||password.length>256)return reply(403,'Password salah')
 const now=Date.now(),ip=await sha(req.headers.get('CF-Connecting-IP')||'local')
 await db.prepare('DELETE FROM attempts WHERE expires <= ?').bind(now).run()
 const attempt=await db.prepare('INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET count=count+1 RETURNING count').bind(ip,now+300000).first()
 if(attempt.count>10)return reply(429,'Tunggu 5 menit sebelum mencoba lagi.')
 if(await derive(password,row.salt)!==row.digest)return reply(403,'Password salah')
 return reply(200,'OK',{url:row.invite})
}
