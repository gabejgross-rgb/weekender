const http=require('node:http'),fs=require('node:fs'),path=require('node:path');http.createServer((req,res)=>{const name=decodeURIComponent(req.url.split('?')[0]);if(name.startsWith('/share/')){
  require('./netlify/functions/shared.cjs').handler({path:name}).then(r=>res.writeHead(r.statusCode,r.headers).end(r.body))
  return
}
const file=path.join(__dirname,name==='/'?'index.html':name);if(!file.startsWith(__dirname+path.sep)){res.writeHead(403).end();return}fs.readFile(file,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':file.endsWith('.png')?'image/png':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':file.endsWith('.js')?'text/javascript':file.endsWith('.webmanifest')?'application/manifest+json':file.endsWith('.svg')?'image/svg+xml':'text/html'});res.end(e?'Not found':b)})}).listen(Number(process.env.PORT)||4173,'127.0.0.1',function(){console.log('Weekend Radar: http://localhost:'+this.address().port)});
