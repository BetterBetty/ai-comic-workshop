const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const code=readFileSync(__dirname+'/app.js','utf8');
const ids=[...readFileSync(__dirname+'/index.html','utf8').matchAll(/id="([^"]+)"/g)].map(x=>x[1]);
function boot(store={},blocked=false){
 const nodes=Object.fromEntries(ids.map(id=>[id,{value:'',textContent:'',hidden:false,disabled:false,classList:{toggle(){}},setAttribute(){},focus(){},scrollIntoView(){}}]));
 const ctx={document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>{if(blocked)throw Error();return store[k]||null},setItem:(k,v)=>{if(blocked)throw Error();store[k]=v},removeItem:k=>delete store[k]},window:{confirm:()=>true,addEventListener(){}},setTimeout,Blob,URL};
 vm.runInNewContext(code,ctx);
 return {nodes,input:(id,value)=>{nodes[id].value=value;nodes[id].oninput({target:{value}})},click:id=>nodes[id].onclick()};
}
const store={};let app=boot(store);assert.equal(app.nodes.generate.disabled,true);
app.input('raw','会飞的小猫');app.click('generate');assert.match(app.nodes.draft.value,/会飞的小猫/);
app.input('draft','会飞的小猫，住在云上');app.click('confirm');app.click('next');
app.input('raw','小猫寻找彩虹');app.click('generate');app.input('draft','小猫在雨后找到了彩虹');app.click('confirm');
app=boot(store);assert.equal(app.nodes.raw.value,'小猫寻找彩虹');assert.equal(app.nodes.draft.value,'小猫在雨后找到了彩虹');assert.equal(app.nodes.complete.hidden,false);
app.click('nav-character');app.input('raw','会飞的小狗');app=boot(store);assert.equal(app.nodes['nav-story'].disabled,true);assert.match(app.nodes.message.textContent,/旧稿已保留/);
app.input('draft','会飞的小狗');app.click('confirm');app.click('next');assert.equal(app.nodes.draft.value,'小猫在雨后找到了彩虹');assert.equal(app.nodes.complete.hidden,true);assert.match(app.nodes.message.textContent,/变化/);
app.input('draft','   ');assert.equal(app.nodes.confirm.disabled,true);
app=boot({},true);app.input('raw','测试');assert.match(app.nodes['save-status'].textContent,/无法保存/);
app=boot({'comic-workshop-v1':'{broken'});assert.match(app.nodes['save-status'].textContent,/格式异常/);
app.click('read-guide');assert.match(app.nodes.message.textContent,/不支持朗读/);
console.log('PASS: two-stage flow, raw preservation, edited drafts, reload, upstream invalidation, blank guard, blocked storage, malformed storage, speech fallback');
