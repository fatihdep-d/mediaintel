import http from 'node:http'
import {readFile} from 'node:fs/promises'
const gate=process.env.MI_GATE
if(!gate)throw Error('Gunakan jalankan.cmd')
const types={css:'text/css',js:'text/javascript',jpg:'image/jpeg',woff2:'font/woff2',svg:'image/svg+xml'}
const server=http.createServer(async(req,res)=>{
 const host=req.headers.host
 if(!['127.0.0.1:5173','localhost:5173'].includes(host)||!/^\/(?![\\/])/.test(req.url))return res.writeHead(400).end()
 if(req.headers.origin && req.headers.origin!=='http://'+host)return res.writeHead(403).end()
 const path=req.url.split('?')[0]
 const policy={'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'"}
 const asset=path.match(/^\/assets\/([\w-]+)\.(css|js|jpg|woff2|svg)$/)
 if(asset){
 try{const buf=await readFile('.'+path);return res.writeHead(200,{...policy,'content-type':types[asset[2]],'cache-control':'no-cache'}).end(buf)}
 catch{return res.writeHead(404).end()}
 }
 const headers={host,'x-mi-gate':gate,connection:'close'}
 for(const k of ['content-type','content-length','accept','cookie','user-agent','accept-language','origin'])if(req.headers[k])headers[k]=req.headers[k]
 if(Number(headers['content-length'])>6*1024*1024)return res.writeHead(413).end('Berkas terlalu besar.')
 const proxy=http.request({host:'127.0.0.1',port:8000,path:req.url,method:req.method,headers},r=>{
 const h={...r.headers,...policy,'cache-control':'no-store'}
 delete h['x-powered-by'];delete h.server
 res.writeHead(r.statusCode,h)
 r.pipe(res)
 })
 proxy.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('Server redaksi tidak tersedia.')})
 req.pipe(proxy)
})
server.listen(5173,'127.0.0.1',()=>console.log('MediaIntelektual  http://127.0.0.1:5173  |  Laravel internal :8000  |  Ctrl+C untuk berhenti'))
