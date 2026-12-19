# VidyaReel

Open [the local app](http://127.0.0.1:8765) in Chrome. If the server is stopped, run `python server.py` in the project folder. The included [standalone prototype](dist/index.html) can also be opened directly but does not have a Python reader or uploads for indexing.

## What to try

1. Swipe or scroll the student feed. Tap the speaker for browser narration, tap the reel to pause, or use Quick quiz. Like, Save, Ask and Lesson are available without navigating through a dashboard. Under Explore, search by teacher or topic. Missed questions are available in Quiz break. Science match pairs four terms with definitions.
2. In the top bar, change Student to Teacher. Choose Create reel, type “Inertia” or choose Photo or PDF. The first local model request can take a little while. Select a source and build a prompt. Review the passage, edit the script, choose media, and check the question and answer. The original AI Lesson Studio remains a separate simulation for long lessons.
3. In the Video step, expand Generate with Higgsfield for a Seedance 2.0 JSON request template. Use the prompt with an external provider if desired. The app never contacts Higgsfield or spends credits. Import the resulting MP4 on this step, preview it and continue. The quiz is a UI overlay shown at the end of playback. Without a clip, the app uses portrait artwork and timed lines. Audio depends on available browser speech voices. Voice availability varies across devices.
4. Post the reel and switch back to Student. In Admin, use Moderation to unpublish it. The Admin textbook inventory remains illustrative. Real source ingestion is in Teacher → Create reel → Photo or PDF.

## Local retrieval

The Python service indexes PDF text or Tesseract OCR from an English, Marathi or Hindi image. Use a readable JPG or PNG under 20 megapixels or a searchable PDF up to 100 pages, under 15 MB. Scanned PDF pages are skipped. Upload individual scans as images. Indexing stores extracted text, source names, page numbers, and multilingual MiniLM embeddings in local-data/library.db. Search ranks overlapping, page-preserving chunks within the chosen document using BM25, lexical coverage and cosine similarity. Qwen2.5-0.5B-Instruct uses constrained decoding to quote from the top passage. The model can choose an irrelevant sentence. Check source details and review all scripts, translations and quiz options. Low-scoring queries produce no match. Cross-language retrieval is experimental.

The seven-page science reader, sample lessons, OCR test page and test PDF use original demonstration material. They are not an official textbook. Reader topics map to curated starter scripts and quiz questions. Other pages provide excerpts and a fill-in-the-blank draft when possible. Topic, script and quiz can also be entered manually. There is no automatic translation of uploads.

## Data and limits

This is a local single-user prototype. Switching roles demonstrates workflows and is not authentication. Keep the service on loopback. Never upload confidential data. All demo roles can query all indexed documents. Browser storage holds posts, likes, saved items, game results and preferences. Imported video files use IndexedDB. Profiles, budget, generation jobs and dashboard metrics are demo data. Downloaded HTML files contain revision notes. Closing the server does not remove saved data. Clear browser site data and remove the local database only if you want to reset your copy.

## Source setup and checks

The shared workspace has the dependencies and model files already. On a new machine, use Node 22, Python 3.10, Chrome, and a virtual environment. Run these commands from the project folder.

```
npm ci
python -m pip install -r requirements.txt
python models_setup.py
npm run build
python server.py
```

Model downloads total about 1.13 GB plus runtime dependencies. The portable source archive omits models, node_modules and local data. The server serves the built HTML. Rebuild after editing React. In another terminal run `npm test` for standalone UI checks, `node verify-local.mjs` for the quiz, game and publishing flow, `node visual-check.mjs` for responsive screenshots and `python -X utf8 verify_rag.py` for the reader. The reader check adds two original example sources and uses Arial on Windows.

Model data comes from [multilingual MiniLM](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) and [Qwen2.5](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct). Refer to [Higgsfield's Seedance reference](https://open.higgsfield.ai/models/bytedance/seedance-2.0/reference-to-video/api-reference) before submitting media to a paid service.
