import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {start,state,pay,sign,event} from '../faux.mjs';
const R=path.resolve(import.meta.dirname,'../..'),D=R+'/dist',PORT=+process.argv[2]||4320;
if(process.argv[3]!=='vide'){const f=await start();if(process.env.VRAI_MOCK)process.env.STRIPE_API_BASE=process.env.VRAI_MOCK}
if(process.env.SANS)for(const k of ['RESEND_API_KEY','EMAIL_FROM','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','CRON_SECRET','VENTE_DIRECTE'])delete process.env[k];
const vj=JSON.parse(fs.readFileSync(R+'/vercel.json'));const csp=vj.headers.find(h=>h.source.startsWith('/((')).headers;
const T={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',json:'application/json',png:'image/png',jpg:'image/jpeg'};
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://localhost:'+PORT);const m=u.pathname.match(/^\/api\/(\w+)$/);
 if(m&&fs.existsSync(`${R}/api/${m[1]}.js`)){const c=[];for await(const x of q)c.push(x);const mod=await import(new URL(`../../api/${m[1]}.js`,import.meta.url));const h=mod[q.method];if(!h){s.writeHead(405);return s.end()}const r=await h(new Request(u,{method:q.method,headers:q.headers,body:q.method=='GET'?undefined:Buffer.concat(c)}));s.writeHead(r.status,Object.fromEntries(r.headers));return s.end(Buffer.from(await r.arrayBuffer()))}
 if(u.pathname=='/_pay'){const e=pay(u.searchParams.get('id'),u.searchParams.get('mail')||'client@example.com');s.end('ok');return}
 if(u.pathname=='/_mails'){s.end(JSON.stringify(state.mails));return}
 let p=decodeURIComponent(u.pathname);let f=D+p;if(p.endsWith('/'))f+='index.html';else if(!path.extname(p))f+='.html';let code=200;if(!fs.existsSync(f)){if(/^\/exemples\/[a-z0-9-]+$/.test(p)){s.writeHead(307,{location:p+'/'});return s.end()}f=D+'/404.html';code=404}
 const h={'content-type':T[path.extname(f).slice(1)]||'text/plain'};if(!p.startsWith('/exemples'))for(const x of csp)h[x.key]=x.value.replace('; upgrade-insecure-requests','');delete h['Strict-Transport-Security'];s.writeHead(code,h);s.end(fs.readFileSync(f))}).listen(PORT)
