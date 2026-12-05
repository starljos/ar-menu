"""Photo -> textured GLB through the public TRELLIS Space. Usage: trellis.py <name>=<photo> ..."""
import os, shutil, sys, time
from gradio_client import Client, handle_file

OUT = os.environ.get('GEN_OUT', 'gen-out')
os.makedirs(OUT, exist_ok=True)
for arg in sys.argv[1:]:
    name, photo = arg.split('=', 1)
    t0 = time.time()
    try:
        c = Client('trellis-community/TRELLIS', verbose=False)
        try: c.predict(api_name='/start_session')
        except Exception as e: print(name, 'start_session:', str(e)[:120], flush=True)
        pre = c.predict(handle_file(photo), api_name='/preprocess_image')
        shutil.copy(pre, f'{OUT}/{name}_pre.png')
        res = c.predict(handle_file(pre), [], 0, 7.5, 12, 3.0, 12, 'stochastic', 0.9, 2048, api_name='/generate_and_extract_glb')
        glb = res[2] or res[1]
        shutil.copy(glb, f'{OUT}/{name}.glb')
        vid = res[0].get('video') if isinstance(res[0], dict) else res[0]
        if vid: shutil.copy(vid, f'{OUT}/{name}.mp4')
        print(name, 'OK', round(time.time() - t0), 's', os.path.getsize(f'{OUT}/{name}.glb') // 1024, 'KB', flush=True)
    except Exception as e:
        print(name, 'FAIL', round(time.time() - t0), 's', str(e)[:300], flush=True)
