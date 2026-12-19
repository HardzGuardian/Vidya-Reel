"""Run only on loopback for a single trusted user."""
from pathlib import Path
import subprocess,io
from PIL import Image,ImageOps
import pymupdf as fitz
from fastapi import FastAPI, UploadFile,HTTPException,Request
from fastapi.responses import FileResponse,JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel,Field
import rag
import uvicorn
root=Path(__file__).resolve().parent
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
app.add_middleware(TrustedHostMiddleware,allowed_hosts=['127.0.0.1','localhost'])
@app.middleware('http')
async def restrict(request:Request,call_next):
    if request.url.path.startswith('/api/') and (request.headers.get('x-vidya')!='local' or request.headers.get('sec-fetch-site','same-origin')!='same-origin'):
        return JSONResponse({'detail':'Use the local app.'},403)
    if int(request.headers.get('content-length','0'))>16*1024*1024:return JSONResponse({'detail':'Choose a file under 15 MB.'},413)
    return await call_next(request)
@app.get('/')
def home():return FileResponse(root/'dist/index.html',headers={'Cache-Control':'no-store'})
@app.get('/api/sources')
def listing():return rag.sources()
@app.post('/api/sources')
def add(file:UploadFile,language:str='English'):
    try:
        raw=file.file.read(15*1024*1024+1)
        if len(raw)>15*1024*1024:raise ValueError('Choose a file under 15 MB.')
        if raw.startswith(b'%PDF'):
            with fitz.open(stream=raw,filetype='pdf') as pdf:
                if len(pdf)>100:raise ValueError('Upload a chapter of up to 100 pages.')
                pages=[page.get_text(sort=True) for page in pdf]
                if sum(map(len,pages))>250000:raise ValueError('Use a smaller chapter.')
        else:
            img=Image.open(io.BytesIO(raw))
            if img.width*img.height>20000000:raise ValueError('Image is too large.')
            img=ImageOps.exif_transpose(img).convert('RGB')
            img.thumbnail((2300,2300))
            buf=io.BytesIO()
            img.save(buf,format='PNG')
            code={'Marathi':'mar','Hindi':'hin'}.get(language,'eng')
            text=subprocess.run(['node',str(root/'ocr.cjs'),code],input=buf.getvalue(),capture_output=True,timeout=65,check=True,cwd=root).stdout.decode()
            pages=[text]
        if len(''.join(pages).strip())<12:raise ValueError('No readable text. Try a clear photo or a searchable PDF.')
        doc=rag.ingest((file.filename or 'Textbook')[:110],pages)
        preview=next(x for x in pages if x.strip())
        return dict(doc=doc,preview=' '.join(preview.split())[:400],skipped=sum(not x.strip() for x in pages))
    except ValueError as e:raise HTTPException(400,str(e))
    except Exception:raise HTTPException(400,'Could not read this file. Try a searchable PDF or a clear JPG or PNG.')
class Query(BaseModel):
    doc:str=Field(max_length=50)
    question:str=Field(min_length=1,max_length=400)
@app.post('/api/ask')
def ask(q:Query):return rag.answer(q.question,q.doc)
if __name__=='__main__':
    rag.ingest('VidyaReel Science reader (demo)',rag.SAMPLE,'reader')
    uvicorn.run(app,host='127.0.0.1',port=8765)

