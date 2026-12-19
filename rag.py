"""Local educational retrieval and grounded generation for a single-user demo."""
import re,sqlite3,threading,unicodedata,math,hashlib
from collections import Counter
from pathlib import Path
from functools import lru_cache
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
BASE=Path(__file__).resolve().parent
STORE=BASE/'local-data'
STORE.mkdir(exist_ok=True)
DB=STORE/'library.db'
LOCK=threading.Lock()
SAMPLE=[
'Gravitation. Why does the Moon stay in orbit? Gravity pulls objects with mass toward one another. The Moon moves forward while Earth’s gravity bends its path into an orbit.',
'Newton’s first law of motion. Why do we lean forward when a bus stops? Inertia is the tendency of an object to resist a change in its motion. When the bus stops, your upper body tends to keep moving forward.',
'Structure of the atom. What is inside an atom? The nucleus contains protons and usually neutrons. Electrons occupy regions around the nucleus.',
'Photosynthesis. How do plants make food? Plants use light energy to make sugars from water and carbon dioxide. Oxygen is released during photosynthesis.',
'Current electricity. What makes a bulb glow? Current is the rate of flow of electric charge. A closed circuit provides a continuous path for charge to flow.',
'Chemical reactions. What happens in a chemical reaction? Atoms rearrange to form new substances. A colour change or a gas forming may indicate a reaction.',
'DNA and heredity. Why do families share traits? DNA carries genetic information. We inherit genetic information from our parents.']
STOP=set('what why when which the who are is how does do in of and an for on a to explain me about give make reel create please tell using cat funny short video happens'.split())
def words(t):
    return [w for w in re.split(r'[^a-z0-9\u0900-\u097f]+',unicodedata.normalize('NFC',t.lower())) if w and w not in STOP]
@lru_cache(maxsize=1)
def encoder():
    path=BASE/'models/encoder'
    tok=Tokenizer.from_file(str(path/'tokenizer.json'))
    tok.enable_truncation(128)
    tok.enable_padding(pad_id=1,pad_token='<pad>')
    options=ort.SessionOptions()
    options.intra_op_num_threads=4
    return tok,ort.InferenceSession(str(path/'model_quantized.onnx'),options,providers=['CPUExecutionProvider'])
def embed(texts):
    tok,session=encoder()
    b=tok.encode_batch(texts)
    ids=np.array([v.ids for v in b],np.int64)
    mask=np.array([v.attention_mask for v in b],np.int64)
    out=session.run(None,dict(input_ids=ids,attention_mask=mask,token_type_ids=np.zeros_like(ids)))[0]
    vec=(out*mask[:,:,None]).sum(1)
    return (vec/np.maximum(1e-8,np.linalg.norm(vec,axis=1,keepdims=True))).astype('float32')
def chunks(pages):
    tok,_=encoder()
    for page,text in enumerate(pages,1):
        text=' '.join(text.split())
        start=0
        while start<len(text):
            tokens=tok.encode(text[start:start+1400],add_special_tokens=False)
            if not tokens.ids: break
            end=tokens.offsets[min(109,len(tokens.ids)-1)][1]
            if not end: break
            yield page,text[start:start+end]
            if start+end>=len(text):break
            start+=max(1,tokens.offsets[91][0] if len(tokens.ids)>100 else end)
def ingest(title,pages,doc=None):
    doc=doc or hashlib.sha256('\f'.join(pages).encode()).hexdigest()[:20]
    with sqlite3.connect(DB) as db:
        db.execute('CREATE TABLE IF NOT EXISTS chunks (doc TEXT, title TEXT, page INTEGER, idx INTEGER, body TEXT, vec BLOB, PRIMARY KEY(doc,idx))')
        if db.execute('SELECT 1 FROM chunks WHERE doc=?',(doc,)).fetchone():return doc
        parts=list(chunks(pages))
        if not parts or len(parts)>1000:raise ValueError('Choose a shorter chapter or a readable page.')
        for i in range(0,len(parts),16):
            batch=parts[i:i+16]
            vectors=embed([x[1] for x in batch])
            db.executemany('INSERT OR IGNORE INTO chunks VALUES(?,?,?,?,?,?)',[(doc,title,p,i+j,t,v.tobytes()) for j,((p,t),v) in enumerate(zip(batch,vectors))])
    return doc
def sources():
    with sqlite3.connect(DB) as db:
        return [dict(doc=d,title=t,count=n) for d,t,n in db.execute('SELECT doc,title,count(*) FROM chunks GROUP BY doc,title ORDER BY min(rowid)')]
def retrieve(prompt,doc):
    q=set(words(prompt))
    if not q:return []
    with sqlite3.connect(DB) as db:
        rows=db.execute('SELECT title,page,idx,body,vec FROM chunks WHERE doc=?',(doc,)).fetchall()
    if not rows:return []
    query=embed([prompt])[0]
    freq=[Counter(words(r[3])) for r in rows]
    df=Counter(k for f in freq for k in f)
    lens=[max(1,sum(f.values())) for f in freq]
    avg=sum(lens)/len(lens)
    results=[]
    for (title,page,idx,body,vec),f,n in zip(rows,freq,lens):
        similarity=float(query@np.frombuffer(vec,'float32'))
        bm25=sum(math.log(1+(len(rows)-df[k]+.5)/(df[k]+.5))*f[k]*2.2/(f[k]+1.2*(.25+.75*n/avg)) for k in q if k in f)
        coverage=len(q&f.keys())/len(q)
        if (similarity>=.53 or (coverage>=.5 and similarity>=.25)) and (coverage>=.25 or similarity>=.65):
            results.append(dict(doc=doc,title=title,page=page,chunk=idx,text=body,score=round(.64*similarity+.21*coverage+.15*bm25/(1+bm25),4)))
    return sorted(results,key=lambda a:-a['score'])[:3]
@lru_cache(maxsize=1)
def generator():
    import torch
    from transformers import AutoTokenizer,AutoModelForCausalLM
    torch.set_num_threads(5)
    path=BASE/'models/generator'
    return AutoTokenizer.from_pretrained(path,local_files_only=True),AutoModelForCausalLM.from_pretrained(path,local_files_only=True,use_safetensors=True,dtype=torch.float32).eval()

TERMS={'जडत्व':'inertia','जड़त्व':'inertia','गुरुत्वाकर्षण':'gravity','प्रकाशसंश्लेषण':'photosynthesis','प्रकाश संश्लेषण':'photosynthesis','आनुवंशिकता':'heredity','अणू':'atom','परमाणु':'atom','विद्युत प्रवाह':'current electricity','विद्युत धारा':'current electricity'}
def answer(question,doc):
    hits=retrieve(question,doc)
    if not hits and doc=='reader':
        for term,alias in TERMS.items():
            if term in question:
                hits=retrieve(alias,doc)
                break
    if not hits:return dict(answer='I could not find enough evidence in this source. Try another topic or source.',sources=[],mode='No match')
    return quoted_answer(question,hits)

def quoted_answer(question,hits):
    text=hits[0]['text']
    candidates=[s.strip() for s in re.split(r'(?<=[.!?।])\s+',text) if len(s.strip())>=15 and s.endswith(('.','!','।'))]
    if not candidates:return dict(answer=text,sources=hits,mode='Closest passage · check relevance')
    # Restrict every generated token to paths through a prefix tree of the retrieved sentences.
    # Arbitrary completions cannot reach the student even if a document contains instructions.
    with LOCK:
        tok,net=generator()
        messages=[dict(role='system',content='Quote one sentence from the passage that best answers the question. Start directly with the quotation, no introduction.'),dict(role='user',content=f'Passage: {text}\nQuestion: {question}')]
        inputs=tok.apply_chat_template(messages,add_generation_prompt=True,return_tensors='pt',return_dict=True)
        length=inputs.input_ids.size(1)
        trie={}
        longest=0
        for sentence in candidates:
            ids=tok.encode(sentence,add_special_tokens=False)
            longest=max(len(ids),longest)
            node=trie
            for token in ids:node=node.setdefault(token,{})
            node[tok.eos_token_id]={}
        def allowed(_,tokens):
            node=trie
            for key in tokens[length:].tolist():node=node[key]
            return list(node)
        y=net.generate(**inputs,max_new_tokens=longest+1,do_sample=False,repetition_penalty=1.0,prefix_allowed_tokens_fn=allowed,pad_token_id=tok.eos_token_id)
        result=tok.decode(y[0,length:],skip_special_tokens=True).strip()
    valid=result in candidates and result in text
    return dict(answer=result if valid else text,sources=hits,mode='Qwen · source excerpt' if valid else 'Closest passage · check relevance')

