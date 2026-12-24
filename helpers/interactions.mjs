const unit = t => Math.min(1, Math.max(0,t))
const mix = (a,b,t) => a+(b-a)*unit(t)
export function morph(t) {
  return {weight:mix(400,900,t),scale:mix(.65,1.07,t),trackingEm:mix(.11,-.05,t),
    lineHeight:mix(1.16,.87,t),angle:mix(0,-6,t),dy:mix(22,-14,t)}
}
// Use immutable base centres in 600 × 800 poster units. Supply smoothed t for animation.
export function explode({x,y,angle=0},i,t) {
  const a = x===300 && y===400 ? i*2.4 : Math.atan2(y-400,x-300)
  const d=unit(t)*(65+17*(i%5))
  return {x:x+d*Math.cos(a),y:y+d*Math.sin(a),angle:angle+d*(i%2?1:-1)/4}
}
export function order({x,y,angle=0},i,t) {
  return {x:mix(x+92*Math.sin(5*i+1),x,t),y:mix(y+100*Math.cos(3*i),y,t),
    angle:mix(angle+27*Math.sin(2*i+1),angle,t)}
}
export function tracks(size,count,margin,gap) {
  const width=(size-2*margin-gap*(count-1))/count
  if(!Number.isInteger(count)||count<1||margin<0||gap<0||!(width>0)) throw RangeError('Invalid grid')
  return Array.from({length:count},(_,i)=>({start:margin+i*(width+gap),width}))
}
export const offsets={mono:[0,0,0,0],analogous:[-30,0,30,60],complementary:[0,180,0,180],
  triadic:[0,120,240,0],split:[0,150,210,0],tetradic:[0,60,180,240]}
export function harmony(mode,h,s=78,l=53,locks=[]) {
  return offsets[mode].map((d,i)=>locks[i]??hex(h+d,s,l+[-22,0,14,29][i]))
}
function hex(h,s,l) {
  h=((h%360)+360)%360
  l=Math.min(.96,Math.max(.04,l/100))
  const a=unit(s/100)*Math.min(l,1-l)
  return '#'+[0,8,4].map(n=>{
    const k=(n+h/30)%12
    return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')
  }).join('')
}
