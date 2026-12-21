// Astronomy Engine 2.1.19. Keine Abhängigkeit von der Uhr des Spielstands.
const firmament=(()=>{
 const A=Astronomy,rad=Math.PI/180
 const planets={Mercury:'Merkur',Venus:'Venus',Mars:'Mars',Jupiter:'Jupiter',Saturn:'Saturn'}
 const vectors=starCatalog.map(([ra,dec])=>A.VectorFromSphere(new A.Spherical(dec,ra,1),new Date(0)))
 function fade(a,b,value){
   const t=Math.max(0,Math.min(1,(value-a)/(b-a)))
   return t*t*(3-2*t)
 }
 function direction(az,alt){
   const r=Math.cos(alt*rad)
   return {az,alt,west:-r*Math.sin(az*rad),south:-r*Math.cos(az*rad),up:Math.sin(alt*rad),
     visible:alt>0 && az>=90 && az<=270}
 }
 // Stereografisch um den Südhorizont. Im Garten wird nur die Höhe gestaucht.
 function project(v,opening){
   const k=570/(1+v.south)
   const compact=109-1.02*v.alt
   return {x:600+k*v.west,y:compact+(126-k*v.up-compact)*opening}
 }
 function observe(date,latitude,longitude){
   const observer=new A.Observer(latitude,longitude,0)
   function body(name){
     const eq=A.Equator(name,date,observer,true,true)
     const h=A.Horizon(date,observer,eq.ra,eq.dec,'normal')
     return direction(h.azimuth,h.altitude)
   }
   const sun=body('Sun'),moon=body('Moon')
   moon.fraction=A.Illumination('Moon',date).phase_fraction
   // Richtung des beleuchteten Mondrands in der projizierten Tangentialebene.
   const dot=sun.west*moon.west+sun.up*moon.up+sun.south*moon.south
   const tangent=axis=>sun[axis]-dot*moon[axis]
   const slope=axis=>tangent(axis)*(1+moon.south)-moon[axis]*tangent('south')
   moon.angle=Math.atan2(-slope('up'),slope('west'))/rad
   const day=fade(-6,10,sun.alt)
   const dusk=fade(-12,-1,sun.alt)*(1-fade(-1,10,sun.alt))
   const limit=-5.8+10.4*fade(1,-13,sun.alt)
   const lights=[]
   for(const [name,label] of Object.entries(planets)){
     const pos=body(name)
     if(!pos.visible)continue
     const mag=A.Illumination(name,date).mag
     const opacity=fade(mag-.5,mag+.5,limit)*fade(0,6,pos.alt)
     if(opacity>0)lights.push({...pos,name,label,mag,opacity})
   }
   const stars=[]
   if(limit>-2){
     const rotation=A.Rotation_EQJ_HOR(date,observer)
     for(let i=0;i<vectors.length;i++){
       const mag=starCatalog[i][2]
       if(mag>limit+.5)continue
       const v=A.RotateVector(rotation,vectors[i])
       if(v.x>0 || v.z<-.012)continue
       const {lon,lat}=A.HorizonFromVector(v,'normal')
       const pos=direction(lon,lat)
       if(pos.visible)stars[i]={...pos,mag,opacity:fade(mag-.5,mag+.5,limit)*fade(0,7,lat)}
     }
   }
   return {sun,moon,stars,lights,day,dusk}
 }
 return {observe,project,fade}
})()
