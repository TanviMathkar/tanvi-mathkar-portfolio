/* CANOPS shared fix: responsive layout + IndexedDB CRUD + working converter. Static GitHub Pages: data lives in this browser (IndexedDB, localStorage fallback). Shared multi-user data needs the Canop Connector backend deployed. */
(function(){
'use strict';
var path=location.pathname.toLowerCase();
var SITES=[
 ['canop-converter','converter','Canop Converter','Conversion history',['PDF to Word','Image to Word','PDF to Text','Other']],
 ['canop-chatbot','chatbot','Canop Chatbot','Chat history & tasks',['Chat','Task','Reminder','Note']],
 ['canop-cloud-support-ticketing','ticketing','Cloud Support Ticketing','Support tickets',['Open','In progress','Waiting','Resolved','Closed']],
 ['ai-finops-billing-dashboard','smart-billing','Smart AI Canops Billing','Billing records',['Compute','Storage','Network','Database','AI / ML','Other']],
 ['canop-ai-finops-dashboard','finops','Canops FinOps Dashboard','FinOps cost records',['Compute','Storage','Network','Database','AI / ML','Other']],
 ['canops-cloud-platform','cloud','Canops Cloud Platform','Cloud resources',['Compute','Storage','Network','Database','Kubernetes','Other']],
 ['data-pipeline','storage','Data Pipeline Storage','Files & pipeline objects',['Dataset','Pipeline','Bucket','Backup','Report','Other']],
 ['tanvi-mathkar-portfolio','portfolio','Portfolio','Visitor messages',['Message','Job opportunity','Collaboration','Feedback','Other']]
];
var cfg=SITES.filter(function(s){return path.indexOf(s[0])>-1;})[0]||['','site',document.title||'CANOPS','Records',['General','Task','Note','Other']];
var SITE=cfg[1],NAME=cfg[2],LABEL=cfg[3],CATS=cfg[4];
var isBilling=(SITE==='smart-billing'||SITE==='finops');
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
var css=document.createElement('style');
css.textContent='html,body{overflow-x:hidden!important;max-width:100vw}*{box-sizing:border-box}img,video,canvas,svg,iframe{max-width:100%!important;height:auto}table{display:block;max-width:100%;overflow-x:auto}pre,code{white-space:pre-wrap;word-break:break-word}input,select,textarea{font-size:16px;max-width:100%}button{min-height:44px}nav{flex-wrap:wrap!important}'
+'.cx-wrap{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b1220;color:#eef2ff;border:1px solid #2b3a5f;border-radius:16px;padding:18px;margin:16px auto;max-width:1100px;width:calc(100% - 24px);line-height:1.5}'
+'.cx-wrap h2{margin:0 0 4px;font-size:clamp(20px,5vw,28px);color:#fff}.cx-sub{color:#b9c4e6;margin:0 0 12px;font-size:14px}'
+'.cx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}.cx-wrap label{display:block;font-size:13px;color:#b9c4e6;margin-bottom:4px}'
+'.cx-in{width:100%;padding:11px;border-radius:10px;border:1px solid #3b4c78;background:#111a30;color:#fff}'
+'.cx-btn{background:#2563eb;color:#fff;border:0;border-radius:10px;padding:11px 16px;font-weight:700;cursor:pointer;min-height:44px}.cx-btn.alt{background:#1e293b;border:1px solid #3b4c78}.cx-btn.danger{background:#7f1d1d}.cx-btn:disabled{opacity:.55}'
+'.cx-row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;align-items:center}.cx-card{background:#111a30;border:1px solid #2b3a5f;border-radius:12px;padding:12px;margin:8px 0;word-break:break-word}'
+'.cx-card b{color:#fff}.cx-meta{color:#9fb0d8;font-size:13px}.cx-status{color:#7dd3fc;font-size:14px;min-height:20px}.cx-bar{height:14px;background:#2563eb;border-radius:6px;min-width:2px}'
+'@media(max-width:480px){.cx-wrap{padding:14px}.cx-btn{flex:1 1 auto}}';
document.head.appendChild(css);
try{var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var bad=[];while(walker.nextNode()){var t=walker.currentNode.nodeValue||'';if(t.indexOf('saveBlob')>-1||(t.length>300&&t.indexOf('function')>-1&&t.indexOf('document.')>-1))bad.push(walker.currentNode);}bad.forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);});}catch(e){}
var useIDB=!!window.indexedDB,dbPromise=null;
function openDB(){if(dbPromise)return dbPromise;dbPromise=new Promise(function(res,rej){var r=indexedDB.open('canops-db',1);r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains('records')){var st=db.createObjectStore('records',{keyPath:'id'});st.createIndex('site','site',{unique:false});}};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});return dbPromise;}
function lsAll(){try{return JSON.parse(localStorage.getItem('cx-records')||'[]');}catch(e){return[];}}
function lsSave(a){localStorage.setItem('cx-records',JSON.stringify(a.map(function(r){var c=Object.assign({},r);delete c.blob;return c;})));}
function dbAll(site){if(!useIDB)return Promise.resolve(lsAll().filter(function(r){return r.site===site;}));return openDB().then(function(db){return new Promise(function(res,rej){var out=[];var cur=db.transaction('records').objectStore('records').index('site').openCursor(IDBKeyRange.only(site));cur.onsuccess=function(){var c=cur.result;if(c){out.push(c.value);c.continue();}else res(out);};cur.onerror=function(){rej(cur.error);};});}).catch(function(){useIDB=false;return lsAll().filter(function(r){return r.site===site;});});}
function dbPut(rec){if(!useIDB){var a=lsAll().filter(function(r){return r.id!==rec.id;});a.push(rec);lsSave(a);return Promise.resolve();}return openDB().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('records','readwrite');tx.objectStore('records').put(rec);tx.oncomplete=res;tx.onerror=function(){rej(tx.error);};});});}
function dbDel(id){if(!useIDB){lsSave(lsAll().filter(function(r){return r.id!==id;}));return Promise.resolve();}return openDB().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('records','readwrite');tx.objectStore('records').delete(id);tx.oncomplete=res;tx.onerror=function(){rej(tx.error);};});});}
var extra='';
if(SITE==='converter')extra='<div class="cx-card"><h3 style="margin:0 0 8px;color:#fff">Convert PDF / image to editable Word</h3>'
+'<label for="cx-file">Choose a PDF or image (works with the mobile file picker)</label><input class="cx-in" id="cx-file" type="file" accept=".pdf,application/pdf,image/*">'
+'<label style="margin-top:8px"><input type="checkbox" id="cx-ocr" checked> Use OCR automatically if the PDF has no selectable text (scanned PDF)</label>'
+'<div class="cx-row"><button class="cx-btn" id="cx-convert" type="button">Convert to Word</button><button class="cx-btn alt" id="cx-sample" type="button">Try sample text</button></div>'
+'<p class="cx-status" id="cx-progress" role="status"></p><label for="cx-preview">Editable preview - edit before downloading</label>'
+'<textarea class="cx-in" id="cx-preview" rows="10" placeholder="Converted text will appear here. You can also type or paste text, then download it as Word."></textarea>'
+'<div class="cx-row"><button class="cx-btn" id="cx-docx" type="button">Download Word (.docx)</button><button class="cx-btn alt" id="cx-doc" type="button">Download .doc</button><button class="cx-btn alt" id="cx-txt" type="button">Download TXT</button></div></div>';
if(SITE==='chatbot')extra='<div class="cx-card"><h3 style="margin:0 0 8px;color:#fff">Chat with Canop Assistant</h3><div id="cx-chat" aria-live="polite"></div><div class="cx-row"><input class="cx-in" id="cx-chat-in" style="flex:1 1 200px" placeholder="Ask about cloud, billing, tickets..." aria-label="Chat message"><button class="cx-btn" id="cx-chat-send" type="button">Send</button></div></div>';
if(SITE==='storage')extra='<div class="cx-card"><h3 style="margin:0 0 8px;color:#fff">Upload a file to browser storage</h3><label for="cx-up">Choose file(s) - name, size, type and the file itself are saved in IndexedDB</label><input class="cx-in" id="cx-up" type="file" multiple><p class="cx-status" id="cx-up-status"></p></div>';
if(isBilling)extra='<div class="cx-card"><h3 style="margin:0 0 8px;color:#fff">Import billing CSV</h3><p class="cx-meta">Columns: title, category, amount, notes</p><input class="cx-in" id="cx-csv" type="file" accept=".csv,text/csv"><div id="cx-chart" style="margin-top:10px"></div><p class="cx-status" id="cx-total"></p></div>';
var sec=document.createElement('section');sec.className='cx-wrap';sec.id='canops-workspace';
sec.innerHTML='<h2>'+esc(NAME)+' - Live Database Workspace</h2><p class="cx-sub">CANOPS &bull; Real working database in this browser: <b id="cx-dbname">IndexedDB (canops-db)</b>. Create, edit and delete records below - they persist after reload on this device. (GitHub Pages is static hosting, so this is not a shared server database; shared data needs the Canop Connector backend deployed.)</p>'
+extra
+'<h3 style="color:#fff;margin:14px 0 8px">'+esc(LABEL)+'</h3>'
+'<form id="cx-form"><div class="cx-grid">'
+'<div><label for="cx-title">'+(SITE==='portfolio'?'Your name / subject':SITE==='ticketing'?'Ticket title':SITE==='storage'?'File / object name':'Title')+' *</label><input class="cx-in" id="cx-title" required placeholder="Type here"></div>'
+'<div><label for="cx-cat">Category / status</label><select class="cx-in" id="cx-cat">'+CATS.map(function(c){return '<option>'+esc(c)+'</option>';}).join('')+'</select></div>'
+'<div><label for="cx-amount">'+(isBilling?'Amount (Rs)':'Value / amount (optional)')+'</label><input class="cx-in" id="cx-amount" type="number" step="any" placeholder="0"></div>'
+'</div><div style="margin-top:10px"><label for="cx-notes">Details / message / notes</label><textarea class="cx-in" id="cx-notes" rows="3" placeholder="Write details..."></textarea></div>'
+'<div class="cx-row"><button class="cx-btn" type="submit" id="cx-save">Save record</button><button class="cx-btn alt" type="button" id="cx-clear">Clear form</button></div></form>'
+'<div class="cx-grid"><div><label for="cx-search">Search / filter records</label><input class="cx-in" id="cx-search" placeholder="Search title, category, notes..."></div>'
+'<div><label for="cx-filter">Filter by category / status</label><select class="cx-in" id="cx-filter"><option value="">All</option>'+CATS.map(function(c){return '<option>'+esc(c)+'</option>';}).join('')+'</select></div></div>'
+'<p class="cx-status" id="cx-status" role="status"></p><div id="cx-list"></div>'
+'<hr style="border-color:#2b3a5f;margin:18px 0"><h3 style="color:#fff;margin:0 0 8px">Visitor check-in</h3>'
+'<form id="cx-visit-form"><div class="cx-grid"><div><label for="cx-vname">Your name</label><input class="cx-in" id="cx-vname" placeholder="Name (optional)"></div>'
+'<div><label for="cx-vpurpose">Purpose of visit</label><input class="cx-in" id="cx-vpurpose" placeholder="e.g. Viewing this dashboard"></div></div>'
+'<div class="cx-row"><button class="cx-btn alt" type="submit">Check in</button><span class="cx-meta" id="cx-vcount"></span></div></form><div id="cx-vlist"></div>';
var anchor=document.querySelector('main')||document.body;
if(anchor===document.body)document.body.insertBefore(sec,document.body.firstChild);else anchor.insertBefore(sec,anchor.firstChild);
function $(id){return document.getElementById(id);}
var editingId=null,records=[];
function status(m){$('cx-status').textContent=m;}
function seed(){var samples={
 portfolio:[['Welcome message','Message',0,'Sample visitor message - delete me and add your own.']],
 cloud:[['web-server-01','Compute',0,'Sample running instance - edit or delete.'],['assets-bucket','Storage',0,'Sample storage bucket.']],
 'smart-billing':[['EC2 instances','Compute',12400,'Sample billing record'],['S3 storage','Storage',1850,'Sample billing record'],['Data transfer','Network',3200,'Sample billing record']],
 finops:[[['EC2 instances','Compute',12400,'Sample cost record'],['RDS database','Database',5600,'Sample cost record'],['S3 storage','Storage',1850,'Sample cost record']][0],['RDS database','Database',5600,'Sample cost record'],['S3 storage','Storage',1850,'Sample cost record']],
 converter:[['Sample conversion','PDF to Word',0,'Conversion history appears here after you convert a file.']],
 chatbot:[['Welcome chat','Chat',0,'Ask the assistant a question above; chats are saved here.']],
 ticketing:[['Sample ticket: login issue','Open',0,'Sample ticket - update its status or delete it.']],
 storage:[['sample-dataset.csv','Dataset',0,'Sample file metadata - upload a real file above.']]};
 var list=samples[SITE]||[['Sample record','General',0,'Edit or delete this sample.']];
 return Promise.all(list.map(function(s,i){return dbPut({id:uid()+i,site:SITE,title:s[0],category:s[1],amount:s[2],notes:s[3],created:Date.now()-i*1000});}));}
function render(){var q=($('cx-search').value||'').toLowerCase(),f=$('cx-filter').value;
 var shown=records.filter(function(r){return (!f||r.category===f)&&(!q||(r.title+' '+r.category+' '+(r.notes||'')).toLowerCase().indexOf(q)>-1);});
 $('cx-dbname').textContent=useIDB?'IndexedDB (canops-db)':'localStorage (fallback)';
 $('cx-list').innerHTML=shown.length?shown.map(function(r){return '<article class="cx-card"><b>'+esc(r.title)+'</b> <span class="cx-meta">&bull; '+esc(r.category)+(r.amount?' &bull; Rs '+esc(r.amount):'')+' &bull; '+new Date(r.created).toLocaleString()+'</span>'
 +(r.notes?'<p style="margin:6px 0">'+esc(r.notes)+'</p>':'')
 +'<div class="cx-row"><button class="cx-btn alt" data-act="edit" data-id="'+r.id+'" type="button">Edit</button>'
 +(r.blob?'<button class="cx-btn alt" data-act="down" data-id="'+r.id+'" type="button">Download file</button>':'')
 +'<button class="cx-btn danger" data-act="del" data-id="'+r.id+'" type="button">Delete</button></div></article>';}).join(''):'<p class="cx-meta">No records yet - add one above.</p>';
 if(isBilling){var total=shown.reduce(function(a,r){return a+(Number(r.amount)||0);},0);var by={};shown.forEach(function(r){by[r.category]=(by[r.category]||0)+(Number(r.amount)||0);});
 var max=Math.max.apply(null,Object.keys(by).map(function(k){return by[k];}).concat([1]));
 $('cx-total').textContent='Filtered total: Rs '+total.toLocaleString('en-IN')+' across '+shown.length+' record(s).';
 $('cx-chart').innerHTML=Object.keys(by).map(function(k){return '<div style="margin:6px 0"><span class="cx-meta">'+esc(k)+' - Rs '+by[k].toLocaleString('en-IN')+'</span><div class="cx-bar" style="width:'+Math.max(2,Math.round(by[k]/max*100))+'%"></div></div>';}).join('');}}
function refresh(){return dbAll(SITE).then(function(r){records=r.sort(function(a,b){return b.created-a.created;});render();});}
function refreshVisits(){return dbAll(SITE+'-visitor').then(function(v){v.sort(function(a,b){return b.created-a.created;});$('cx-vcount').textContent=v.length+' check-in(s) saved on this device.';$('cx-vlist').innerHTML=v.slice(0,5).map(function(r){return '<p class="cx-meta">'+esc(r.title)+' - '+esc(r.notes||'')+' ('+new Date(r.created).toLocaleString()+')</p>';}).join('');});}
$('cx-form').addEventListener('submit',function(e){e.preventDefault();var title=$('cx-title').value.trim();if(!title){status('Please enter a title first.');return;}
 var rec={id:editingId||uid(),site:SITE,title:title,category:$('cx-cat').value,amount:Number($('cx-amount').value)||0,notes:$('cx-notes').value.trim(),created:Date.now()};
 var old=records.filter(function(r){return r.id===editingId;})[0];if(old){rec.created=old.created;if(old.blob)rec.blob=old.blob;}
 dbPut(rec).then(function(){status((editingId?'Updated':'Saved')+' '+title+' in '+(useIDB?'IndexedDB':'localStorage')+'. Reload the page - it will still be here.');editingId=null;$('cx-save').textContent='Save record';e.target.reset();return refresh();}).catch(function(err){status('Save failed: '+err.message);});});
$('cx-clear').addEventListener('click',function(){editingId=null;$('cx-form').reset();$('cx-save').textContent='Save record';status('Form cleared.');});
$('cx-search').addEventListener('input',render);$('cx-filter').addEventListener('change',render);
$('cx-list').addEventListener('click',function(e){var b=e.target.closest('button[data-act]');if(!b)return;var r=records.filter(function(x){return x.id===b.dataset.id;})[0];if(!r)return;
 if(b.dataset.act==='edit'){editingId=r.id;$('cx-title').value=r.title;$('cx-cat').value=r.category;$('cx-amount').value=r.amount||'';$('cx-notes').value=r.notes||'';$('cx-save').textContent='Update record';status('Editing '+r.title+' - change fields and press Update record.');sec.scrollIntoView({behavior:'smooth'});}
 if(b.dataset.act==='del'){dbDel(r.id).then(function(){status('Deleted '+r.title+'.');return refresh();});}
 if(b.dataset.act==='down'&&r.blob){var a=document.createElement('a');a.href=URL.createObjectURL(r.blob);a.download=r.title;a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);}});
$('cx-visit-form').addEventListener('submit',function(e){e.preventDefault();var name=$('cx-vname').value.trim()||'Guest';var purpose=$('cx-vpurpose').value.trim()||('Visiting '+NAME);
 dbPut({id:uid(),site:SITE+'-visitor',title:name,category:'Check-in',amount:0,notes:purpose,created:Date.now()}).then(function(){e.target.reset();status('Checked in - thank you, '+name+'.');return refreshVisits();});});
if(SITE==='storage'){$('cx-up').addEventListener('change',function(){var files=Array.prototype.slice.call(this.files);if(!files.length)return;
 Promise.all(files.map(function(f){return dbPut({id:uid(),site:SITE,title:f.name,category:'Dataset',amount:0,notes:Math.round(f.size/1024)+' KB, '+(f.type||'unknown type'),blob:f,created:Date.now()});}))
 .then(function(){$('cx-up-status').textContent='Saved '+files.length+' file(s) to IndexedDB. Reload to verify persistence.';return refresh();})
 .catch(function(err){$('cx-up-status').textContent='Upload save failed: '+err.message;});});}
if(isBilling){$('cx-csv').addEventListener('change',function(){var f=this.files[0];if(!f)return;f.text().then(function(txt){
 var lines=txt.trim().split(/\r?\n/);if(/title/i.test(lines[0]))lines.shift();
 return Promise.all(lines.filter(Boolean).map(function(line){var p=line.split(',');return dbPut({id:uid(),site:SITE,title:(p[0]||'Imported').trim(),category:(p[1]||'Other').trim(),amount:Number(p[2])||0,notes:(p[3]||'Imported from CSV').trim(),created:Date.now()});}));})
 .then(function(){status('CSV imported into the database.');return refresh();}).catch(function(err){status('CSV import failed: '+err.message);});});}
if(SITE==='chatbot'){var send=function(){var inp=$('cx-chat-in'),msg=inp.value.trim();if(!msg)return;inp.value='';
 var reply=/bill|cost|finops|spend/i.test(msg)?'For billing, open the Smart AI Canops Billing or FinOps dashboard - you can add, import, filter and chart cost records there, saved in IndexedDB.'
 :/ticket|support|help/i.test(msg)?'You can create and update support tickets in Cloud Support Ticketing; tickets persist in the browser database.'
 :/convert|pdf|word/i.test(msg)?'Use Canop Converter to turn PDFs and images into editable Word (.docx), with OCR for scanned files.'
 :/hello/i.test(msg)?'Hello! Ask me about cloud resources, billing, tickets, storage or converting PDFs.'
 :'I saved that to chat history. Try asking about billing, tickets, cloud resources, storage or PDF conversion.';
 $('cx-chat').innerHTML+='<p><b>You:</b> '+esc(msg)+'</p><p><b>Canop Assistant:</b> '+esc(reply)+'</p>';
 dbPut({id:uid(),site:SITE,title:msg.slice(0,80),category:'Chat',amount:0,notes:'Assistant: '+reply,created:Date.now()}).then(refresh);};
 $('cx-chat-send').addEventListener('click',send);$('cx-chat-in').addEventListener('keydown',function(e){if(e.key==='Enter')send();});}
function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('Could not load '+src));};document.head.appendChild(s);});}
function downloadBlob(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);}
function baseName(){var f=$('cx-file')&&$('cx-file').files[0];return f?f.name.replace(/\.[^.]+$/,''):'canop-document';}
function makeDocx(text){return loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js').then(function(){
 var paras=text.split(/\n+/).map(function(line){line=line.trim();if(!line)return '';var bold=line.length<80&&line===line.toUpperCase()&&/[A-Z]/.test(line);
 return '<w:p><w:r>'+(bold?'<w:rPr><w:b/></w:rPr>':'')+'<w:t xml:space="preserve">'+esc(line)+'</w:t></w:r></w:p>';}).join('');
 var zip=new JSZip();
 zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 zip.folder('_rels').file('.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 zip.folder('word').file('document.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paras+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>');
 return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});});}
if(SITE==='converter'){
 var prog=function(m){$('cx-progress').textContent=m;};
 $('cx-sample').addEventListener('click',function(){$('cx-preview').value='CANOPS SAMPLE DOCUMENT\n\nThis sample text proves the Word download works.\nEdit this preview, then press Download Word (.docx).';prog('Sample loaded - now download it as Word.');});
 $('cx-convert').addEventListener('click',function(){
  var f=$('cx-file').files[0];if(!f){prog('Please choose a PDF or image file first, then press Convert.');$('cx-file').focus();return;}
  var btn=this;btn.disabled=true;prog('Reading '+f.name+' ...');
  var done=function(text,how){$('cx-preview').value=text.trim();prog('Done ('+how+'): '+text.trim().length+' characters extracted. Edit the preview if needed, then Download Word (.docx).');btn.disabled=false;
   dbPut({id:uid(),site:SITE,title:f.name,category:f.type.indexOf('pdf')>-1?'PDF to Word':'Image to Word',amount:0,notes:text.trim().length+' characters, '+how+', '+text.trim().slice(0,160),created:Date.now()}).then(refresh);};
  var fail=function(err){prog('Conversion failed: '+(err&&err.message?err.message:err)+'. Try another file, or check your connection (PDF/OCR libraries load from a CDN).');btn.disabled=false;};
  var ocrCanvas=function(canvas){prog('Running OCR - this can take up to a minute on mobile...');
   return loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js').then(function(){return Tesseract.recognize(canvas,'eng',{logger:function(m){if(m.status==='recognizing text')prog('OCR progress: '+Math.round(m.progress*100)+'%');}});}).then(function(r){return r.data.text;});};
  if(f.type.indexOf('image')===0){var img=new Image();img.onload=function(){var c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);ocrCanvas(c).then(function(t){done(t,'image OCR');}).catch(fail);};img.onerror=function(){fail(new Error('Could not read that image.'));};img.src=URL.createObjectURL(f);return;}
  if(f.type.indexOf('pdf')===-1&&!/\.pdf$/i.test(f.name)){fail(new Error('That file is not a PDF or image.'));return;}
  loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(function(){
   pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   return f.arrayBuffer();}).then(function(buf){return pdfjsLib.getDocument({data:buf}).promise;}).then(function(pdf){
   prog('PDF opened: '+pdf.numPages+' page(s). Extracting text...');var pages=[];var chain=Promise.resolve();
   for(var p=1;p<=pdf.numPages;p++){(function(pn){chain=chain.then(function(){return pdf.getPage(pn).then(function(page){return page.getTextContent().then(function(tc){
     var line='';tc.items.forEach(function(it){line+=it.str+(it.hasEOL?'\n':' ');});pages.push(line);prog('Extracted page '+pn+' of '+pdf.numPages+'...');});});});})(p);}
   return chain.then(function(){var text=pages.join('\n\n');
    if(text.replace(/\s/g,'').length>=40||!$('cx-ocr').checked){done(text||'(No selectable text found - tick OCR and convert again.)','PDF text extraction');return;}
    prog('No selectable text - this looks like a scanned PDF. Starting OCR...');var ocrPages=[];var c2=Promise.resolve();
    for(var q=1;q<=pdf.numPages;q++){(function(pn){c2=c2.then(function(){return pdf.getPage(pn).then(function(page){var vp=page.getViewport({scale:2});var c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
      return page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise.then(function(){return ocrCanvas(c);}).then(function(t){ocrPages.push(t);});});});})(q);}
    return c2.then(function(){done(ocrPages.join('\n\n'),'OCR of scanned PDF');});});
  }).catch(fail);});
 $('cx-docx').addEventListener('click',function(){var text=$('cx-preview').value.trim();if(!text){prog('Nothing to download yet - convert a file or type text in the preview first.');return;}
  prog('Building .docx...');makeDocx(text).then(function(blob){downloadBlob(blob,baseName()+'.docx');prog('Downloaded '+baseName()+'.docx - open it in Word, Google Docs or LibreOffice.');}).catch(function(e){prog('DOCX failed: '+e.message+' - use the .doc or TXT download instead.');});});
 $('cx-doc').addEventListener('click',function(){var text=$('cx-preview').value.trim();if(!text){prog('Nothing to download yet.');return;}
  var html='<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"></head><body>'+text.split(/\n+/).map(function(l){return '<p>'+esc(l)+'</p>';}).join('')+'</body></html>';
  downloadBlob(new Blob(['\ufeff'+html],{type:'application/msword'}),baseName()+'.doc');prog('Downloaded '+baseName()+'.doc');});
 $('cx-txt').addEventListener('click',function(){var text=$('cx-preview').value.trim();if(!text){prog('Nothing to download yet.');return;}
  downloadBlob(new Blob([text],{type:'text/plain'}),baseName()+'.txt');prog('Downloaded '+baseName()+'.txt');});
}
dbAll(SITE).then(function(r){if(!r.length&&!localStorage.getItem('cx-seeded-'+SITE)){localStorage.setItem('cx-seeded-'+SITE,'1');return seed();}}).then(refresh).then(refreshVisits).catch(function(e){status('Database error: '+e.message);});
})();

/* Share bar + dead-button repair for all CANOPS pages */
(function(){
'use strict';
if(document.getElementById('cx-sharebar'))return;
var pageUrl=location.href.split('#')[0];
var pageTitle=document.title||'CANOPS';
var shareText=pageTitle+' — '+pageUrl;
var css=document.createElement('style');
css.textContent='#cx-sharebar{position:fixed;left:12px;bottom:12px;z-index:99999;display:flex;gap:8px;align-items:center;background:rgba(11,18,32,.94);border:1px solid #2b3a5f;border-radius:999px;padding:8px 10px;box-shadow:0 8px 28px rgba(0,0,0,.35);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}'
+'#cx-sharebar .cx-share-label{color:#eef2ff;font-size:13px;font-weight:700;padding:0 2px}'
+'.cx-share-btn{width:44px;height:44px;min-height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff!important;text-decoration:none;border:0;cursor:pointer;font-size:20px;font-weight:800;line-height:1;flex:0 0 auto}'
+'.cx-share-btn:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #7dd3fc;outline-offset:2px}'
+'.cx-wa{background:#25d366}.cx-fb{background:#1877f2;font-family:Georgia,serif;font-size:26px}.cx-ig{background:linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)}.cx-copy{background:#334155}.cx-native{background:#2563eb}'
+'#cx-toast{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:100000;background:#0b1220;color:#fff;border:1px solid #2b3a5f;border-radius:12px;padding:12px 16px;font-family:system-ui,sans-serif;font-size:14px;max-width:calc(100vw - 32px);text-align:center;display:none;box-shadow:0 8px 28px rgba(0,0,0,.4)}'
+'button{cursor:pointer}button:disabled{cursor:not-allowed}'
+'@media(max-width:480px){#cx-sharebar{left:8px;bottom:8px;padding:6px 8px;gap:6px}#cx-sharebar .cx-share-label{display:none}.cx-share-btn{width:42px;height:42px}}';
document.head.appendChild(css);
var toast=document.createElement('div');toast.id='cx-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
var toastTimer=null;
function showToast(msg){toast.textContent=msg;toast.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(function(){toast.style.display='none';},4200);}
window.cxToast=showToast;
function copyLink(doneMsg){
 function fallback(){var ta=document.createElement('textarea');ta.value=pageUrl;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');showToast(doneMsg||'Link copied — share it anywhere.');}catch(e){showToast('Copy this link: '+pageUrl);}ta.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(pageUrl).then(function(){showToast(doneMsg||'Link copied — share it anywhere.');}).catch(fallback);}else fallback();
}
var bar=document.createElement('nav');bar.id='cx-sharebar';bar.setAttribute('aria-label','Share this page');
bar.innerHTML='<span class="cx-share-label">Share</span>'
+'<a class="cx-share-btn cx-wa" target="_blank" rel="noopener" aria-label="Share on WhatsApp" title="Share on WhatsApp" href="https://wa.me/?text='+encodeURIComponent(shareText)+'">&#128172;</a>'
+'<a class="cx-share-btn cx-fb" target="_blank" rel="noopener" aria-label="Share on Facebook" title="Share on Facebook" href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(pageUrl)+'">f</a>'
+'<button type="button" class="cx-share-btn cx-ig" id="cx-share-ig" aria-label="Share on Instagram" title="Instagram has no direct web share link: this copies the page link and opens Instagram so you can paste it">&#128247;</button>'
+'<button type="button" class="cx-share-btn cx-copy" id="cx-share-copy" aria-label="Copy link" title="Copy link">&#128279;</button>'
+(navigator.share?'<button type="button" class="cx-share-btn cx-native" id="cx-share-native" aria-label="Share using your device" title="Share using your device">&#8599;</button>':'');
document.body.appendChild(bar);
document.getElementById('cx-share-copy').addEventListener('click',function(){copyLink();});
document.getElementById('cx-share-ig').addEventListener('click',function(){
 copyLink('Link copied — paste it in Instagram (Instagram has no direct web share link).');
 window.open('https://www.instagram.com/','_blank','noopener');
});
var nativeBtn=document.getElementById('cx-share-native');
if(nativeBtn)nativeBtn.addEventListener('click',function(){
 navigator.share({title:pageTitle,text:pageTitle,url:pageUrl}).catch(function(err){if(err&&err.name!=='AbortError')copyLink();});
});
function scrollToWorkspace(){
 var ws=document.getElementById('canops-workspace')||document.querySelector('main')||document.body;
 ws.scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('a[target="_blank"]').forEach(function(a){a.rel='noopener';});
document.querySelectorAll('img').forEach(function(img){img.addEventListener('error',function(){img.style.display='none';});});
document.addEventListener('click',function(e){
 var a=e.target.closest?e.target.closest('a'):null;
 if(a){
  var href=(a.getAttribute('href')||'').trim();
  if(href==='#'||href===''||href.toLowerCase().indexOf('javascript:')===0){
   e.preventDefault();scrollToWorkspace();showToast('Opened the live workspace for this page.');return;
  }
  if(href.charAt(0)==='#'&&href.length>1&&!document.querySelector(href)){
   e.preventDefault();scrollToWorkspace();showToast('That section is in the live workspace below.');return;
  }
 }
 var b=e.target.closest?e.target.closest('button'):null;
 if(!b||b.disabled)return;
 var label=(b.textContent||'').trim().toLowerCase();
 if(/^(menu|☰|≡)$/.test(label)||b.getAttribute('aria-label')==='Menu'){
  var nav=document.querySelector('nav:not(#cx-sharebar),aside');
  if(nav){var hidden=nav.style.display==='none';nav.style.display=hidden?'':'none';b.setAttribute('aria-expanded',String(hidden));showToast(hidden?'Menu opened.':'Menu closed.');}
  return;
 }
 if(/share/.test(label)&&!b.closest('#cx-sharebar')&&!b.id){
  if(navigator.share){navigator.share({title:pageTitle,text:pageTitle,url:pageUrl}).catch(function(){});}
  else copyLink();
  return;
 }
 if(/copy link/.test(label)&&!b.closest('#cx-sharebar')){copyLink();return;}
 if(/^(get started|learn more|explore|view demo|try now|start now|open workspace|go to dashboard)$/.test(label)){
  setTimeout(function(){var ws=document.getElementById('canops-workspace');if(ws&&window.scrollY<40)scrollToWorkspace();},350);
 }
},false);
})();

/* CANOPS Account system (local browser accounts): signup/login/logout/settings/forgot/export. Passwords salted+SHA-256 hashed in IndexedDB (canops-accounts). Static GitHub Pages cannot send email/SMS or share accounts across devices — deploy Canop Connector/Firebase/Supabase for that. */
(function(){
'use strict';
if(document.getElementById('cx-account-btn'))return;
var OWNER='tanvimathkar@gmail.com';
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function norm(s){return String(s||'').trim().toLowerCase();}
function openAccounts(){return new Promise(function(res,rej){var r=indexedDB.open('canops-accounts',1);r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains('accounts'))db.createObjectStore('accounts',{keyPath:'username'});};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}
function accGet(username){return openAccounts().then(function(db){return new Promise(function(res,rej){var q=db.transaction('accounts').objectStore('accounts').get(norm(username));q.onsuccess=function(){res(q.result||null);};q.onerror=function(){rej(q.error);};});});}
function accAll(){return openAccounts().then(function(db){return new Promise(function(res,rej){var out=[];var cur=db.transaction('accounts').objectStore('accounts').openCursor();cur.onsuccess=function(){var c=cur.result;if(c){out.push(c.value);c.continue();}else res(out);};cur.onerror=function(){rej(cur.error);};});});}
function accPut(acc){return openAccounts().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('accounts','readwrite');tx.objectStore('accounts').put(acc);tx.oncomplete=res;tx.onerror=function(){rej(tx.error);};});});}
function accDel(username){return openAccounts().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('accounts','readwrite');tx.objectStore('accounts').delete(norm(username));tx.oncomplete=res;tx.onerror=function(){rej(tx.error);};});});}
function findAccount(id){id=norm(id);return accAll().then(function(list){return list.filter(function(a){return a.username===id||norm(a.email)===id||String(a.phone||'').replace(/\D/g,'')===id.replace(/\D/g,'')&&id.replace(/\D/g,'').length>=7;})[0]||null;});}
function salt(){var a=new Uint8Array(16);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(b){return b.toString(16).padStart(2,'0');}).join('');}
function hashPw(password,s){
 var data=new TextEncoder().encode(s+':'+password);
 if(crypto.subtle&&crypto.subtle.digest)return crypto.subtle.digest('SHA-256',data).then(function(buf){return Array.prototype.map.call(new Uint8Array(buf),function(b){return b.toString(16).padStart(2,'0');}).join('');});
 var h=0;for(var i=0;i<data.length;i++){h=((h<<5)-h+data[i])|0;}return Promise.resolve('fallback'+h);
}
function session(){try{var s=JSON.parse(localStorage.getItem('cx-session')||'null');if(s&&s.expires>Date.now())return s;}catch(e){}return null;}
function setSession(username){localStorage.setItem('cx-session',JSON.stringify({username:username,expires:Date.now()+7*24*3600*1000}));localStorage.setItem('cx-current-user',username);renderBtn();}
function clearSession(){localStorage.removeItem('cx-session');localStorage.removeItem('cx-current-user');renderBtn();}
var css=document.createElement('style');
css.textContent='#cx-account-btn{position:fixed;top:12px;right:12px;z-index:99998;background:#2563eb;color:#fff;border:0;border-radius:999px;padding:11px 16px;font-weight:800;cursor:pointer;min-height:44px;box-shadow:0 6px 20px rgba(0,0,0,.25);font-family:system-ui,sans-serif;font-size:14px}'
+'#cx-account-modal{position:fixed;inset:0;z-index:100001;background:rgba(2,6,23,.62);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 12px}'
+'.cx-acc-card{background:#fff;color:#14213d;border-radius:18px;max-width:520px;width:100%;padding:22px;font-family:system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.35)}'
+'.cx-acc-card h2{margin:0 0 6px;font-size:26px}.cx-acc-card label{display:block;font-weight:700;margin:12px 0 4px;font-size:14px}'
+'.cx-acc-in{width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px}'
+'.cx-acc-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:11px 16px;border-radius:11px;border:1px solid #2563eb;background:#2563eb;color:#fff;font-weight:800;cursor:pointer;margin:8px 6px 0 0;font-size:15px}'
+'.cx-acc-btn.alt{background:#fff;color:#2563eb}.cx-acc-btn.danger{background:#b91c1c;border-color:#b91c1c}'
+'.cx-acc-note{color:#5b6b82;font-size:14px}.cx-acc-status{color:#0369a1;font-weight:700;min-height:22px}'
+'@media(max-width:560px){#cx-account-btn{top:auto;bottom:76px;right:12px}}';
document.head.appendChild(css);
var btn=document.createElement('button');btn.id='cx-account-btn';btn.type='button';document.body.appendChild(btn);
var modal=document.createElement('div');modal.id='cx-account-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Account');
modal.innerHTML='<div class="cx-acc-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2>Account</h2><button type="button" class="cx-acc-btn alt" id="cx-acc-close">Close</button></div>'
+'<p class="cx-acc-note" id="cx-acc-who"></p><p class="cx-acc-status" id="cx-acc-status" role="status"></p><div id="cx-acc-body"></div>'
+'<p class="cx-acc-note" style="margin-top:16px">Accounts and data are stored in this browser (IndexedDB) on this device. Passwords are salted and hashed, never stored in plain text. This static website cannot by itself send email/SMS or share accounts across devices — that needs the Canop Connector backend (or Firebase/Supabase) deployed. Email buttons below open your mail app with a prefilled message; nothing is sent until you press Send in your mail app.</p></div>';
document.body.appendChild(modal);
function status(m){$('cx-acc-status').textContent=m;}
function renderBtn(){var s=session();btn.textContent=s?('👤 '+s.username):'Sign up / Login';}
function field(id,label,type,ph){return '<label for="'+id+'">'+label+'</label><input class="cx-acc-in" id="'+id+'" type="'+(type||'text')+'" placeholder="'+(ph||'')+'" autocomplete="'+(type==='password'?'current-password':'on')+'">';}
function show(html){$('cx-acc-body').innerHTML=html;var s=session();$('cx-acc-who').textContent=s?('Logged in as '+s.username):'Not logged in.';}
function connectorUrl(){return window.CANOPS_CONNECTOR_URL||localStorage.getItem('cx-connector-url')||'';}
function notifyConnector(payload){
 var url=connectorUrl();if(!url)return Promise.resolve(false);
 return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.ok;}).catch(function(){return false;});
}
function viewLogin(){
 show('<h3>Login</h3>'+field('cx-li-id','Username, email or phone','text','username / email / phone')+field('cx-li-pw','Password','password','Your password')
 +'<button type="button" class="cx-acc-btn" id="cx-do-login">Login</button>'
 +'<button type="button" class="cx-acc-btn alt" id="cx-go-signup">Create account</button>'
 +'<div><button type="button" class="cx-acc-btn alt" id="cx-go-forgot-user">Forgot username?</button>'
 +'<button type="button" class="cx-acc-btn alt" id="cx-go-forgot-pw">Forgot password?</button></div>');
 $('cx-go-signup').onclick=viewSignup;$('cx-go-forgot-user').onclick=viewForgotUser;$('cx-go-forgot-pw').onclick=viewForgotPw;
 $('cx-do-login').onclick=function(){
  var id=$('cx-li-id').value,pw=$('cx-li-pw').value;
  var lockKey='cx-lock-'+norm(id);var lock=JSON.parse(localStorage.getItem(lockKey)||'{"fails":0,"until":0}');
  if(lock.until>Date.now()){status('Too many attempts. Try again in '+Math.ceil((lock.until-Date.now())/60000)+' minute(s).');return;}
  findAccount(id).then(function(acc){
   if(!acc)throw new Error('No account found on this device for that username/email/phone.');
   return hashPw(pw,acc.salt).then(function(h){
    if(h!==acc.hash){lock.fails++;if(lock.fails>=5){lock.until=Date.now()+5*60000;lock.fails=0;}localStorage.setItem(lockKey,JSON.stringify(lock));throw new Error('Incorrect password.');}
    localStorage.removeItem(lockKey);setSession(acc.username);status('Welcome back, '+acc.username+'.');viewSettings();
   });
  }).catch(function(e){status(e.message);});
 };
}
function viewSignup(){
 show('<h3>Create account</h3>'+field('cx-su-user','Username *','text','Choose a username')+field('cx-su-name','Full name','text','Your name')
 +field('cx-su-email','Email *','email','you@example.com')+field('cx-su-phone','Phone','tel','+91 …')+field('cx-su-company','Company','text','Company (optional)')
 +field('cx-su-pw','Password (minimum 8 characters) *','password','Create a password')+field('cx-su-pw2','Confirm password *','password','Repeat password')
 +'<button type="button" class="cx-acc-btn" id="cx-do-signup">Sign up</button><button type="button" class="cx-acc-btn alt" id="cx-go-login">Already have an account? Login</button>');
 $('cx-go-login').onclick=viewLogin;
 $('cx-do-signup').onclick=function(){
  var username=norm($('cx-su-user').value),email=norm($('cx-su-email').value),pw=$('cx-su-pw').value;
  if(!/^[a-z0-9_.-]{3,30}$/.test(username)){status('Username must be 3–30 characters: letters, numbers, dot, dash or underscore.');return;}
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){status('Enter a valid email address.');return;}
  if(pw.length<8){status('Password must be at least 8 characters.');return;}
  if(pw!==$('cx-su-pw2').value){status('Passwords do not match.');return;}
  accAll().then(function(list){
   if(list.some(function(a){return a.username===username||norm(a.email)===email;}))throw new Error('That username or email already has an account on this device.');
   var s=salt();return hashPw(pw,s).then(function(h){
    var acc={username:username,name:$('cx-su-name').value.trim(),email:email,phone:$('cx-su-phone').value.trim(),company:$('cx-su-company').value.trim(),salt:s,hash:h,created:Date.now()};
    return accPut(acc).then(function(){setSession(username);status('Account created. Welcome, '+username+'.');notifyConnector({type:'signup',username:username,email:email,phone:acc.phone,site:location.href});viewSettings();});
   });
  }).catch(function(e){status(e.message);});
 };
}
function viewForgotUser(){
 show('<h3>Forgot username</h3><p class="cx-acc-note">Enter the email or phone used for your account on this device.</p>'
 +field('cx-fu-id','Email or phone','text','you@example.com or +91 …')
 +'<button type="button" class="cx-acc-btn" id="cx-do-fu">Find username</button><button type="button" class="cx-acc-btn alt" id="cx-back-login">Back to login</button><div id="cx-fu-out"></div>');
 $('cx-back-login').onclick=viewLogin;
 $('cx-do-fu').onclick=function(){findAccount($('cx-fu-id').value).then(function(acc){
  if(!acc){status('No account found on this device for that email/phone.');return;}
  var hint=acc.username.slice(0,2)+'***'+acc.username.slice(-1);
  $('cx-fu-out').innerHTML='<p>Username hint: <b>'+esc(hint)+'</b></p><a class="cx-acc-btn alt" href="mailto:'+esc(acc.email)+'?subject='+encodeURIComponent('Your CANOPS username')+'&body='+encodeURIComponent('Your CANOPS username is: '+acc.username)+'">Email username to me</a>';
  status('Account found. Use the hint, or email the username to yourself.');
 }).catch(function(e){status(e.message);});};
}
function viewForgotPw(){
 show('<h3>Forgot password</h3><p class="cx-acc-note">Enter your email, phone or username. A reset code will be created for the account on this device.</p>'
 +field('cx-fp-id','Email, phone or username','text','you@example.com')
 +'<button type="button" class="cx-acc-btn" id="cx-do-fp">Create reset code</button><button type="button" class="cx-acc-btn alt" id="cx-back-login2">Back to login</button><div id="cx-fp-out"></div>');
 $('cx-back-login2').onclick=viewLogin;
 $('cx-do-fp').onclick=function(){findAccount($('cx-fp-id').value).then(function(acc){
  if(!acc){status('No account found on this device for that email/phone/username.');return;}
  var code=String(Math.floor(100000+Math.random()*900000));var s=salt();
  return hashPw(code,s).then(function(h){
   acc.resetSalt=s;acc.resetHash=h;acc.resetExpires=Date.now()+15*60000;
   return accPut(acc).then(function(){
    return notifyConnector({type:'password-reset',username:acc.username,email:acc.email,phone:acc.phone,code:code,site:location.href}).then(function(sent){
     $('cx-fp-out').innerHTML=(sent?'<p>Reset code sent via the configured connector.</p>'
      :'<p><b>Static-site limit:</b> this website cannot send email/SMS by itself, so no email was sent. Your reset code for this device is <b style="font-size:22px">'+code+'</b> (valid 15 minutes). For true email/SMS reset, deploy Canop Connector/Firebase/Supabase.</p>'
      +'<a class="cx-acc-btn alt" href="mailto:'+esc(acc.email)+'?subject='+encodeURIComponent('CANOPS password reset code')+'&body='+encodeURIComponent('Your CANOPS reset code is '+code+' (valid 15 minutes).')+'">Email code to me</a>')
      +field('cx-rp-code','Reset code','text','6-digit code')+field('cx-rp-pw','New password (minimum 8 characters)','password','New password')
      +'<button type="button" class="cx-acc-btn" id="cx-do-reset">Reset password</button>';
     $('cx-do-reset').onclick=function(){
      var entered=$('cx-rp-code').value.trim(),npw=$('cx-rp-pw').value;
      if(npw.length<8){status('New password must be at least 8 characters.');return;}
      accGet(acc.username).then(function(fresh){
       if(!fresh||!fresh.resetHash||fresh.resetExpires<Date.now())throw new Error('Reset code expired. Create a new code.');
       return hashPw(entered,fresh.resetSalt).then(function(h2){
        if(h2!==fresh.resetHash)throw new Error('Incorrect reset code.');
        var ns=salt();return hashPw(npw,ns).then(function(nh){fresh.salt=ns;fresh.hash=nh;delete fresh.resetHash;delete fresh.resetSalt;delete fresh.resetExpires;return accPut(fresh);});
       });
      }).then(function(){status('Password reset. Please login with your new password.');viewLogin();}).catch(function(e){status(e.message);});
     };
    });
   });
  });
 }).catch(function(e){status(e.message);});};
}
function myRecords(){
 return new Promise(function(res){try{var r=indexedDB.open('canops-db',1);r.onsuccess=function(){var out=[];try{var cur=r.result.transaction('records').objectStore('records').openCursor();cur.onsuccess=function(){var c=cur.result;if(c){var v=Object.assign({},c.value);delete v.blob;out.push(v);c.continue();}else res(out);};cur.onerror=function(){res(out);};}catch(e){res(out);}};r.onerror=function(){res([]);};}catch(e){res([]);}});
}
function viewSettings(){
 var s=session();if(!s){viewLogin();return;}
 accGet(s.username).then(function(acc){
  if(!acc){clearSession();viewLogin();return;}
  show('<h3>Account settings</h3>'
  +field('cx-set-name','Full name','text','Your name')+field('cx-set-email','Email','email','you@example.com')
  +field('cx-set-phone','Phone','tel','+91 …')+field('cx-set-company','Company','text','Company')
  +'<button type="button" class="cx-acc-btn" id="cx-save-settings">Save settings</button>'
  +'<h3 style="margin-top:20px">Change password</h3>'+field('cx-set-cur','Current password','password','Current password')+field('cx-set-new','New password (minimum 8 characters)','password','New password')
  +'<button type="button" class="cx-acc-btn" id="cx-change-pw">Change password</button>'
  +'<h3 style="margin-top:20px">My data</h3><p class="cx-acc-note">Export your CANOPS records saved in this browser, or email a summary to yourself / the owner.</p>'
  +'<button type="button" class="cx-acc-btn alt" id="cx-export">Export my data (JSON)</button>'
  +'<button type="button" class="cx-acc-btn alt" id="cx-email-data">Send my data to email</button>'
  +'<div style="margin-top:16px"><button type="button" class="cx-acc-btn alt" id="cx-logout">Logout</button>'
  +'<button type="button" class="cx-acc-btn danger" id="cx-delete-acc">Delete account</button></div>');
  $('cx-set-name').value=acc.name||'';$('cx-set-email').value=acc.email||'';$('cx-set-phone').value=acc.phone||'';$('cx-set-company').value=acc.company||'';
  $('cx-save-settings').onclick=function(){
   var email=norm($('cx-set-email').value);
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){status('Enter a valid email address.');return;}
   acc.name=$('cx-set-name').value.trim();acc.email=email;acc.phone=$('cx-set-phone').value.trim();acc.company=$('cx-set-company').value.trim();
   accPut(acc).then(function(){status('Settings saved for '+acc.username+'.');notifyConnector({type:'settings',username:acc.username,email:acc.email,phone:acc.phone,company:acc.company});});
  };
  $('cx-change-pw').onclick=function(){
   var cur=$('cx-set-cur').value,npw=$('cx-set-new').value;
   if(npw.length<8){status('New password must be at least 8 characters.');return;}
   hashPw(cur,acc.salt).then(function(h){
    if(h!==acc.hash)throw new Error('Current password is incorrect.');
    var ns=salt();return hashPw(npw,ns).then(function(nh){acc.salt=ns;acc.hash=nh;return accPut(acc);});
   }).then(function(){status('Password changed.');}).catch(function(e){status(e.message);});
  };
  $('cx-export').onclick=function(){myRecords().then(function(records){
   var mine=records.filter(function(r){return !r.user||r.user===acc.username;});
   var blob=new Blob([JSON.stringify({account:{username:acc.username,name:acc.name,email:acc.email,phone:acc.phone,company:acc.company},records:mine,exported:new Date().toISOString()},null,2)],{type:'application/json'});
   var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='canops-my-data-'+acc.username+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
   status('Exported '+mine.length+' record(s) as JSON.');
  });};
  $('cx-email-data').onclick=function(){myRecords().then(function(records){
   var mine=records.filter(function(r){return !r.user||r.user===acc.username;});
   var summary=mine.slice(0,30).map(function(r){return '- ['+r.site+'] '+r.title+' ('+r.category+') '+(r.notes||'');}).join('\n');
   var body='CANOPS data for '+acc.username+' ('+acc.email+')\nRecords: '+mine.length+'\n\n'+summary+'\n\nFull data: use Export my data (JSON) in Account settings and attach the file.';
   notifyConnector({type:'data-email',username:acc.username,email:acc.email,records:mine}).then(function(sent){
    if(sent)status('Data sent via the configured connector.');
    else{window.location.href='mailto:'+encodeURIComponent(acc.email)+'?cc='+encodeURIComponent(OWNER)+'&subject='+encodeURIComponent('My CANOPS data')+'&body='+encodeURIComponent(body);status('Opened your mail app — press Send there. Nothing was sent automatically.');}
   });
  });};
  $('cx-logout').onclick=function(){clearSession();status('Logged out.');viewLogin();};
  $('cx-delete-acc').onclick=function(){if(!confirm('Delete this local account on this device?'))return;accDel(acc.username).then(function(){clearSession();status('Account deleted from this device.');viewLogin();});};
 });
}
btn.addEventListener('click',function(){modal.style.display='flex';status('');if(session())viewSettings();else viewLogin();});
$('cx-acc-close').addEventListener('click',function(){modal.style.display='none';});
modal.addEventListener('click',function(e){if(e.target===modal)modal.style.display='none';});
renderBtn();
/* Stamp new workspace records with logged-in user (scoping where feasible) */
setInterval(function(){
 var s=session();if(!s)return;
 try{var r=indexedDB.open('canops-db',1);r.onsuccess=function(){try{var tx=r.result.transaction('records','readwrite');var cur=tx.objectStore('records').openCursor();cur.onsuccess=function(){var c=cur.result;if(c){if(!c.value.user){c.value.user=s.username;c.update(c.value);}c.continue();}};}catch(e){}};}catch(e){}
},8000);
/* Visitor check-in: offer email to owner / connector */
document.addEventListener('submit',function(e){
 if(e.target&&e.target.id==='cx-visit-form'){
  var name=($('cx-vname')&&$('cx-vname').value)||'Guest';var purpose=($('cx-vpurpose')&&$('cx-vpurpose').value)||'';
  notifyConnector({type:'visitor-checkin',name:name,purpose:purpose,site:location.href,user:(session()||{}).username||''}).then(function(sent){
   if(!sent&&window.cxToast)window.cxToast('Check-in saved on this device. To email the owner, use Account → Send my data to email.');
  });
 }
},true);
})();

/* Clean user-facing UI: hide technical backend/database wording from normal pages. */
(function(){
'use strict';
function cleanText(t){
 if(!t)return t;
 var out=t
 .replace(/Live Database Workspace/g,'Workspace')
 .replace(/Real working database in this browser:[^.]*\./g,'Your saved items appear here.')
 .replace(/Create, edit and delete records below[^.]*\./g,'Create, edit and delete your items below.')
 .replace(/\(GitHub Pages is static hosting[^)]*\)/g,'')
 .replace(/IndexedDB \(canops-db\)/g,'saved on this device')
 .replace(/IndexedDB/g,'saved data')
 .replace(/in this browser's database \(IndexedDB\) on this device/g,'on this device')
 .replace(/Accounts and data are stored in this browser \(IndexedDB\) on this device\./g,'Your account is saved securely on this device.')
 .replace(/Passwords are salted and hashed, never stored in plain text\./g,'Your password is stored securely.')
 .replace(/This static website cannot by itself send email\/SMS or share accounts across devices — that needs the Canop Connector backend \(or Firebase\/Supabase\) deployed\./g,'')
 .replace(/Email buttons below open your mail app with a prefilled message; nothing is sent until you press Send in your mail app\./g,'Email buttons open your mail app with a prefilled message.')
 .replace(/Static-site limit:<\/b> this website cannot send email\/SMS by itself, so no email was sent\. Your reset code for this device is/g,'Your reset code is')
 .replace(/For true email\/SMS reset, deploy Canop Connector\/Firebase\/Supabase\./g,'')
 .replace(/Reset code sent via the configured connector\./g,'Reset code created.')
 .replace(/Data sent via the configured connector\./g,'Data sent.')
 .replace(/saved in IndexedDB/g,'saved')
 .replace(/Save .* to IndexedDB/g,'Saved')
 .replace(/in IndexedDB/g,'')
 .replace(/browser database/g,'saved items')
 .replace(/database workspace/gi,'workspace')
 .replace(/Database Workspace/g,'Workspace')
 .replace(/If you cannot see the OCR language dropdown, you are seeing an old cached page: reload, or open this page with \?v=ocr3 at the end of the link\./g,'Choose your language, choose your file, then convert.')
 .replace(/If you see this, the new page has loaded\./g,'')
 .replace(/\s{2,}/g,' ');
 return out;
}
function clean(){
 try{
  var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(function(n){var v=n.nodeValue;if(v&&/IndexedDB|static hosting|Connector|backend|Database Workspace|salted|hashed|cached page/i.test(v))n.nodeValue=cleanText(v);});
 }catch(e){}
}
clean();setInterval(clean,1500);
})();

/* Clean UI v2: replace technical paragraphs wholesale. */
(function(){
function clean(){
 document.querySelectorAll('.cx-sub').forEach(function(el){if(/database|IndexedDB|static|connector|backend/i.test(el.textContent))el.textContent='CANOPS — Cloud Analytics, Networking, Operations, Performance & Spend. Your saved items appear here.';});
 document.querySelectorAll('#cx-account-modal p').forEach(function(el){if(/Accounts and data|static website|connector|Firebase|Supabase|salted|hashed/i.test(el.textContent))el.textContent='Your account is saved securely on this device. Email buttons open your mail app with a prefilled message.';});
 document.querySelectorAll('p').forEach(function(el){if(/Static-site limit|cannot send email|deploy Canop|Firebase|Supabase/i.test(el.textContent)){var code=(el.textContent.match(/\b\d{6}\b/)||[])[0];el.innerHTML=code?('Your reset code is <b style="font-size:22px">'+code+'</b> (valid 15 minutes).'):'Your reset code is ready.';}});
 document.querySelectorAll('h2').forEach(function(el){el.textContent=el.textContent.replace(/Live Database Workspace/g,'Workspace');});
}
clean();setInterval(clean,1200);
})();
