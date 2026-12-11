"""Build the playable official data from the user's converted local collection."""
import json
from pathlib import Path
root=Path(__file__).resolve().parent.parent
sets=json.loads((root/'content/official-tests.json').read_text())
(root/'src/data6.js').write_text('/* Converted from the user local practice collection. Copyright ETS. */\nconst OFFICIAL_TESTS='+json.dumps(sets,ensure_ascii=False).replace('</','<\\/')+';\n')
