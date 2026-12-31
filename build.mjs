import {mkdirSync,copyFileSync,cpSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
if(existsSync('.openai/hosting.json'))copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
cpSync('drizzle','dist/.openai/drizzle',{recursive:true})
const page=read('template.html').replace('/*CSS*/',read('live.css')).replace('/*APP*/',()=>read('app.js')).replace('/*ART*/',()=>read('art.js'))
writeFileSync('dist/server/index.js','const html='+JSON.stringify(page)+';\n'+read('worker.js'))


mkdirSync('docs',{recursive:true})
writeFileSync('docs/index.html',page.replace('__ROLE__','guest'))
mkdirSync('docs/practice',{recursive:true})
copyFileSync('docs/index.html','docs/practice/index.html')
