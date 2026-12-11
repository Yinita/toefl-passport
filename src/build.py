"""Build dist/toefl-passport.html from the sources in this folder.
Usage:  python build.py
"""
import os
import runpy
here = os.path.dirname(os.path.abspath(__file__))
runpy.run_path(os.path.join(here, 'build_supplement.py'))
runpy.run_path(os.path.join(here, 'build_official.py'))
order = ['data1.js','data2.js','data3.js','data4.js','data5.js','data6.js','app1.js','voice.js','app2.js','app3.js','app5.js','app6.js',
         'app7.js','app8.js','app9.js','app10.js','parse.js','app11.js','app12.js','app13.js','app14.js','motivation.js','progress-transfer.js','app4.js']
read = lambda f: open(os.path.join(here, f), encoding='utf-8').read()
html = read('shell.html').replace('/*CSS*/', read('style.css')).replace('/*JS*/', '\n'.join(read(f) for f in order))
out = os.path.join(here, '..', 'dist', 'toefl-passport.html')
open(out, 'w', encoding='utf-8').write(html)
print('wrote', os.path.normpath(out), len(html.encode('utf-8')), 'bytes')

open(os.path.join(here, "..", "dist", "index.html"), "w", encoding="utf-8").write(html)
