const {nyDay,nyBoundary,shareExpired,regions}=require('../../model')
const {eventDetails,esc,timing}=require('../../display')
const {poster}=require('../../scene')
const records=[...require('../../events.json'),...require('../../retained.json')]
const site='https://weekend-radar-gross.netlify.app'
const headers={'Cache-Control':'no-store','Content-Type':'text/html; charset=UTF-8','X-Robots-Tag':'noindex'}
const redirect={statusCode:302,headers:{...headers,Location:'/'},body:''}

function page(key,items,day,now=new Date(nyBoundary(day))){
  if(!/^(?:event-\d{1,16}|top(?:-\d{1,16}){1,5})$/.test(key))return redirect
  const [kind,...ids]=key.split('-')
  const picks=[...new Set(ids)].map(id=>items.find(e=>String(e.id)===id))
    .filter(e=>e&&!shareExpired(e,day))
  if(!picks.length||picks.some(e=>e.location!==picks[0].location))return redirect
  const first=picks[0],single=kind==='event'
  const {label:area,scene}=regions[first.location]
  const heading=single?first.title:'Top 5 · '+area
  const description=single?[timing(first),first.place,first.reason].join(' · '):picks.map(e=>e.title).join(' · ')
  const cards=picks.map(e=>{
    const past=e.dates.length&&e.dates.every(d=>d<day)
    return `<article>${poster(e)}${past?'<p class="kicker">Past event</p>':''}
      ${eventDetails(e,'',now)}
      ${single?'':`<p><a href="/.netlify/functions/shared?key=event-${e.id}">Open individual event →</a></p>`}</article>`
  }).join('')
  const body=`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(heading)} · Weekend Radar</title>
    <meta property="og:title" content="${esc(heading)}">
    <meta property="og:site_name" content="Weekend Radar">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${site}/.netlify/functions/shared?key=${key}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${site}/${scene}.png">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="stylesheet" href="/style.css"></head><body>
    <main class="shared"><a href="/" class="brand">Weekend Radar</a>
    ${single?`<p class="kicker">${area}</p>`:`<h1>${heading}</h1>`}
    ${cards}<a href="/">Explore Weekend Radar →</a></main></body></html>`
  return {statusCode:200,headers,body}
}
exports.page=page
exports.handler=async event=>{
  const key=event.path?.match(/^\/share\/([^/]+)\/?$/)?.[1]||event.queryStringParameters?.key||''
  const now=new Date()
  return page(key,records,nyDay(now),now)
}
