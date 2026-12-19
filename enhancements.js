const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const foodPanel=document.createElement("section");foodPanel.innerHTML='<h2>From your saved tables</h2><p><a href="https://maps.app.goo.gl/a2Gzssran3G2iKn16" target="_blank" rel="noopener noreferrer">Open saved-food list in Google Maps</a></p><p>Use Nearby food (beta) on a Top 5 activity for dining matches from Want to go. Optional CSV imports below stay on this device and are separate from nearby results.</p> <label>Import saved places <input id="food-import" type="file" accept=".csv,text/csv"></label><p id="food-status" role="status"></p><div id="food-list" class="grid"></div>';document.querySelector('#places').append(foodPanel);
let foodPlaces=[];try{foodPlaces=JSON.parse(localStorage.getItem('radar-food-v1')||'[]')}catch{}
function showFood(){const picks=foodPlaces.filter(p=>p.base===$('#location').value&&(!gf||p.gf));$('#food-list').innerHTML=picks.map((p)=>`<article class="card"><div class="body"><span class="tag">Google saved place · imported</span><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.note||'Opening hours, menu and prices need confirmation.')}</p>${p.url?`<a href="${escapeHTML(p.url)}" target="_blank" rel="noopener noreferrer">Open saved place</a>`:''}<p><label><input type="checkbox" data-food-gf="${p.id}" ${p.gf?'checked':''}> My GF option note</label></p><small>This is your own flag; confirm preparation with the restaurant.</small></div></article>`).join('')||'<p>No saved restaurants match yet. Import a food-only list; exports do not reliably distinguish restaurants from other places.</p>'}
function parseCSV(text){const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell=''}else cell+=c}if(quoted)throw Error('Unclosed CSV quote');row.push(cell);if(row.some(Boolean))rows.push(row);return rows}
$('#food-import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>2000000)throw Error('Please use a CSV smaller than 2 MB.');const rows=parseCSV(await file.text());const header=rows.shift().map(s=>s.replace(/^\uFEFF/,'').trim().toLowerCase());const title=header.findIndex(s=>['title','name'].includes(s));const url=header.findIndex(s=>['url','google maps url'].includes(s));const note=header.findIndex(s=>['note','notes'].includes(s));if(title<0)throw Error('CSV needs a Title or Name column.');let added=0;for(const r of rows){const name=r[title]?.trim();if(!name)continue;let safeURL='';try{const u=new URL(r[url]);if(u.protocol==='https:'&&(/(^|\.)google\.[a-z.]+$/.test(u.hostname)||u.hostname==='maps.app.goo.gl'||u.hostname==='goo.gl'))safeURL=u.href}catch{}if(foodPlaces.some(p=>p.name===name&&p.base===$('#location').value))continue;foodPlaces.push({id:crypto.randomUUID(),name,url:safeURL,note:r[note]||'',base:$('#location').value,gf:false});added++}localStorage.setItem('radar-food-v1',JSON.stringify(foodPlaces));$('#food-status').textContent=`Imported ${added} places on this device. GF flags start unverified.`;showFood()}catch(err){$('#food-status').textContent=err.message}};
document.addEventListener('change',e=>{if(e.target.dataset.foodGf){const p=foodPlaces.find(p=>p.id===e.target.dataset.foodGf);if(p)p.gf=e.target.checked;localStorage.setItem('radar-food-v1',JSON.stringify(foodPlaces));showFood()}});
let weatherVersion=0;const coordinates={Astoria:[40.7644,-73.9235],'Glen Spey':[41.477,-74.815]};
const isoDate=d=>d.toISOString().slice(0,10);function selectedDates(){const a=$('#weekend-date').value;if(!a)return [];const d=new Date(a+'T12:00:00Z');return[a,isoDate(new Date(d.getTime()+86400000))]}
async function weatherJSON(url){const kind=url.includes('archive-api')?'history':'forecast';const endpoint='/.netlify/functions/weather?base='+encodeURIComponent($('#location').value)+'&kind='+kind+'&v=2';const controller=new AbortController();let timer;try{return await Promise.race([fetch(endpoint,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Weather unavailable');return r.json()}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Weather timed out'))},8000)})])}finally{clearTimeout(timer)}}
async function loadWeather(){
  const version=++weatherVersion, dates=selectedDates(), base=$('#location').value
  weatherPanel.textContent='Checking weather for '+base+'…'
  if(!dates.length){weatherPanel.textContent='Choose a start date.';return}
  function conditions(code){
    return !Number.isFinite(code)?['','Forecast']:
      code===0?['☀️','Clear']:code<=2?['🌤️','Partly cloudy']:code===3?['☁️','Overcast']:
      code<=48?['🌫️','Fog']:code>=95?['⛈️','Thunderstorms']:
      code>=85||code>=71&&code<=77?['🌨️','Snow']:
      [56,57,66,67].includes(code)?['🌧️','Freezing rain']:['🌧️',code<60?'Drizzle':code>=80?'Showers':'Rain']
  }
  function nowCard(current){
    if(!Number.isFinite(current?.temperature_2m))return '<p>Current conditions unavailable.</p>'
    let [icon,description]=conditions(current.weather_code)
    if(!current.is_day&&[0,1,2].includes(current.weather_code))icon='🌙'
    if(!Number.isFinite(current.weather_code))description=''
    const stats=[]
    if(Number.isFinite(current.apparent_temperature))stats.push('Feels like '+Math.round(current.apparent_temperature)+'°')
    if(Number.isFinite(current.wind_speed_10m))stats.push('Wind '+Math.round(current.wind_speed_10m)+' mph')
    const time=current.time?.slice(11,16)
    return `<section class="now">
      <div class="line"><strong>Right now · ${escapeHTML(base)}</strong><span>${time?escapeHTML(time)+' ET':''}</span></div>
      <div class="reading"><span aria-hidden="true">${icon}</span><b>${Math.round(current.temperature_2m)}°F</b>
      <div><strong>${description}</strong><div>${stats.join(' · ')}</div></div></div>
    </section>`
  }
  let daily,history,current
  try{({daily,current}=await weatherJSON('forecast'))}catch{}
  if(version!==weatherVersion)return
  const output=[]
  for(const date of dates){
    const i=daily?.time?.indexOf(date)??-1
    const label=new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'})
    let high=daily?.temperature_2m_max?.[i],low=daily?.temperature_2m_min?.[i]
    let amount=daily?.precipitation_sum?.[i],chance=daily?.precipitation_probability_max?.[i]
    const code=daily?.weather_code?.[i]
    let [icon,condition]=conditions(code)
    const historical=!Number.isFinite(high)||!Number.isFinite(low)
    if(historical){
      try{
        history??=weatherJSON('archive-api').then(r=>r.daily)
        const h=await history
        const ids=h.time.flatMap((day,j)=>day.slice(5,7)===date.slice(5,7)?[j]:[])
        function average(key){
          const values=ids.map(j=>h[key][j]).filter(Number.isFinite)
          if(!values.length||values.length<ids.length*.9)throw Error()
          return values.reduce((a,b)=>a+b)/values.length
        }
        high=average('temperature_2m_max')
        low=average('temperature_2m_min')
        amount=average('precipitation_sum')
        icon='';condition='Monthly average · 2016–25';chance=null
      }catch{
        output.push('<article><strong>'+label+'</strong><p>Weather unavailable. Try refreshing.</p></article>')
        continue
      }
    }
    const inches=Number.isFinite(amount)?(amount>0&&amount<.01?'&lt;0.01':Number(amount.toFixed(2)))+' in':''
    const precip=[Number.isFinite(chance)?Math.round(chance)+'% chance':'',inches].filter(Boolean).join(' · ')
    output.push(`<article>
      <div class="line"><strong>${label}</strong><span aria-hidden="true">${icon}</span></div>
      <div class="sky">${condition}</div>
      <div class="degrees"><b>${Math.round(high)}°</b> high <b>${Math.round(low)}°</b> low</div>
      <div class="rain">${historical?'Average daily precipitation':'Precipitation'}<br><strong>${precip||'Unavailable'}</strong></div>
    </article>`)
  }
  if(version!==weatherVersion)return
  weatherPanel.innerHTML=`${nowCard(current)}<div class="weatherTitle">${escapeHTML(base)} · °F</div>
    <div class="days">${output.join('')}</div>
    <div class="line weatherCredit"><small><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · Loaded ${new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</small>
    <button id="retry-weather">Refresh</button></div>`
  $('#retry-weather').onclick=loadWeather
}
const weatherPanel=$('#weather-panel')
let gf=false
$('#gf').onclick=()=>{$('#gf').setAttribute('aria-pressed',gf=!gf);showFood()}
$('#weather').ontoggle=()=>{if($('#weather').open)loadWeather()}
$('#weekend-date').onchange=loadWeather
