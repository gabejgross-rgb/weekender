const fs=require('node:fs');fs.mkdirSync('dist',{recursive:true});for(const f of ['index.html','app.js','sw.js','icon.svg','manifest.webmanifest'])fs.copyFileSync(f,'dist/'+f);
