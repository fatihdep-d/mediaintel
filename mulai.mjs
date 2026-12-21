import {spawn,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {setTimeout as delay} from 'node:timers/promises'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const php=existsSync('C:/xampp/php/php.exe')?'C:/xampp/php/php.exe':'php'
const host='127.0.0.1'
for(const port of [5173,8000]){
 const check=createServer()
 check.listen(port,host)
 try{await once(check,'listening')}catch{console.error('Port '+port+' sedang digunakan. Periksa apakah aplikasi sudah berjalan.');process.exit(1)}
 check.close()
}
const env={...process.env,MI_GATE:randomBytes(32).toString('hex')}
const opts={env,cwd:'backend',windowsHide:true}
const init=spawnSync(php,['setup.php'],{...opts,stdio:'inherit'})
if(init.status!==0){console.error(init.error?.message||'Persiapan Laravel gagal.');process.exit(1)}
const back=spawn(php,['-d','display_errors=0','-d','upload_max_filesize=4M','-d','post_max_size=6M','-S',host+':8000','-t','public','router.php'],{...opts,stdio:['ignore','inherit','pipe']})
back.stderr.on('data',chunk=>{if(/error|failed/i.test(String(chunk)))console.error('Periksa backend/storage/logs untuk rincian kesalahan PHP.')})
let front,closing=false
function stop(code=0){
 if(closing)return
 closing=true
 for(const p of [front,back])if(p && p.exitCode===null)p.kill()
 process.exitCode=code
}
function watch(p){p.on('error',e=>{console.error(e.message);stop(1)});p.on('exit',()=>stop(1))}
watch(back)
process.on('SIGINT',()=>stop()); process.on('SIGTERM',()=>stop())
process.on('exit',()=>stop())
for(let i=0;i<80&&!closing;i++){
 try{
 const res=await fetch('http://127.0.0.1:8000/up',{headers:{'X-MI-Gate':env.MI_GATE},signal:AbortSignal.timeout(3000)})
 if(res.ok){
 front=spawn(process.execPath,['server.mjs'],{env,cwd:'frontend',stdio:'inherit',windowsHide:true})
 watch(front)
 console.log('phpMyAdmin XAMPP (Apache)  http://localhost/phpmyadmin/index.php?route=/database/structure&db=mediaintel')
 break
 }
 }catch{}
 await delay(150)
}
if(!front){console.error('Laravel tidak siap. Periksa log aplikasi.');stop(1)}

