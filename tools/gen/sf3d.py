"""Photo -> textured GLB through the Stable Fast 3D Space. Usage: sf3d.py <name>=<photo> ..."""
import os, shutil, sys, time
from gradio_client import Client, handle_file

OUT = os.environ.get('GEN_OUT', 'gen-out')
os.makedirs(OUT, exist_ok=True)
for arg in sys.argv[1:]:
    name, photo = arg.split('=', 1)
    t0 = time.time()
    try:
        c = Client('stabilityai/stable-fast-3d', verbose=False)
        pre, glb = c.predict(handle_file(photo), 0.85, 'None', -1, 2048, api_name='/run_button')
        shutil.copy(pre, f'{OUT}/{name}_sf3d_pre.png'); shutil.copy(glb, f'{OUT}/{name}_sf3d.glb')
        print(name, 'OK', round(time.time() - t0), 's', os.path.getsize(f'{OUT}/{name}_sf3d.glb') // 1024, 'KB', flush=True)
    except Exception as e:
        print(name, 'FAIL', round(time.time() - t0), 's', str(e)[:300], flush=True)
