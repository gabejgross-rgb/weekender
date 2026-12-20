require("./validate.cjs");
const fs=require('node:fs');fs.mkdirSync('dist',{recursive:true});for(const f of ['index.html','app.js','calendar.js','display.js','city.png','hills.png','dc.png','events.json','dining.json','style.css','scene.js','model.js','enhancements.js','sw.js','icon.svg','manifest.webmanifest'])fs.copyFileSync(f,'dist/'+f);
