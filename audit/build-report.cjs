const fs=require('fs');process.chdir(__dirname);
const screens=require('./cases.json'),notes=fs.readFileSync('notes.txt','utf8').trim().split(/\r?\n/);
if(notes.length!==screens.length)throw Error('wrong count');
const src=fs.readFileSync('report.tpl','utf8');
for(const single of [false,true]){
const data=notes.map((v,i)=>{
const n=v.split('|');if(n.length!==4||!/^\d{4} \d{4}$/.test(n[0]))throw Error(i+' '+v);
return [screens[i][0],...n,...['p','l'].map(o=>{const f='shots/'+o+String(i+1).padStart(2,'0')+'.jpg';return single?'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64'):f})]});
fs.writeFileSync(single?'Godfall-Mi9.html':'index.html',src.replace('__DATA__',()=>JSON.stringify(data)))}