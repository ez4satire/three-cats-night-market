'use strict'
const root=new URL(self.registration.scope)
const prefix='detective:'+root.pathname
const version=prefix+'df99c0a2cf05'
const paths=["media/webp0.webp?v=0196540f19b9","media/webp1.webp?v=01bf95b4ea7f","media/webp2.webp?v=1fcc78b8541f","media/webp3.webp?v=c3e887e061a9","media/webp4.webp?v=e18679a82a08","media/webp5.webp?v=308e1e05619b","media/webp6.webp?v=bed19a40a140","media/webp7.webp?v=82fa23a95351","media/webp8.webp?v=024d2333f364","media/webp9.webp?v=69a652072d9b","media/webp10.webp?v=68428c507c60","media/webp11.webp?v=c0f2fa06a98d","media/webp12.webp?v=457b9e705ea7","media/webp13.webp?v=aa4bddcae7c7","media/webp14.webp?v=3719e30614cd","media/webp15.webp?v=76b8f0dbd934","media/webp16.webp?v=57266c7a66a3","media/webp17.webp?v=be3e19c4e12c","media/webp18.webp?v=4b29e86e7cf6","media/mp419.mp4?v=4210a6617dec","media/mp420.mp4?v=c4b7134deb7e","media/mp421.mp4?v=9008e11c1929","media/mp422.mp4?v=94c822f40953","media/mp423.mp4?v=ec0086ef3e06","media/mp424.mp4?v=5bf780d9b67b","media/mp425.mp4?v=ddc00e2fd3a4","media/mp426.mp4?v=415a522a0efa","media/mp427.mp4?v=8b46196834f0","media/mp428.mp4?v=e011e37f0f2a","media/mp429.mp4?v=cada9ebd5aee","media/mp430.mp4?v=5fe33cc5a37c","media/wav31.wav?v=f526ace5e111","media/wav32.wav?v=d4ec1351d4e4","media/wav33.wav?v=06eb6ab28ab5","media/wav34.wav?v=fda112535dd9","media/wav35.wav?v=927240ac5f37","media/wav36.wav?v=48eed1ec3380","media/wav37.wav?v=6b7714e0e7e2","media/wav38.wav?v=51da4283eb46","media/wav39.wav?v=ee83788956b9","media/wav40.wav?v=69572d423dfe","media/wav41.wav?v=3fa0faa6880e","media/wav42.wav?v=0cdb4d2554b1","media/wav43.wav?v=6456b07b8efa","media/wav44.wav?v=79eaa17d8ec0","media/wav45.wav?v=de743404beaa","media/wav46.wav?v=eb91a94d0fb5","media/wav47.wav?v=d0afbc199b43","media/mp419.webp?v=fa0b2c245560","media/mp420.webp?v=c7755980648c","media/mp421.webp?v=d209c722f304","media/mp422.webp?v=db1d790a26c7","media/mp423.webp?v=a2ef18a70dbe","media/mp424.webp?v=33d1434a7f97","media/mp425.webp?v=7c3bdff3328f","media/mp426.webp?v=d53321770320","media/mp427.webp?v=4d574cbcac39","media/mp428.webp?v=fbed42e1f827","media/mp429.webp?v=68f792e18d18","media/mp430.webp?v=def45d6dcab4","apple-touch-icon.png","icon-192.png","icon-512.png","manifest.webmanifest"].map(path=>new URL(path,root).href)
const entry=new URL('index.html',root).href
function suitable(res){return res.status===200&&!res.redirected&&res.type!=='opaque'}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 const res=await fetch(entry,{cache:'reload',redirect:'error'})
 if(!suitable(res)||!(res.headers.get('content-type')||'').includes('text/html'))throw Error('Page not available')
 await cache.put(entry,res)
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await clients.claim()
})()))
async function partial(req,res){
 const range=req.headers.get('Range')
 if(!range)return res
 const m=/^bytes=(\d*)-(\d*)$/i.exec(range)
 if(!m)return fetch(req)
 const bytes=await res.arrayBuffer(),size=bytes.byteLength
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
 const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1
 if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(bytes.slice(start,end+1),{status:206,headers:{
  'Content-Type':res.headers.get('Content-Type'),'Content-Length':String(end-start+1),
  'Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${size}`
 }})
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==root.origin)return
 const key=url.origin+url.pathname
 const nav=req.mode==='navigate'&&(key===root.href||key===entry)
 if(!nav&&!paths.includes(req.url))return
 event.respondWith((async()=>{
  const cache=await caches.open(version).catch(()=>null)
  const saved=await cache?.match(nav?entry:req.url).catch(()=>null)
  if(saved)return partial(req,saved)
  const res=await fetch(req)
  if(cache&&suitable(res)&&!req.headers.get('Range'))await cache.put(nav?entry:req.url,res.clone()).catch(()=>{})
  return res
 })())
})
self.addEventListener('message',event=>{
 const port=event.ports[0]
 if(!port||!['pack','status'].includes(event.data))return
 event.waitUntil((async()=>{
  const cache=await caches.open(version)
  let n=0
  const queue=[entry,...paths]
  const save=async()=>{
   while(queue.length){
    const path=queue.shift()
    if(!await cache.match(path)){
     if(event.data==='status')continue
     const res=await fetch(path,{redirect:'error'})
     if(!suitable(res))throw Error('Incomplete media')
     await cache.put(path,res)
    }
    n++
    if(event.data==='pack')port.postMessage({pct:Math.floor(n*100/(paths.length+1))})
   }
  }
  await Promise.all([save(),save(),save()])
  port.postMessage({ready:n===paths.length+1})
 })().catch(()=>port.postMessage({error:true})))
})
