const {createWorker}=require('tesseract.js')
const fs=require('fs')
async function read(){
 const lang=process.argv[2]
 const worker=await createWorker(lang,1,{cacheMethod:"none", langPath:require('@tesseract.js-data/'+lang).langPath})
 try{const result=await worker.recognize(fs.readFileSync(0));process.stdout.write(result.data.text)}
 finally{await worker.terminate()}
}
read().catch(()=>process.exit(1))
