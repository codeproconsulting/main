import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

test('native article blocks preserve readable text and safe links without active HTML',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 try{const {mobileArticleBlocks}=await vite.ssrLoadModule('/app/admin/mobile-article-blocks.server.ts');const {safeArticle}=await vite.ssrLoadModule('/app/lib/article-html.ts');
  const html=safeArticle('<h2>Title &amp; more</h2><p>Hello <strong>bold</strong> <a href="https://example.invalid/path">link</a> <a href="javascript:alert(1)">unsafe</a></p><ul><li>One</li><li>Two</li></ul><img src="https://example.invalid/picture.png" alt="Synthetic image"><script>alert(1)</script>');const result=mobileArticleBlocks(html);
  assert.equal(result.truncated,false);assert.equal(result.blocks[0].type,'heading');assert.equal(result.blocks[0].runs[0].text,'Title & more');assert.ok(result.blocks.some(block=>block.type==='list'));assert.ok(result.blocks.some(block=>block.type==='image'&&block.alt==='Synthetic image'));const runs=result.blocks.flatMap(block=>block.runs||[]);assert.ok(runs.some(run=>run.text==='bold'&&run.bold));assert.ok(runs.some(run=>run.text==='link'&&run.href==='https://example.invalid/path'));assert.ok(runs.some(run=>run.text.includes('unsafe')&&!run.href));assert.doesNotMatch(JSON.stringify(result),/javascript:|alert\(1\)/);
  const large=mobileArticleBlocks('<p>'+('x'.repeat(200001))+'</p>');assert.equal(large.truncated,true);assert.equal(large.blocks[0].runs[0].text.length,200000);
  const many=mobileArticleBlocks('<p>item</p>'.repeat(1001));assert.equal(many.blocks.length,1000);assert.equal(many.truncated,true);
  const cover=mobileArticleBlocks('<p>Body</p>',{src:'https://example.invalid/cover.png',alt:'Cover'});assert.equal(cover.blocks[0].type,'image');assert.equal(cover.blocks[0].alt,'Cover');
 }finally{await vite.close();}
});
