const http=require('http'),fs=require('fs'),crypto=require('crypto');
const PASS=process.env.ADMIN_PASSWORD;
if(!PASS||PASS.length<8)throw new Error('ADMIN_PASSWORD (min 8 characters) set karein');
const KEY=crypto.createHash('sha256').update('session:'+PASS+(process.env.SESSION_SECRET||'')).digest();
let pool,ready;
async function connect(){
 const {Pool}=require('pg'),{Connector}=require('@google-cloud/cloud-sql-connector'),{GoogleAuth}=require('google-auth-library');
 const auth=new GoogleAuth({credentials:JSON.parse(process.env.GOOGLE_CREDENTIALS),scopes:['https://www.googleapis.com/auth/sqlservice.admin']});
 const opts=await new Connector({auth}).getOptions({instanceConnectionName:process.env.INSTANCE_CONNECTION_NAME,ipType:'PUBLIC'});
 return new Pool({...opts,user:process.env.DB_USER,password:process.env.DB_PASS,database:process.env.DB_NAME,max:3});
}
const q=async(sql,args=[])=>{let i=0;return (await pool.query(sql.replace(/\?/g,()=>'$'+ ++i),args)).rows};
async function init(){
 pool=pool||await connect();
 for(const t of ['settings(k TEXT PRIMARY KEY,v TEXT)','sections(id SERIAL PRIMARY KEY,title TEXT,pos INTEGER DEFAULT 0)','cards(id SERIAL PRIMARY KEY,section_id INTEGER,title TEXT,body TEXT,price TEXT,pos INTEGER DEFAULT 0)','fails(ip TEXT PRIMARY KEY,n INTEGER,t BIGINT)'])await q('CREATE TABLE IF NOT EXISTS '+t);
 if((await q('SELECT 1 FROM settings LIMIT 1')).length)return;
 for(const e of Object.entries({brand:'Lummora Tech',hero:'Aapka idea, har screen par',sub:'Website, web app, Android, iOS, Windows, Linux aur e-commerce. Hum banate, test karte aur handover dete hain.',button:'Project shuru karein',contact:'Phone / email admin se likhein',footer:'© Lummora Tech'}))await q('INSERT INTO settings VALUES(?,?)',e);
 const add=async(t,p,list)=>{const [{id}]=await q('INSERT INTO sections(title,pos) VALUES(?,?) RETURNING id',[t,p]);for(const [i,x] of list.entries())await q('INSERT INTO cards(section_id,title,body,price,pos) VALUES(?,?,?,?,?)',[id,x[0],x[1],x[2]||'',i])};
 await add('Hum kya banate hain',1,[['Website','Business, portfolio aur company websites.'],['Web app','Browser mein chalne wale custom software.'],['Android APK','Android phone ke liye app.'],['iOS app','iPhone aur iPad ke liye app.'],['Windows EXE','Desktop software.'],['Linux app','Linux ke liye software.'],['E-commerce','Online store: web app aur mobile app dono.'],['IT projects','Aapki zaroorat ke hisaab se project.']]);
 await add('Terms and conditions',2,[['Testing aur handover','Project ko successfully banakar testing ki jayegi. Client ke satisfied hone ke baad hi handover diya jayega.'],['Database','Project ka data SQL database mein rahega.'],['Extra charges','Domain aur baaki technology / third-party services ka charge customer ka hoga.']]);
 await add('Maintenance',3,[['Monthly','Har mahine maintenance.','₹900 / month'],['Yearly','12 mahine ka plan, ₹1,800 ki bachat.','₹9,000 / year']]);
}
const FIELDS={sections:['title','pos'],cards:['section_id','title','body','price','pos']};
const h=s=>crypto.createHash('sha256').update(String(s)).digest();
const send=(res,code,data,extra={})=>{res.writeHead(code,{'Content-Type':'application/json',...extra});res.end(JSON.stringify(data))};
async function handler(req,res){
 try{
  const u=new URL(req.url,'http://x'),p=u.searchParams.get('p'),url=p?'/api/'+p:u.pathname,m=req.method;
  if(m==='GET'&&url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(__dirname+'/public/index.html'))}
  if(!url.startsWith('/api/'))return send(res,404,{});
  let b={};
  if(m==='POST'){
   if(!(req.headers['content-type']||'').startsWith('application/json'))return send(res,415,{});
   if(req.body!==undefined)b=req.body;else{let raw='';for await(const d of req){raw+=d;if(raw.length>1e5)return send(res,413,{})}b=JSON.parse(raw||'{}')}
  }
  await (ready=ready||init().catch(e=>{ready=null;throw e}));
  if(m==='GET'&&url==='/api/content')return send(res,200,{settings:Object.fromEntries((await q('SELECT * FROM settings')).map(r=>[r.k,r.v])),sections:await q('SELECT * FROM sections ORDER BY pos,id'),cards:await q('SELECT * FROM cards ORDER BY pos,id')});
  if(m!=='POST')return send(res,404,{});
  const secure=process.env.VERCEL?'; Secure':'',cookie=(v,age)=>({'Set-Cookie':`sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure}`});
  const sign=x=>crypto.createHmac('sha256',KEY).update(x).digest('hex');
  if(url==='/api/login'){
   const ip=String(req.headers['x-real-ip']||req.socket.remoteAddress);
   const [f]=await q('SELECT * FROM fails WHERE ip=?',[ip]),recent=f&&Date.now()-Number(f.t)<9e5;
   if(recent&&f.n>=5)return send(res,429,{error:'15 minute baad try karein'});
   if(!crypto.timingSafeEqual(h(b.password),h(PASS))){await q('INSERT INTO fails VALUES(?,?,?) ON CONFLICT(ip) DO UPDATE SET n=excluded.n,t=excluded.t',[ip,recent?f.n+1:1,Date.now()]);return send(res,401,{error:'Password galat hai'})}
   await q('DELETE FROM fails WHERE ip=?',[ip]);const exp=String(Date.now()+36e5);
   return send(res,200,{ok:1},cookie(exp+'.'+sign(exp),3600));
  }
  const [,exp,sig]=/sid=(\d+)\.([a-f0-9]{64})/.exec(req.headers.cookie||'')||[];
  if(!(exp>Date.now()&&crypto.timingSafeEqual(h(sig),h(sign(exp)))))return send(res,401,{error:'Login karein'});
  if(url==='/api/logout')return send(res,200,{ok:1},cookie('',0));
  if(url==='/api/settings'){await q('INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',[String(b.k),String(b.v)]);return send(res,200,{ok:1})}
  const t=b.table;if(url!=='/api/item'||!Object.hasOwn(FIELDS,t))return send(res,404,{});
  if(b.remove){await q(`DELETE FROM ${t} WHERE id=?`,[b.id]);if(t==='sections')await q('DELETE FROM cards WHERE section_id=?',[b.id])}
  else{const f=FIELDS[t],v=f.map(k=>b.data[k]??'');
   if(b.id)await q(`UPDATE ${t} SET ${f.map(k=>k+'=?')} WHERE id=?`,[...v,b.id]);
   else await q(`INSERT INTO ${t}(${f}) VALUES(${f.map(()=>'?')})`,v)}
  send(res,200,{ok:1});
 }catch(e){console.error(e.message);send(res,500,{error:'Server ya database error'})}
}
handler.usePool=x=>{pool=x};
module.exports=handler;
if(require.main===module)http.createServer(handler).listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
