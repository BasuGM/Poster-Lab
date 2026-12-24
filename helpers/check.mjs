import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {presets} from './presets.mjs'
import {tracks,morph,order,explode,harmony,offsets} from './interactions.mjs'
const dest=new URL('../previews/',import.meta.url)
mkdirSync(dest,{recursive:true})
assert.equal(new Set(presets.map(p=>p.url)).size,16)
for(const route of ['type','form','colour','grid'])assert.equal(presets.filter(p=>p.route===route).length,4)
for(const p of presets){
 const body=p.layers.map(({kind,x,y,slot,w,h,radius,angle,text,family,weight,size})=>{
 const fill=p.palette[slot]
 assert.match(fill,/^#[a-f0-9]{6}$/)
 if(kind==='rect')return `<rect transform="translate(${x} ${y}) rotate(${angle})" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="${fill}"/>`
 if(kind==='circle')return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>`
 return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}">${text.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`
 }).join('\n')
 writeFileSync(new URL(p.slug+'.svg',dest),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><title>${p.name}</title><rect width="600" height="800" fill="${p.palette[0]}"/>${body}</svg>`)
}
const point={x:300,y:400,angle:7}
assert.deepEqual(order(point,3,1),point)
assert.deepEqual(explode(point,1,0),point)
assert.ok(morph(1).weight>morph(0).weight)
assert.deepEqual(tracks(600,2,30,20)[1],{start:310,width:260})
assert.throws(()=>tracks(600,12,60,80))
for(const mode of Object.keys(offsets)){
 const colors=harmony(mode,-7,75,55,['#abcdef'])
 assert.equal(colors[0],'#abcdef')
 colors.forEach(c=>assert.match(c,/^#[a-f0-9]{6}$/))
}
console.log('16 previews generated. Preset and interaction checks passed.')
