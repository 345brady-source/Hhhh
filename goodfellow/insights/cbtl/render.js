const {chromium}=require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+path.resolve('paper.html'),{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
console.log('fonts', await p.evaluate(()=>[document.fonts.check('16px "IBM Plex Sans"'),document.fonts.check('16px "Host Grotesk"')]));
await p.pdf({path:'Goodfellow-Insights-Illiquidity.pdf',format:'Letter',printBackground:true,displayHeaderFooter:true,
 headerTemplate:'<span></span>',
 footerTemplate:'<div style="width:100%;font-family:Arial,sans-serif;font-size:7.5px;color:#5B6576;padding:0 0.75in;display:flex;justify-content:space-between"><span>Goodfellow Insights | Paid to wait: making room for illiquid assets in private wealth portfolios</span><span class="pageNumber"></span></div>',
 margin:{top:'0.7in',bottom:'0.8in',left:'0.75in',right:'0.75in'}});
await b.close();})();
