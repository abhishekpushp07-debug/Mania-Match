import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const bundle=execFileSync(process.env.ESBUILD || 'esbuild',['app.mjs','--bundle','--minify','--format=iife','--target=es2020'],{encoding:'utf8'});
const data=(file,type)=>'data:'+type+';base64,'+readFileSync(file,'base64');
const css=readFileSync('style.css','utf8').replace('fredoka.woff2',data('fredoka.woff2','font/woff2')).replaceAll('sky.webp',data('sky.webp','image/webp'));
const html=readFileSync('index.html','utf8')
 .replace('title.webp',data('title.webp','image/webp'))
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="app.mjs"></script>',()=>'<script>'+bundle+'</script>')
 .replace('</body>',()=>'<!-- Fredoka\n'+readFileSync('OFL.txt','utf8')+'-->\n</body>');
writeFileSync('../Pop-Rally-v5.html',html);
