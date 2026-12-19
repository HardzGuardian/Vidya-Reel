"""Fetch pinned model data only, without executing Hugging Face repository code."""
from pathlib import Path
import requests
ROOT=Path(__file__).resolve().parent/'models'
for folder,repo,rev,files in [
 ('encoder','Xenova/paraphrase-multilingual-MiniLM-L12-v2','2c4055b12046f11709e9df2c122e59ffbdc2f900',['tokenizer.json','onnx/model_quantized.onnx']),
 ('generator','Qwen/Qwen2.5-0.5B-Instruct','7ae557604adf67be50417f59c2c2f167def9a775',['config.json','tokenizer_config.json','tokenizer.json','generation_config.json','model.safetensors'])]:
 for name in files:
  dest=ROOT/folder/Path(name).name
  if dest.exists():continue
  dest.parent.mkdir(parents=True,exist_ok=True)
  tmp=dest.with_suffix('.part')
  with requests.get(f'https://huggingface.co/{repo}/resolve/{rev}/{name}',stream=True, timeout=120) as response:
   response.raise_for_status()
   with tmp.open('wb') as f:
    for piece in response.iter_content(1024*1024): f.write(piece)
   if tmp.stat().st_size!=int(response.headers.get('content-length',tmp.stat().st_size)):raise IOError(name)
  tmp.replace(dest)
  print('Ready',dest,flush=True)
