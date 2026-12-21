import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {files} from '../paintings.ts'
import {eras} from '../eras.ts'

const read=async file=>readFile(new URL('../'+file,import.meta.url),'utf8')
const id='context-valley'
for (const part of ['app','server']) {
  assert.equal(JSON.parse(await read('dist/'+part+'.meta.json')).pluginId,id)
}
const app=await read('dist/app.js')
assert.ok(app.includes('/api/v1/plugins/'+id+'/http/'))
assert.ok(app.includes(id+'/peaks'))
assert.equal(files.length,eras.length)
for (const [i,name] of files.entries()){
  const image=await readFile(new URL('../webp/'+name,import.meta.url))
  const hash=createHash('sha256').update(image).digest('hex').slice(0,16)
  assert.equal(name,'era-'+i+'-'+hash+'.webp')
  assert.equal(image.toString('ascii',8,12),'WEBP')
}
console.log('Release IDs, artwork URLs and all twenty WebPs verified.')
