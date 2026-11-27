import { seed } from './seed.js';

const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
function authorized(request,secret){
  if(!secret)return false;
  const header=request.headers.get('authorization')||'';
  if(!header.startsWith('Basic '))return false;
  try{
    const decoded=atob(header.slice(6));
    const split=decoded.indexOf(':');
    if(split<0||decoded.slice(0,split)!=='gilvan')return false;
    const pass=decoded.slice(split+1);
    // Constant-time comparison for the shared password.
    const enc=new TextEncoder(),a=enc.encode(pass),b=enc.encode(secret);
    let diff=a.length^b.length;
    for(let i=0;i<Math.max(a.length,b.length);i++)diff|=(a[i]||0)^(b[i]||0);
    return diff===0;
  }catch{return false}
}
const unauthorized=()=>new Response('Log in om de ophaalplanner te openen.',{status:401,headers:{'www-authenticate':'Basic realm="Gilvan Ophaalplanner", charset="UTF-8"','cache-control':'no-store'}});
async function getState(db){
  let row=await db.prepare('SELECT revision, data FROM planner WHERE id = 1').first();
  if(!row){await db.prepare('INSERT OR IGNORE INTO planner(id,revision,data) VALUES(1,0,?)').bind(JSON.stringify(seed)).run();row=await db.prepare('SELECT revision,data FROM planner WHERE id = 1').first()}
  return {revision:Number(row.revision),items:JSON.parse(row.data)};
}
function validItems(items){return Array.isArray(items)&&items.length<=300&&items.every(x=>x&&typeof x.id==='string'&&x.id.length<90&&typeof x.name==='string'&&x.name.length>0&&x.name.length<=250&&['za','zo','wo'].includes(x.day)&&typeof x.done==='boolean'&&['time','place','contact','notes','photo'].every(k=>typeof(x[k]||'')==='string')&&String(x.photo||'').length<400&&(!x.photo||/^\/api\/photos\/[a-f0-9-]{36}$/.test(x.photo)))}
export default {
 async fetch(request,env){
  if(!authorized(request,env.PLANNER_PASSWORD))return unauthorized();
  const url=new URL(request.url),path=url.pathname;
  try{
   if(path==='/api/items'){
    if(request.method==='GET')return json(await getState(env.DB));
    if(request.method==='PUT'){
      const body=await request.json();
      if(!Number.isInteger(body.revision)||!validItems(body.items))return json({error:'Ongeldige planning'},400);
      const result=await env.DB.prepare('UPDATE planner SET data = ?, revision = revision + 1 WHERE id = 1 AND revision = ?').bind(JSON.stringify(body.items),body.revision).run();
      if(!result.meta.changes)return json({error:'Planning is intussen gewijzigd op een ander toestel',...(await getState(env.DB))},409);
      return json({ok:true,revision:body.revision+1});
    }
    return json({error:'Methode niet toegestaan'},405);
   }
   if(path==='/api/photos'&&request.method==='POST'){
     const ct=(request.headers.get('content-type')||'').split(';')[0].toLowerCase();
     if(!['image/jpeg','image/png','image/webp'].includes(ct))return json({error:'Gebruik JPG, PNG of WebP'},415);
     const bytes=await request.arrayBuffer();
     if(!bytes.byteLength||bytes.byteLength>5*1024*1024)return json({error:'Foto mag maximaal 5 MB zijn'},413);
     const key=crypto.randomUUID();
     await env.PHOTOS.put(key,bytes,{httpMetadata:{contentType:ct}});
     return json({photo:'/api/photos/'+key},201);
   }
   if(path.startsWith('/api/photos/')&&request.method==='GET'){
     const id=path.slice('/api/photos/'.length);
     if(!/^[a-f0-9-]{36}$/.test(id))return json({error:'Ongeldige foto'},400);
     const obj=await env.PHOTOS.get(id);
     if(!obj)return json({error:'Foto ontbreekt'},404);
     return new Response(obj.body,{headers:{'content-type':obj.httpMetadata?.contentType||'image/jpeg','cache-control':'private,max-age=3600','x-content-type-options':'nosniff'}});
   }
   if(path.startsWith('/api/'))return json({error:'Niet gevonden'},404);
   return env.ASSETS.fetch(request);
  }catch(err){console.error('Gilvan planner:',err);return json({error:'Serverfout. Probeer het opnieuw.'},500)}
 }
};
