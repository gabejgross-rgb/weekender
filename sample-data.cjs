// Synthetic fixtures keep tests independent of the rotating live inventory.
const common={location:'Astoria',pushedAt:'2026-12-18',dates:['2026-12-19']}
const itinerary=Array.from({length:7},(_,i)=>({title:i?'Stop '+i:'Ai Weiwei',time:'1 PM',note:'Visit',place:'Gallery',url:'https://example.com',point:[40.745+i*.001,-74.005]}))
module.exports=[{...common,id:107,price:0,itinerary},{...common,id:108,price:null},{...common,id:109,dates:['2026-12-20'],price:20}]
