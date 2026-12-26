// Bundle a self-contained, offline playable HTML with no external dependencies.
const fs = require('node:fs'), path = require('node:path');
const read = (p, enc='utf8') => fs.readFileSync(path.join(__dirname,p),enc);
const output = process.argv[2] || path.join(__dirname,'Music-Playing-Yellow-Trucks.html');
let html = read('index.html')
  .replace(/<script src="([^"]+)"><\/script>/g, (_,name) => '<script>\n'+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace(/url\('([^']+\.(woff2|ttf))'\)/g,(_,p,ext)=>"url('data:font/"+ext+";base64,"+read(p,'base64')+"')");
const licenses=['THREE-LICENSE.txt','Barlow-Condensed-OFL.txt','ConvoyTC-OFL.txt'].map(f=>read('vendor/'+f)).join('\n');
html=html.replace('</body>',()=>'<script type="text/plain" id="licenses">\n'+licenses+'\n</script>\n</body>');
fs.writeFileSync(output,html);
console.log(path.resolve(output),fs.statSync(output).size,'bytes');
