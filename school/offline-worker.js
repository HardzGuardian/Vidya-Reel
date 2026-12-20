// The server fills in hashed JS and CSS paths. No API response passes through this cache.
const name = "vidya-shell-" + "__BUILD__"
const shell = ["/", ...__ASSETS__]
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(name)
  await cache.addAll(shell)
  await self.skipWaiting()
})()))
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith("vidya-shell-")&&key!==name) await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=="GET"||url.origin!==self.location.origin||!shell.includes(url.pathname))return
  event.respondWith((async()=>{
    try{return await fetch(event.request)}
    catch{const cache=await caches.open(name);return (await cache.match(url.pathname))||Response.error()}
  })())
})
