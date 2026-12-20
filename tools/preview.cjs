const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
const dir=path.resolve(process.env.ATLAS_SCREENSHOTS||'screenshots');fs.mkdirSync(dir,{recursive:true});
const sizes={desk:[1440,900],small:[1190,768],phone:[390,844],narrow:[360,740],tablet:[810,1080]};
try{const p=await b.newPage();p.on('pageerror',err=>console.log('ERROR',err.message,err.stack));
for(const spec of process.argv.slice(2)){
 const [s,pth,n]=spec.split(':');const [width,height]=sizes[s];
 await p.setViewportSize({width,height});await p.goto('file://'+path.resolve(__dirname,'../docs/')+'/'+(pth.startsWith('zh')?'cn/':'')+'index.html#'+pth.replace(/^zh/,''));
 await p.waitForTimeout(650);
 console.log(n,await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.getElementById('rail')?.scrollHeight]));
 await p.screenshot({path:dir+'/'+n+'.png',fullPage:false})
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
