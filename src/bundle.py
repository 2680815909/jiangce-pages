"""Build the hosted, local and portable editions using only local resources."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
import re,base64
root=Path(__file__).parent
p=root/'dist'
def body(f):return (p/f).read_text()
def base(f):
 mime='image/svg+xml' if '.svg' in f else 'image/webp'
 return 'data:'+mime+';base64,'+base64.b64encode((p/f).read_bytes()).decode('ascii')
html=(root/'template.html').read_text().replace('seal.svg',base('seal.svg'))
css=body('style.css')
for filename in ('hills.webp','portraits.webp'):
 css=css.replace('url('+filename+')','var(--'+filename[:-5]+')')
 css+='\n:root{--'+filename[:-5]+':url('+base(filename)+')}'
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
def inline(m):
 f=m.group(1)
 code=body(f)
 if f=='controls.js':
  for i in range(6):
   file='faces/'+str(i)+'.webp'
   code=code.replace(file,base(file))
 if f=='runner.js':
  worker=body('worker.js').split('\n',1)[1]
  code="const bundledRunner=Array.from(document.querySelectorAll('script[data-sim]'),s=>s.textContent).join('\\n;\\n')+'\\n;'+document.getElementById('workerBody').textContent;\n"+code
  return '<script type="text/plain" id="workerBody">'+worker+'</script><script>'+code+'</script>'
 return '<script'+(' data-sim' if f not in ('controls.js','app.js','transfer.js','snapshot.js','ratings.js','study.js','research.js') else '')+'>'+code+'</script>'
html=re.sub(r'<script src="(.+?)"></script>',inline,html)
offline=html.replace('<!--FALLBACK-->','')
hosted=html.replace('<!--FALLBACK-->','<a href="jiangce.zip" download="jiangce.zip">下载离线包</a>').replace('<script data-sim>','<script>const hostedEdition=true</script><script data-sim>',1)
for file,text in [('offline.html',offline),('index.html',hosted)]: (p/file).write_text(text)
with ZipFile(p/'jiangce.zip','w') as z:
 z.writestr(ZipInfo('index.html'),offline.encode(),compress_type=ZIP_DEFLATED)
 z.writestr(ZipInfo('README.txt'),('将策 · 三国阵容推演\r\n\r\n请先解压整个文件，再使用新版 Edge、Chrome 或其他支持 JavaScript 的浏览器打开 index.html。无需账号，无需安装。\r\n微信、QQ 或系统文件预览可能不会执行网页脚本。请保存后用浏览器打开，如手机不支持打开本地网页，可在电脑上使用。\r\n阵容、战法、六边图和模拟计算均可离线使用。资料来源链接需要网络。记录只保存在当前浏览器，部分浏览器会限制本地文件存储。\r\n如需部署，在自己的静态网站空间上传 index.html 即可。结果为非官方模拟估算。').encode('utf-8-sig'),compress_type=ZIP_DEFLATED)
