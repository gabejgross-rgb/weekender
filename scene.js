// Small screen-printed landscapes, constructed from fixed shapes only.
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
function landscape(scene){
  const blocks=repeat(31,i=>{
    const h=22+(i*47%65),x=i*20
    return `<g transform="translate(${x} ${168-h})"><rect width="19" height="${h}"/>${repeat(Math.floor(h/10),j=>`<path stroke="#d9e2cf" stroke-width="3" stroke-dasharray="3 3" d="M3 ${j*10+5}h14"/>`)}</g>`
  })
  const tower=x=>`<path fill="#17495a" fill-rule="evenodd" transform="translate(${x} 0)" d="M0 176V54H5V46H9V54H32V46H36V54H41V176ZM7 134V92Q9 73 18 70V134ZM23 134V70Q32 73 34 92V134Z"/>`
  const cityscape=`<g fill="#86b7b2">${blocks}</g>
    <path fill="#397b85" d="M124 168V92H130V72H136V58H142L145 17 148 58H154V72H160V92H166V168M191 168V89H198L207 52 216 89H222V168"/>
    <g fill="#34727a" transform="translate(0 48)">${blocks}</g>
    <g stroke="#17495a" fill="none"><path stroke-width="3" d="M160 149Q260 120 313 55Q423 165 533 55L630 125"/>
    ${repeat(21,i=>{let t=i/20;return `<path d="M${313+220*t} ${55+220*t*(1-t)}V136"/>`})}</g>
    <path fill="#17495a" d="M141 133H620V143H141Z"/>${tower(293)}${tower(513)}`
  const forest=`<path fill="#89b4ac" d="M0 162L180 59 330 130 470 42 620 139V190H0Z"/><path fill="#508984" d="M0 122Q150 40 360 165L620 70V190H0Z"/><g fill="#174f51">${repeat(63,i=>`<path transform="translate(${10*i} 175) scale(1 ${1+(i%7)/6+Math.cos(i/10)})" d="M-12 0L0 -37 12 0Z"/>`)}</g>`
  const potomac=`<path fill="#8cbab1" d="M0 111Q110 85 202 117T386 119T600 97V180H0Z"/>
    <path fill="#498785" d="M0 131Q132 104 250 139T487 134T600 113V178H0Z"/>
    <path fill="#23616a" d="M228 158L235 31L242 19L249 31L256 158Z"/>
    <path fill="#ffedce" d="M228 158L235 31L242 19V158Z"/>
    <path fill="#235963" d="M304 156V117H342V106H354V100Q358 68 394 62V56H398V45H402V56H406V62Q442 68 446 100V106H458V117H496V156Z"/>
    <path fill="#fff0d3" d="M354 103H446V109H354ZM366 98Q370 70 399 64Q385 71 383 98ZM391 98Q392 72 400 64V98Z"/>
    <path fill="#17495a" d="M337 121L400 96L463 121V126H337Z"/>
    <path fill="#ffefce" d="M344 119L400 98L456 119Z"/>
    <g fill="#fff0d3">${repeat(8,i=>`<rect x="${349+i*14}" y="126" width="6" height="28"/>`)}</g>
    <path fill="#17495a" d="M0 153H600V168H0Z"/>
    <g fill="#17495a">${repeat(35,i=>`<circle cx="${i*18}" cy="156" r="${i>18&&i<26?4:10+i%4*3}"/>`)}</g>`
  const scenery={city:cityscape,hills:forest,dc:potomac}
  return `<svg viewBox="0 0 600 200" preserveAspectRatio="none"><circle fill="#ff915d" cx="399" cy="85" r="64"/>
  <path stroke="#fff7dd" stroke-width="6" stroke-linecap="round" d="M199 43h85m-40 -9h22m250 2h66"/>
  <path stroke="#204752" stroke-width="2" fill="none" d="M297 25q7 0 9 6 3-6 10-6m-44 39q7 0 9 6 3-6 10-6m21-12q5 0 7 4 2-4 7-4"/>
  ${scenery[scene]}<path fill="#63aaa9" d="M0 168H600V200H0Z"/>
  ${repeat(39,i=>`<path stroke="${i%3?'#c6e3cf':'#266575'}" stroke-width="2" d="M${i*137%600} ${171+i*7%29}h${10+i%6*7}"/>`)}
  <path fill="#113f47" d="M0 200V158Q40 120 80 154Q120 100 180 165L310 200M600 200V135Q563 110 550 151Q508 130 480 178L408 200Z"/></svg>`
}
function poster(e){
  const museum=`<rect width="200" height="200" fill="#ef9c70"/><circle cx="146" cy="51" r="30" fill="#ffdb89"/>
    <path fill="#923f34" d="M0 86H200V190H0Z"/><path fill="#ffdeac" d="M13 81L100 30 187 81V90H13Z"/><path fill="#bf503a" d="M36 76L100 40 164 76Z"/>
    ${repeat(6,i=>`<path transform="translate(${21+i*29} 91)" fill="#ffe7b9" d="M0 0H14V6H12V73H15V80H-1V73H2V6H0Z"/>`)}
    <path stroke="#ffd190" stroke-width="6" d="M12 175H188M5 184H195M0 193H200"/>`
  const gallery=`<rect width="200" height="200" fill="#91bcbc"/><path fill="#36737c" d="M0 155H200V200H0Z"/><path fill="#284450" d="M32 36H180V165H32Z"/><path fill="#fff0d3" d="M22 26H170V155H22Z"/><path fill="#16485c" d="M33 37H159V144H33Z"/><circle fill="#ffb12e" cx="117" cy="74" r="28"/><path fill="#ee6942" d="M33 144V58Q97 58 97 144Z"/><path fill="#acd2bb" d="M54 144Q109 85 159 104V144Z"/>`
  const other=`<rect width="200" height="200" fill="${['#eaaa62','#bacdad','#ef9874','#89b9bc'][e.id%4]}"/><circle cx="100" cy="100" r="69" fill="#153f4b"/>${repeat(5,i=>`<circle cx="100" cy="100" r="${39+i*6}" stroke="#6c8e91" fill="none"/>`)}<circle cx="100" cy="100" r="33" fill="#fae8ba"/><text x="100" y="113" font-size="40" text-anchor="middle" fill="#17495a">${e.category==='Music'?'♫':e.category==='Festivals'?'✳':'✦'}</text>`
  return `<svg aria-hidden="true" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">${e.id===108?museum:e.itinerary?.length?gallery:other}</svg>`
}
if(typeof module!=='undefined')module.exports={poster,landscape}
