"""Small regression suite, run against the local server using original example material."""
import pymupdf as pdf
import requests
from PIL import Image, ImageFont, ImageDraw
import io
def post(url,**kw):
    res=requests.post('http://127.0.0.1:8765/api/'+url,headers={'X-Vidya':'local'},timeout=120,**kw)
    res.raise_for_status()
    return res.json()
book=pdf.open()
for text in ['A lever is a simple machine. A lever pivots around a fulcrum.', 'Evaporation is the change from a liquid to a gas at the surface of the liquid. Water evaporates faster in warm dry air.']:
    book.new_page().insert_textbox((72,72,510,240),text)
doc=post('sources',files={'file':('Demo - Simple machines and water.pdf',book.tobytes())})['doc']
img=Image.new('RGB',(1450,170),'white')
ImageDraw.Draw(img).text((20,55),'Plants use sunlight to make food during photosynthesis.',font=ImageFont.truetype('arial.ttf',48),fill='black')
buf=io.BytesIO()
img.save(buf,format='PNG')
photo=post('sources',files={'file':('Demo - Plants.png',buf.getvalue())})
assert 'photosynthesis' in photo['preview']
for source,q,page in [(doc,'What is evaporation?',2),(doc,'What is a lever?',1),(photo['doc'],'How do plants make food?',1),('reader','What is inertia?',2),('reader','Who won the world cup?',0),(doc,'Why does the Moon orbit Earth?',0)]:
    result=post('ask',json={'doc':source,'question':q})
    print(q,result['mode'],result['answer'],flush=True)
    if page:
        first=result['sources'][0]
        assert first['doc']==source and first['page']==page and result['answer'] in first['text']
    else:assert result['sources']==[]

