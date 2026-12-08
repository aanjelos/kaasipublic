const fs=require('node:fs');
const path=require('node:path');
const matter=require('gray-matter');
const md=require('markdown-it')({html:true});
const renderArticle=require('./render-article.cjs');
module.exports=function(config){
 config.addPassthroughCopy({'revamp/assets':'assets','img':'img','blog/img':'blog/img','CNAME':'CNAME'});
 config.ignores.add('revamp/README.md');
 const loadPosts=()=>fs.readdirSync('blog').filter(n=>n.endsWith('.md')).map(name=>{const raw=fs.readFileSync(path.join('blog',name),'utf8');const {data,content}=matter(raw);let count=0;const headings=[];const html=renderArticle(content).replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/g,(_,level,attrs,title)=>{const id=`section-${++count}`;headings.push({id,title:md.utils.unescapeAll(title.replace(/<[^>]+>/g,'')),level});return `<h${level}${attrs.replace(/\s+id="[^"]*"/g,'')} id="${id}">${title}</h${level}>`;});return {...data,title:md.utils.unescapeAll(data.title),excerpt:md.utils.unescapeAll(data.excerpt||''),slug:name.slice(0,-3),url:`/blog/${name.slice(0,-3)}/`,date:new Date(data.date),html,headings,minutes:Math.max(1,Math.ceil(html.replace(/<[^>]+>/g,' ').split(/\s+/).length/220))};}).sort((a,b)=>b.date-a.date);
 config.addGlobalData('posts',()=>loadPosts().filter(post=>post.draft!==true));
 const topics=[{slug:'all',label:'All articles'},{slug:'updates',label:'Kaasi updates'},{slug:'money',label:'Money & Sri Lanka'},{slug:'behind-kaasi',label:'Behind Kaasi'}];
 const topicFor=post=>topics.some(t=>t.slug===post.blogTopic&&t.slug!=='all')?post.blogTopic:post.slug.includes('changelog')?'updates':['why-kaasi-is-free','the-story-of-kaasi'].includes(post.slug)?'behind-kaasi':'money';
 const blogUrl=(topic,page)=>'/blog/'+(topic==='all'?'':'tag/'+topic+'/')+(page===1?'':'page/'+page+'/');
 config.addGlobalData('blogPages',()=>{const posts=loadPosts().filter(post=>post.draft!==true);return topics.flatMap(topic=>{const matching=topic.slug==='all'?posts:posts.filter(post=>topicFor(post)===topic.slug);const total=Math.max(1,Math.ceil(matching.length/6));return Array.from({length:total},(_,i)=>({url:blogUrl(topic.slug,i+1),title:(topic.slug==='all'?'The Blog Wallet':topic.label+' | The Blog Wallet')+(i?' | Page '+(i+1):'')+' | Kaasi',description:'Read '+(topic.slug==='all'?'Kaasi updates, practical money guides and the story behind Kaasi':topic.label.toLowerCase())+'.'+(i?' Page '+(i+1)+'.':''),topic:topic.slug,items:matching.slice(i*6,i*6+6).map(post=>({...post,topic:topics.find(t=>t.slug===topicFor(post))})),number:i+1,total,filters:topics.map(t=>({...t,url:blogUrl(t.slug,1)})),pages:Array.from({length:total},(_,n)=>({number:n+1,url:blogUrl(topic.slug,n+1)}))}));});});
 config.addFilter('schema',(page,post,title)=>{const root='https://www.kaasi.com.lk';const publisher={'@type':'Organization','@id':root+'/#publisher',name:'Kaasi',url:root,logo:root+'/img/FullLogo.svg',sameAs:['https://www.instagram.com/kaasi.com.lk/','https://www.linkedin.com/company/kaasi-lk']};const graph=[publisher,{'@type':'WebSite','@id':root+'/#website',name:'Kaasi',url:root,publisher:{'@id':root+'/#publisher'}}];if(page.url==='/')graph.push({'@type':'WebApplication',name:'Kaasi',url:'https://app.kaasi.com.lk/',applicationCategory:'FinanceApplication',operatingSystem:'Web browser',description:'Free expense tracker and personal finance manager built for Sri Lanka, with offline tracking and optional cloud sync.',offers:{'@type':'Offer',price:0,priceCurrency:'LKR'},publisher:{'@id':root+'/#publisher'}});if(post)graph.push({'@type':'BlogPosting',headline:post.title,description:post.excerpt,image:root+post.image,datePublished:post.date.toISOString(),...(post.updated?{dateModified:new Date(post.updated).toISOString()}:{}),author:{'@type':'Person',name:'Aanjelo Salgado',url:root+'/#about'},publisher:{'@id':root+'/#publisher'},mainEntityOfPage:root+page.url});return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\u003c');});
 config.addFilter('urlencode',value=>encodeURIComponent(value));
 config.addFilter('blogCover', image => {
  const webp = image.replace(/\.jpe?g$/i, '.webp');
  return fs.existsSync(path.join(__dirname, '..', webp)) ? webp : image;
 });
 config.addFilter('keepLastWords',value=>String(value||'').replace(/\s+(\S+)\s+(\S+)\s+(\S+)$/, '\u00a0$1\u00a0$2\u00a0$3'));
 config.addFilter('readableDate',date=>new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}));
 config.addFilter('isoDate',date=>new Date(date).toISOString());
 config.addFilter('take',(items,n)=>items.slice(0,n));
 config.addFilter('related',(posts,slug)=>posts.filter(p=>p.slug!==slug).slice(0,3));
 return {dir:{input:'revamp',output:'_revamp',includes:'_includes'},templateFormats:['njk'],htmlTemplateEngine:'njk'};
};
