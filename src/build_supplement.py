"""Generate the supplemental JS bank and printable reference from content/supplement-2026.json."""
import json
from pathlib import Path
from html import escape as e
root=Path(__file__).resolve().parent.parent
m=json.loads((root/'content/supplement-2026.json').read_text())
js='/* Original exercises. External copyrighted resources are linked, not reproduced. */\nconst SUPPLEMENT = '+json.dumps(m,ensure_ascii=False)+';\nconst SUPPLEMENT_RANGES = {};\n'
js+='''for (const [mode, levels] of Object.entries(SUPPLEMENT.questions)) {
  SUPPLEMENT_RANGES[mode] = {};
  for (const [diff, rows] of Object.entries(levels)) {
    const from = DATA[mode][diff].length;
    SUPPLEMENT_RANGES[mode][diff] = {from, to:from + rows.length};
    if (mode === "ctw") {
      DATA[mode][diff].push(...rows.map(row => row.text));
      DATA.ctwZh[diff].push(...rows.map(row => row.zh));
    } else DATA[mode][diff].push(...rows);
  }
}
'''
(root/'src/data5.js').write_text(js)
names=dict(ctw='补全单词',rdl='日常阅读',rap='学术阅读',lcr='听音选回应',lcv='校园对话',lan='通知广播',lat='学术讲座',bas='连词成句',eml='写邮件',acd='学术讨论',rep='听后复述',int='模拟面试')
levels=dict(n='Normal · 基础',h='Hard · 进阶',x='Extreme · 挑战')
def para(t):return '<p>'+e(t).replace('\n','<br>')+'</p>'
def link(url,label):return f'<a href="{e(url,quote=True)}" target="_blank" rel="noopener">{e(label)}</a>'
def count(k,rs):return sum(10 if k=='ctw' else len(r['lines']) if k=='rep' else 1 if k in ['bas','lcr','eml','acd'] else len(r['qs']) for r in rs)
parts=['''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>托福护照 · 新增仿真题与解析</title><style>
:root{color-scheme:light}body{font:16px/1.8 system-ui,sans-serif;max-width:1000px;margin:30px auto;padding:0 24px;color:#173a38;background:#fafcfb}h1,h2,h3{line-height:1.3}a{color:#126d67}article,section{background:white;border:1px solid #d6e6e1;border-radius:12px;padding:22px;margin:18px 0}article{break-inside:avoid}summary{cursor:pointer;font-weight:bold}details{background:#edf7f3;padding:12px;border-radius:8px;margin-top:12px}small,.muted{color:#526c66}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #d6e6e1;padding:8px;text-align:left}button{padding:9px 18px;cursor:pointer}li{margin:6px 0}.blank{letter-spacing:2px;color:#17695f;font-weight:bold}.source{font-size:13px;overflow-wrap:anywhere}@media print{body{margin:0;background:white;font-size:11pt}button,nav{display:none}article,section{border-color:#bbb;padding:12px}details{background:white}a{color:inherit}}
</style><header><h1>托福护照 · 新增仿真题与解析</h1><p>2026-11-09 补充版 · 81 份材料或独立题 · 228 个作答项 · 三档人工分级</p><p>'''+e(m['notice'])+'''</p><p>计数方式：补全单词按缺词、阅读和听力按选择题、复述按句、面试按问题计；邮件和讨论各计一个任务。不是 228 套模考。</p><nav><a href="toefl-passport.html">返回游戏</a> · <a href="#sources">官方与第三方资源</a> · <a href="supplement-2026.json" download>下载结构化题库 JSON</a></nav><p><button onclick="document.querySelectorAll('details').forEach(x=>x.open=true)">展开全部答案</button> <button onclick="window.print()">打印当前内容</button></p></header>''']
parts.append('<section><h2>新增量</h2><table><tr><th>题型</th><th>基础</th><th>进阶</th><th>挑战</th><th>合计作答项</th></tr>')
for k,v in m['questions'].items():parts.append('<tr><td>'+link('#'+k,names[k])+'</td>'+''.join(f'<td>{count(k,v[d])}</td>' for d in levels)+f'<td>{sum(count(k,rs) for rs in v.values())}</td></tr>')
parts.append('</table></section>')
for k,v in m['questions'].items():
 parts.append(f'<h2 id="{k}">{names[k]}</h2>')
 for d,rs in v.items():
  for r in rs:
   parts.append(f'<article><h3>{e(levels[d])} · {e(r.get("h",r.get("title",r.get("place",r.get("topic",names[k])))))}</h3><p class="source">原创仿真 · {e(r["id"])}</p>')
   if k=='ctw':
    import re
    parts.append(para(re.sub(r'\{([^|{}]*)\|([^{}]*)\}',lambda x:x[1]+'_'*len(x[2]),r['text'])))
    answers=re.findall(r'\{([^|{}]*)\|([^{}]*)\}',r['text'])
    parts.append('<details><summary>十个缺词答案与译文</summary>'+para('；'.join(f'{a+b}（补 {b}）' for a,b in answers))+para(r['zh'])+'</details>')
   elif k=='bas':
    parts.extend([para('A: '+r['p']),para('B: '+r['tmpl']),para('词块：'+' / '.join(reversed(r['chunks']))),'<details><summary>答案与语法解析</summary>'+para(r['a'])+para(r['x'])+'</details>'])
   elif k in ['eml','acd']:
    if k=='eml':parts.extend([para('To: '+r['to']),para(r['sit']),'<ul>'+''.join('<li>'+e(x)+'</li>' for x in r['tasks'])+'</ul>'])
    else:parts.extend([para('Professor: '+r['prof']),para(r['s1'][0]+': '+r['s1'][1]),para(r['s2'][0]+': '+r['s2'][1])])
    parts.append('<details><summary>参考示例与任务要点（非唯一答案，未经 ETS 评分）</summary>'+para(r['sample'])+'<ul>'+''.join('<li>'+e(x)+'</li>' for x in r['checks'])+'</ul></details>')
   elif k=='rep':parts.append(para('场景：'+r['who'])+'<ol>'+''.join('<li>'+e(x)+'</li>' for x in r['lines'])+'</ol>'+para('练习建议：先让浏览器朗读，再复述并核对。这里的文本就是复述核对原文；发音请录音回听。'))
   elif k=='int':
    for i,s in enumerate(r['qs']):parts.append(para(f'Q{i+1}. {s}')+'<details><summary>参考思路与示例</summary>'+para(r['outlines'][i])+para(r['samples'][i])+'</details>')
   else:
    if k in ['rdl','rap']:parts.append(para(r['t']))
    elif k!='lcr':parts.append('<details><summary>听力原文（先在游戏中听音作答）</summary>'+''.join(para(a+': '+b) for a,b in r['lines'])+'</details>')
    for z in ([dict(q=r['s'],o=r['o'],a=r['a'],x=r['x'])] if k=='lcr' else r['qs']):
     parts.append(para(z['q'])+'<ol type="A">'+''.join('<li>'+e(o)+'</li>' for o in z['o'])+'</ol><details><summary>答案与解析</summary>'+para('ABCD'[z['a']]+'. '+z['o'][z['a']])+para(z['x'])+'</details>')
   parts.append('</article>')
parts.append('<section id="sources"><h2>官方与第三方资源</h2><p>核查日期：2026-11-09。仅提供原站入口；第三方资源在本页仅提供原站入口；主网站另有从你的本地资料转换的 7 套官方题和 MP3。原 PDF 没有重复打包。官方 PDF 为纸面练习，不完整复现机考。阅读、听力答案见各套 PDF；写作、口语需对照评分标准。音频 ZIP 下载后解压播放。</p>')
for r in m['official_sets']:parts.append(para(r['name']+' · '+r['kind'])+link(r['pdf'],'官方 PDF')+' · '+link(r['audio'],'配套音频 ZIP'))
for r in m['resources']:parts.append(para(r['kind']+' · ')+link(r['url'],r['name'])+para(r['note']))
parts.append('</section><script>addEventListener("beforeprint",()=>document.querySelectorAll("details").forEach(x=>x.open=true));</script></html>')
(root/'dist/supplement-reference.html').write_text('\n'.join(parts))
(root/'dist/supplement-2026.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('built supplemental bank, reference and JSON')
