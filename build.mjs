import {cp,mkdir,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});await cp('public','dist',{recursive:true});
const hash=createHash('sha256');
for(const f of (await readdir('public',{recursive:true,withFileTypes:true})).filter(f=>f.isFile()).map(f=>`${f.parentPath}/${f.name}`).sort())hash.update(f).update(await readFile(f));
const sw=await readFile('dist/sw.js','utf8');
await writeFile('dist/sw.js',sw.replace("+'__VERSION__'",`+'${hash.digest('hex').slice(0,12)}'`));
