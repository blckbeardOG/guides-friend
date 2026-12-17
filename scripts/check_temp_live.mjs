// Live check of the water temperature estimate: runs the same inputs update.mjs uses (nearest NWS station's
// observations, last 7 days) at every free-flowing USGS gauge in the area that reports water temperature now,
// and compares the estimate with the measured value. Run by hand: node scripts/check_temp_live.mjs
const UA={'User-Agent':'FishermansFriend temperature check (personal fishing conditions site)',Accept:'application/geo+json'};
const J=async u=>{for(let i=0;i<3;i++){try{const r=await fetch(u,{headers:UA,signal:AbortSignal.timeout(60000)});if(r.ok)return r.json();}catch(e){}await new Promise(r=>setTimeout(r,2000))}return null};
const cal=JSON.parse(await (await import('node:fs/promises')).readFile('scripts/temp-calibration.json','utf8'));
const lc=await J('https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?f=json&bbox=-82.5,34.3,-78.0,37.9&parameter_code=00010&limit=1000');
const out=[];
for(const f of lc.features){const p=f.properties;if(Date.now()-Date.parse(p.time)>6*36e5)continue;
 const id=p.monitoring_location_id,m=await J(`https://api.waterdata.usgs.gov/ogcapi/v1/collections/monitoring-locations/items/${id}?f=json`);const P=m.properties;
 if(P.site_type_code!=='ST'||/\bDAM\b|RESERVOIR|\bLAKE\b|\bBL\b|BELOW|\bRES\b|TAILRACE|PWRHSE/i.test(P.monitoring_location_name))continue;
 const [lon,lat]=m.geometry.coordinates;const pt=await J(`https://api.weather.gov/points/${lat.toFixed(4)},${lon.toFixed(4)}`);if(!pt)continue;
 const st=await J(pt.properties.observationStations);const sid=st.features[0].properties.stationIdentifier;
 const ob=await J(`https://api.weather.gov/stations/${sid}/observations?start=${new Date(Date.now()-7.2*864e5).toISOString().slice(0,19)}Z`);
 const T=(ob.features||[]).map(o=>[Date.parse(o.properties.timestamp),o.properties.temperature.value]).filter(x=>x[1]!=null);
 const now=Date.now(),avg=h=>{const L=T.filter(x=>now-x[0]<=h*36e5).map(x=>x[1]);return L.length>=h/3?L.reduce((a,b)=>a+b,0)/L.length:null};
 const A1=avg(24),A3=avg(72),A7=avg(168);if(A1==null||A7==null||A3==null)continue;
 const t=new Date(),doy=(t-new Date(t.getFullYear(),0,1))/864e5,w=2*Math.PI*doy/365.25,x=[1,A1,A3,A7,(P.altitude||0)/1000,Math.sin(w),Math.cos(w)];
 const est=Math.max(0,cal.b.reduce((s,v,i)=>s+v*x[i],0));const obs=Number(p.value);
 out.push({id,name:P.monitoring_location_name,elev:P.altitude,sid,n:T.length,estF:+(est*1.8+32).toFixed(1),obsF:+(obs*1.8+32).toFixed(1)});
 await new Promise(r=>setTimeout(r,400));}
for(const o of out)console.log(o.name.slice(0,45).padEnd(46),String(o.elev).padEnd(8),o.sid,'est',o.estF,'obs',o.obsF,'err',(o.estF-o.obsF).toFixed(1));
const e=out.map(o=>o.estF-o.obsF);console.log('n',e.length,'MAE',(e.reduce((s,x)=>s+Math.abs(x),0)/e.length).toFixed(2),'bias',(e.reduce((s,x)=>s+x,0)/e.length).toFixed(2));
