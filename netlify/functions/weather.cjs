const {regions,nyZone}=require('../../model')

exports.handler=async event=>{
  const {base,kind}=event.queryStringParameters||{}
  if(!Object.hasOwn(regions,base)||!['forecast','history'].includes(kind)){
    return {statusCode:400,body:'Invalid weather request'}
  }
  const [latitude,longitude]=regions[base].coordinates
  const params=new URLSearchParams({
    latitude,longitude,timezone:nyZone,
    daily:'temperature_2m_max,temperature_2m_min,precipitation_sum',
    temperature_unit:'fahrenheit',precipitation_unit:'inch'
  })
  const forecast=kind==='forecast'
  const origin=forecast?'https://api.open-meteo.com/v1/forecast':'https://archive-api.open-meteo.com/v1/archive'
  if(forecast){
    params.set('forecast_days','16')
    params.set('current','temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day')
    params.set('wind_speed_unit','mph')
    params.set('daily',params.get('daily')+',weather_code,precipitation_probability_max')
  }else{
    params.set('start_date','2016-01-01')
    params.set('end_date','2025-12-31')
  }
  try{
    const response=await fetch(origin+'?'+params,{signal:AbortSignal.timeout(6000)})
    if(!response.ok)throw Error('Upstream unavailable')
    return {
      statusCode:200,
      headers:{'Content-Type':'application/json','Cache-Control':forecast?'public,max-age=300':'public,max-age=86400'},
      body:await response.text()
    }
  }catch{
    return {statusCode:503,headers:{'Content-Type':'application/json'},body:JSON.stringify({error:'Weather temporarily unavailable'})}
  }
}
