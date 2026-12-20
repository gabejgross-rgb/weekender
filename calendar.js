// Build drafts locally. No account, guest list or calendar access is needed.
const calendarDrafts=(()=>{
  const model=typeof module!=='undefined'?require('./model'):{sessions,usable,nyDay,nyZone,addDays}

  function options(e,now){
    if(e.archivedAt)return []
    if(!e.dates.length)return [{}]
    const choices=model.sessions(e,+now,model.nyDay(now)).filter(model.usable)
    if(e.session){
      const rank=o=>o.id&&o.id===e.session.id?0:o.date===e.session.date?1:2
      choices.sort((a,b)=>rank(a)-rank(b))
    }
    return choices
  }

  const compact=s=>s.replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')
  const iso=ms=>new Date(ms).toISOString()
  const icalText=s=>s.replace(/[,;\\]/g,'\\$&').replace(/\r\n?|\n/g,'\\n')
  // RFC 5545 counts bytes, including the leading space on a continuation line.
  const encoder=new TextEncoder()
  function fold(line){
    let result='',size=0
    for(const char of line){
      const bytes=encoder.encode(char).length
      if(size+bytes>75){
        result+='\r\n '
        size=1
      }
      result+=char
      size+=bytes
    }
    return result
  }
  function download(e,o,location,description,now){
    const lines=[
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Weekend Radar//Calendar//EN','BEGIN:VEVENT',
      'UID:'+e.id+'-'+encodeURIComponent(o.id||o.date)+'@weekend-radar-gross.netlify.app',
      'DTSTAMP:'+compact(iso(now))
    ]
    if(Number.isFinite(o.start)){
      lines.push('DTSTART:'+compact(iso(o.start)))
      if(Number.isFinite(o.end))lines.push('DTEND:'+compact(iso(o.end)))
    }else{
      lines.push('DTSTART;VALUE=DATE:'+compact(o.date),'DTEND;VALUE=DATE:'+compact(model.addDays(o.date,1)))
    }
    lines.push('SUMMARY:'+icalText(e.title),'LOCATION:'+icalText(location),
      'DESCRIPTION:'+icalText(description),'END:VEVENT','END:VCALENDAR','')
    return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(lines.map(fold).join('\r\n'))
  }

  function draft(e,o,now){
    const location=e.mapPlace||e.place||''
    const timed=Number.isFinite(o.start)
    const hasEnd=Number.isFinite(o.end)
    let note=''
    const google={action:'TEMPLATE',text:e.title,location}
    const outlook={path:'/calendar/action/compose',rru:'addevent',subject:e.title,location}
    if(timed){
      // Web editors need a range. This placeholder never enters the listing or calendar file.
      if(!hasEnd)note='End time unknown. Web drafts use one hour. Set the end before saving.'
      outlook.startdt=iso(o.start)
      outlook.enddt=iso(hasEnd?o.end:o.start+3600000)
      google.dates=compact(outlook.startdt)+'/'+compact(outlook.enddt)
      google.ctz=model.nyZone
    }else if(o.date){
      note='Time unconfirmed. This starts as an all-day draft. Choose your time before saving.'
      outlook.allday='true'
      outlook.startdt=o.date
      outlook.enddt=model.addDays(o.date,1)
      google.dates=compact(outlook.startdt)+'/'+compact(outlook.enddt)
    }else note='Choose a date and time in your calendar.'
    const description=[
      !timed&&e.time, timed&&!hasEnd&&'End time unconfirmed.',
      e.reason,e.source,'https://weekend-radar-gross.netlify.app/.netlify/functions/shared?key=event-'+e.id
    ].filter(Boolean).join('\n\n')
    google.details=outlook.body=description
    const compose='/calendar/0/deeplink/compose?'+new URLSearchParams(outlook)
    return {
      note,
      google:'https://calendar.google.com/calendar/render?'+new URLSearchParams(google),
      outlook:'https://outlook.live.com'+compose,
      office:'https://outlook.office.com'+compose,
      ics:o.date?download(e,o,location,description,now):null
    }
  }
  return {options,draft}
})()
if(typeof module!=='undefined')module.exports=calendarDrafts
