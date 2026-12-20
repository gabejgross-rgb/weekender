const{test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('a stalled weather request aborts and settles instead of hanging',async()=>{const source=fs.readFileSync('enhancements.js','utf8');let expire,aborted=false;const context={fetch:()=>new Promise(()=>{}),$:()=>({value:'Astoria'}),AbortController:class{constructor(){this.signal={}}abort(){aborted=true}},setTimeout:fn=>{expire=fn;return 1},clearTimeout:()=>{},URL,encodeURIComponent};const call=vm.runInNewContext(source.slice(source.indexOf('async function weatherJSON('),source.indexOf('async function loadWeather('))+';weatherJSON',context);const result=call('https://api.open-meteo.com/v1/forecast');expire();await assert.rejects(result,/timed out/);assert.equal(aborted,true)});
test('weather proxy rejects unknown locations without outbound calls',async()=>{const{handler}=require('./netlify/functions/weather.cjs');assert.equal((await handler({queryStringParameters:{base:'unknown',kind:'forecast'}})).statusCode,400)});

test('successful forecast waits for an explicit refresh',async()=>{
 const source=fs.readFileSync('enhancements.js','utf8')
 const button={},panel={}
 let requests=0
 const context={weatherPanel:panel,weatherVersion:0,regions:require('./model').regions,$:s=>s==='#retry-weather'?button:{value:'Astoria'},selectedDates:()=>['2026-12-19'],escapeHTML:String,weatherJSON:async()=>{
   requests++
   if(requests>1)return new Promise(()=>{})
   return {daily:{time:['2026-12-19'],temperature_2m_max:[43],temperature_2m_min:[31],precipitation_sum:[0]}}
 }}
 const load=vm.runInNewContext(source.slice(source.indexOf('async function loadWeather('),source.indexOf('const weatherPanel='))+';loadWeather',context)
 await load()
 assert.equal(requests,1)
 assert.match(panel.innerHTML,/43°.*high.*31°.*low/)
 assert.equal(button.onclick,load)
})

test('default weather starts Saturday, including on Sunday and across year boundaries',()=>{
 const {weekendStart}=require('./model')
 for(let day=14;day<=20;day++)assert.equal(weekendStart('2026-12-'+day),'2026-12-19')
 assert.equal(weekendStart('2026-12-31'),'2027-01-02')
 assert.equal(weekendStart('2026-03-08'),'2026-03-07')
})
