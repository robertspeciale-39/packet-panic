process.env.PACKET_LOCAL='yes'
const game=require('./api/game'),fs=require('fs')
require('http').createServer(async(req,res)=>{
 res.json=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))}
 res.status=n=>{res.statusCode=n;return res}
 const path=req.url.split('?')[0]
 if(path==='/api/game'){
 let s='';for await(const b of req)s+=b
 try{req.body=JSON.parse(s)}catch{req.body={}}
 return game(req,res)
 }
 if(/^\/fonts\/(?:Jersey10-Regular|ChakraPetch-(?:Regular|Bold))\.woff$/.test(path)){
 res.setHeader('Content-Type','font/woff')
 return res.end(fs.readFileSync(__dirname+'/public'+path))
 }
 const file={'/victory.js':'victory.js','/hideout.png':'hideout.png','/':'index.html','/bank.csv':'bank.csv'}[path]
 if(typeof file!=='string'){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type',file==='victory.js'?'text/javascript; charset=utf-8':file==='hideout.png'?'image/png':file==='index.html'?'text/html; charset=utf-8':'text/csv')
 res.end(fs.readFileSync(__dirname+'/public/'+file))
}).listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))
