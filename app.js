(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const nowTime = () => new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  const esc = str => String(str ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));

  const CATEGORY_META = {
    'Input': {color:'#5aa8ff', icon:'▧', desc:'Bring media into the workflow'},
    'AI Processing': {color:'#a87cff', icon:'✂', desc:'Analyze and enhance assets'},
    'Generation': {color:'#ef2d63', icon:'✦', desc:'Create images and scenes'},
    'Video': {color:'#ff6e59', icon:'▶', desc:'Generate and process motion'},
    'Editing': {color:'#31cee1', icon:'↗', desc:'Transform and grade media'},
    'LLM': {color:'#b26dff', icon:'◈', desc:'Language and prompt operations'},
    'Face': {color:'#ff5f8f', icon:'◉', desc:'Face-specific processing'},
    'Fashion': {color:'#f78dc7', icon:'♢', desc:'Virtual styling tools'},
    'Product': {color:'#f5a91f', icon:'◍', desc:'Ecommerce product production'},
    'Batch': {color:'#5e8cff', icon:'☷', desc:'Process collections and loops'},
    'Logic': {color:'#eb65ff', icon:'⑂', desc:'Conditional workflow control'},
    'Storage': {color:'#35d39a', icon:'⇩', desc:'Save and export outputs'},
    'Cloud': {color:'#55bff0', icon:'☁', desc:'Cloud storage destinations'},
    'Integration': {color:'#ff8e52', icon:'⌘', desc:'External creative platforms'},
    'Utilities': {color:'#9ca4b0', icon:'⚙', desc:'Workflow support nodes'},
    'Analytics': {color:'#44d7a8', icon:'⌁', desc:'Measure runtime and cost'}
  };

  const CATALOG_RAW = {
    'Input':['Import Image','Import Folder','Camera Capture','Screen Capture','Import Video','Import PSD','Import SVG','Clipboard','URL Image'],
    'AI Processing':['Remove Background','Subject Segmentation','Object Detection','Face Detection','Face Swap','Face Restoration','Upscale','Super Resolution','Denoise','Deblur','Colorize','Relight','Beauty Retouch','Skin Retouch','Remove Reflection','Remove Watermark','Remove Object','Remove Text','Inpainting','Outpainting','Smart Crop','AI Expand','Image Enhancement','Image Harmonization'],
    'Generation':['Generate Scene','Generate Background','Generate Product Mockup','Text to Image','Image to Image','Sketch to Image','Style Transfer','Consistent Character','AI Replace','Prompt Generator','Prompt Enhancer','Prompt Translate'],
    'Video':['Image to Video','Video to Video','Frame Interpolation','Motion Brush','Camera Motion','Lip Sync','Face Animation','Video Upscale','Video Denoise','Remove Flicker','Stabilization'],
    'Editing':['Resize','Rotate','Flip','Crop','Perspective','Color Correction','Exposure','Contrast','Saturation','White Balance','LUT','Blur','Sharpen'],
    'LLM':['Prompt','Chat','Summarize','Translate','Generate Caption','Generate Product Description','SEO Keywords','Brand Tone','Content Rewrite'],
    'Face':['Face Restore','Face Enhance','Face Beauty','Face Swap','Face Age','Face Expression','Face Pose','Face Crop'],
    'Fashion':['Virtual Try-on','Change Clothes','Change Hair','Change Makeup','Accessories'],
    'Product':['Shadow Generator','Reflection','Floating Product','Platform Generator','Lifestyle Scene','Product Packshot','Add Brand Kit','Watermark'],
    'Batch':['Loop','Batch Process','Split','Merge','Filter','Random Select','Delay'],
    'Logic':['If','Else','Switch','Compare','Boolean','Counter','Variable','Math','Merge','Wait','Repeat'],
    'Storage':['Save Image','Save Video','Save JSON','Export Campaign','Export PSD','Export PNG','Export JPG','Export WebP','Export MP4'],
    'Cloud':['Google Drive','Dropbox','OneDrive','S3','FTP'],
    'Integration':['Photoshop','Illustrator','Figma','Canva','Shopify','WooCommerce','Slack','Discord','Telegram'],
    'Utilities':['Timer','Logger','Metadata','Rename File','Duplicate','Cache','Memory','Preview','Debug'],
    'Analytics':['Performance Report','Cost Estimation','GPU Usage','Processing Time','Token Usage','Queue Status']
  };

  const inputNames = new Set(['Import Image','Import Folder','Camera Capture','Screen Capture','Import Video','Import PSD','Import SVG','Clipboard','URL Image','Boolean','Counter','Variable','Timer']);
  const textNames = new Set(['Prompt','Chat','Summarize','Translate','Generate Caption','Generate Product Description','SEO Keywords','Brand Tone','Content Rewrite','Prompt Generator','Prompt Enhancer','Prompt Translate']);
  const videoNames = new Set(['Import Video','Image to Video','Video to Video','Frame Interpolation','Motion Brush','Camera Motion','Lip Sync','Face Animation','Video Upscale','Video Denoise','Remove Flicker','Stabilization','Save Video','Export MP4']);
  const outputNames = new Set(['Save Image','Save Video','Save JSON','Export Campaign','Export PSD','Export PNG','Export JPG','Export WebP','Export MP4','Google Drive','Dropbox','OneDrive','S3','FTP']);

  const NodeRegistry = {
    items: Object.entries(CATALOG_RAW).flatMap(([category, names]) => names.map((name, i) => {
      let io = {inputs:[{name:'source', type:'Image'}], outputs:[{name:'result', type:'Image'}]};
      if (inputNames.has(name)) io = {inputs:[], outputs:[{name:'asset', type: videoNames.has(name) ? 'Video' : (name === 'Boolean' ? 'Boolean' : name === 'Counter' ? 'Number' : 'Image')}]};
      if (textNames.has(name)) io = {inputs:name === 'Prompt' ? [] : [{name:'text', type:'Text'}], outputs:[{name:'text', type:'Text'}]};
      if (videoNames.has(name) && !inputNames.has(name)) io = {inputs:[{name:'video', type:'Video'}], outputs:[{name:'video', type:'Video'}]};
      if (name === 'Image to Video') io = {inputs:[{name:'image',type:'Image'}],outputs:[{name:'video',type:'Video'}]};
      if (name === 'Prompt Generator') io = {inputs:[{name:'character',type:'Image'},{name:'object',type:'Image'}],outputs:[{name:'prompt',type:'Text'}]};
      if (name === 'Generate Scene' || name === 'Text to Image') io = {inputs:[{name:'prompt',type:'Text'},{name:'reference',type:'Image'}],outputs:[{name:'image',type:'Image'}]};
      if (name === 'Image to Image') io = {inputs:[{name:'source',type:'Image'},{name:'reference',type:'Image'},{name:'prompt',type:'Text'}],outputs:[{name:'image',type:'Image'}]};
      if (name === 'Consistent Character') io = {inputs:[{name:'source',type:'Image'},{name:'prompt',type:'Text'}],outputs:[{name:'image',type:'Image'}]};
      if (name === 'If' || name === 'Switch') io = {inputs:[{name:'condition',type:'Boolean'},{name:'value',type:'Any'}],outputs:[{name:'true',type:'Any'},{name:'false',type:'Any'}]};
      if (name === 'Compare') io = {inputs:[{name:'a',type:'Any'},{name:'b',type:'Any'}],outputs:[{name:'match',type:'Boolean'}]};
      if (name === 'Merge') io = {inputs:[{name:'a',type:'Any'},{name:'b',type:'Any'}],outputs:[{name:'merged',type:'Any'}]};
      if (outputNames.has(name)) io = {inputs:[{name:videoNames.has(name)?'video':'asset',type:videoNames.has(name)?'Video':'Any'}],outputs:[]};
      return {
        id:`${category.toLowerCase().replace(/\W+/g,'-')}-${name.toLowerCase().replace(/\W+/g,'-')}`,
        name, category, color:CATEGORY_META[category].color, icon:CATEGORY_META[category].icon,
        description: `${CATEGORY_META[category].desc}. ${name} node.`,
        badge: ['Generation','AI Processing','Face'].includes(category) ? (i % 3 === 0 ? 'GPU' : 'AI') : ['Cloud','Integration'].includes(category) ? 'API' : (i % 7 === 0 ? 'PRO' : ''),
        ...io
      };
    })),
    find(name){ return this.items.find(n => n.name === name) || this.items[0]; }
  };

  const DEFAULT_PROMPT = 'Create a cinematic vertical 9:16 first-person POV shot from the character’s own eyes while standing. Both hands hold a very large, wide, retro Citizen-style desktop calculator. Preserve the exact calculator shape, wide proportions, display, solar panel, button layout, materials, labels, and colors from the reference. The character is standing, not sitting. Show a small part of the blue shirt, beige trousers, wristwatch, and shoes below. Use a dark studio background with warm cinematic edge lighting. The calculator must dominate the width of the frame.';

  const templates = ['Product Photography','Fashion Shoot','Beauty Retouch','Ecommerce Packshot','YouTube Thumbnail','Instagram Post','Instagram Story','TikTok Cover','LinkedIn Banner','AI Avatar','Portrait Studio','Architecture Render','Interior Design','Food Photography','Jewelry Photography','Car Photography','Real Estate','Background Removal','Brand Campaign','Batch Processing'].map((name,i)=>({name,category:['Product','Social','Portrait','Architecture'][i%4],nodes:6+(i%9),time:(7.8+i*.7).toFixed(1),cost:(.12+(i%8)*.06).toFixed(2),rating:(4.5+(i%5)*.1).toFixed(1),tier:i%3?'Pro':'Free'}));

  function makeNode(name, x, y, extra={}){
    const def = NodeRegistry.find(name);
    return {
      id:uid('node'), type:def.name, title:extra.title || def.name, category:def.category, x, y, width:210,
      status:'idle', progress:0, disabled:false, locked:false, collapsed:false,
      summary:extra.summary || defaultSummary(def.name), badge:def.badge, inputs:def.inputs, outputs:def.outputs,
      data:defaultNodeData(def.name), image:extra.image || '', ...extra
    };
  }
  function defaultSummary(name){
    const map={
      'Import Image':'Choose a source image','Prompt Generator':'POV composition prompt','Prompt Enhancer':'Cinematic detail + constraints','Consistent Character':'Identity strength · 98%','Generate Scene':'Model · Cobra Image XL','Image to Image':'Reference strength · 82%','Face Restoration':'Natural restoration · 24%','Relight':'Warm cinematic edge light','Upscale':'2× · Super Resolution','Smart Crop':'Vertical 9:16 · Subject aware','Export PNG':'1080 × 1920 · PNG'
    }; return map[name] || `Configure ${name.toLowerCase()}`;
  }
  function defaultNodeData(name){
    const data={strength:65, model:'Cobra Image XL', seed:842193, guidance:7.5, aspect:'9:16', width:1080, height:1920, cache:true, priority:'Normal', prompt:''};
    if(name==='Prompt Generator') data.prompt=DEFAULT_PROMPT;
    if(name==='Prompt Enhancer') data.prompt='Enhance cinematic realism while preserving all identity and reference constraints.';
    if(name==='Consistent Character') Object.assign(data,{identity:98,faceConsistency:'Maximum',preserveAge:true,preserveEthnicity:true,preserveStructure:true,expressionFreedom:'Medium',poseFreedom:'High',clothingFreedom:'Medium'});
    return data;
  }

  function createDefaultWorkflow(){
    const nodes=[
      makeNode('Import Image',80,180,{title:'Import Character Reference',summary:'character-reference.png',image:'character-reference.png'}),
      makeNode('Import Image',80,345,{title:'Import Calculator Reference',summary:'calculator-reference.jpg',image:'calculator-reference.jpg'}),
      makeNode('Prompt Generator',390,230),
      makeNode('Prompt Enhancer',680,230),
      makeNode('Consistent Character',970,230),
      makeNode('Generate Scene',1260,230),
      makeNode('Image to Image',1550,230),
      makeNode('Face Restoration',1840,135),
      makeNode('Relight',1840,330),
      makeNode('Upscale',2130,230),
      makeNode('Smart Crop',2420,230),
      makeNode('Export PNG',2710,230,{image:'final-preview.png'})
    ];
    const n=nodes;
    const connections=[
      [n[0],n[2],0,0],[n[1],n[2],0,0],[n[2],n[3],0,0],[n[3],n[4],0,1],[n[0],n[4],0,0],
      [n[4],n[5],0,1],[n[3],n[5],0,0],[n[5],n[6],0,0],[n[1],n[6],0,1],
      [n[6],n[7],0,0],[n[6],n[8],0,0],[n[7],n[9],0,0],[n[8],n[9],0,0],[n[9],n[10],0,0],[n[10],n[11],0,0]
    ].map(([a,b,sp,tp])=>({id:uid('conn'),from:a.id,to:b.id,sourcePort:sp,targetPort:tp,type:'Image',disabled:false}));
    return {
      nodes,connections,
      frames:[
        {id:uid('frame'),title:'1 · REFERENCES',x:45,y:115,w:285,h:425,color:'#5aa8ff'},
        {id:uid('frame'),title:'2 · PROMPT & IDENTITY',x:355,y:165,w:870,h:255,color:'#a87cff'},
        {id:uid('frame'),title:'3 · GENERATION',x:1235,y:165,w:570,h:255,color:'#ef2d63'},
        {id:uid('frame'),title:'4 · ENHANCEMENT',x:1815,y:75,w:820,h:455,color:'#30d4e7'},
        {id:uid('frame'),title:'5 · EXPORT',x:2680,y:165,w:280,h:255,color:'#35d39a'}
      ],
      notes:[
        {id:uid('note'),x:390,y:455,w:280,text:'**Identity lock**\nPreserve exact facial structure, age, skin tone, and distinctive features from the character reference.'},
        {id:uid('note'),x:1260,y:455,w:260,text:'**Composition rule**\nStanding POV. Calculator remains wide and dominates the horizontal frame.'}
      ]
    };
  }

  class AppState {
    constructor(){
      this.storageKey='cobra-workflow-v3';
      this.history=[];this.future=[];this.selected=new Set();this.selectedConnection=null;
      this.panX=80;this.panY=35;this.zoom=.72;this.grid=true;this.minimap=true;
      this.spaceDown=false;this.running=false;this.paused=false;this.stopRequested=false;
      this.mouseWorld={x:600,y:300};this.recent=[];this.favorites=new Set(['Generate Scene','Consistent Character','Upscale']);
      this.variables=[
        {name:'PROJECT_NAME',type:'Text',value:'POV Calculator Campaign'}, {name:'ASPECT_RATIO',type:'Text',value:'9:16'},
        {name:'OUTPUT_WIDTH',type:'Number',value:'1080'}, {name:'OUTPUT_HEIGHT',type:'Number',value:'1920'},
        {name:'BRAND_COLOR',type:'Color',value:'#ef2d63'}, {name:'IDENTITY_STRENGTH',type:'Number',value:'98'}, {name:'EXPORT_FORMAT',type:'Text',value:'PNG'}
      ];
      this.logs=[
        {type:'info',message:'Workflow ready. Drop files or add nodes from the library.'},
        {type:'success',message:'Local execution engine initialized.'}
      ];
      this.queue=[
        {name:'Summer product batch',priority:'High',progress:64,status:'Running',cost:'$0.78',gpu:'GPU 0'},
        {name:'Portrait restoration',priority:'Normal',progress:22,status:'Queued',cost:'$0.19',gpu:'GPU 1'},
        {name:'Marketplace preview',priority:'Low',progress:0,status:'Queued',cost:'$0.12',gpu:'Auto'}
      ];
      const saved=this.load();
      const base=saved || createDefaultWorkflow();
      this.nodes=base.nodes;this.connections=base.connections;this.frames=base.frames||[];this.notes=base.notes||[];
      if(saved){Object.assign(this,{panX:saved.panX??80,panY:saved.panY??35,zoom:saved.zoom??.72,variables:saved.variables||this.variables,recent:saved.recent||[],favorites:new Set(saved.favorites||[...this.favorites])});}
    }
    snapshot(){ return JSON.stringify({nodes:this.nodes,connections:this.connections,frames:this.frames,notes:this.notes,panX:this.panX,panY:this.panY,zoom:this.zoom,variables:this.variables,recent:this.recent,favorites:[...this.favorites]}); }
    pushHistory(){this.history.push(this.snapshot());if(this.history.length>50)this.history.shift();this.future=[];updateUndoButtons();}
    restore(raw){const d=JSON.parse(raw);Object.assign(this,d);this.favorites=new Set(d.favorites||[]);this.selected.clear();this.selectedConnection=null;renderAll();}
    undo(){if(!this.history.length)return;this.future.push(this.snapshot());this.restore(this.history.pop());updateUndoButtons();}
    redo(){if(!this.future.length)return;this.history.push(this.snapshot());this.restore(this.future.pop());updateUndoButtons();}
    save(){localStorage.setItem(this.storageKey,this.snapshot());}
    load(){try{return JSON.parse(localStorage.getItem(this.storageKey))}catch{return null}}
  }

  const state=new AppState();
  let libraryTab='all', libraryCategory='All', inspectorTab='parameters', execTab='console';
  let dragState=null, panState=null, selectionState=null, connectionDrag=null, resizeState=null;
  let commandIndex=0, commandItems=[], spaceGestureUsed=false;

  const refs={
    nodeList:$('#nodeList'),categoryFilter:$('#categoryFilter'),nodeSearchInput:$('#nodeSearchInput'),
    viewport:$('#canvasViewport'),world:$('#world'),grid:$('#canvasGrid'),nodesLayer:$('#nodesLayer'),connectionGroup:$('#connectionGroup'),tempConnection:$('#tempConnection'),
    frameLayer:$('#frameLayer'),notesLayer:$('#notesLayer'),selectionBox:$('#selectionBox'),inspectorEmpty:$('#inspectorEmpty'),inspectorContent:$('#inspectorContent'),inspectorBody:$('#inspectorBody'),
    executionContent:$('#executionContent'),contextMenu:$('#contextMenu'),commandPalette:$('#commandPalette'),commandInput:$('#commandInput'),commandResults:$('#commandResults'),
    minimap:$('#minimap'),minimapContent:$('#minimapContent'),minimapViewport:$('#minimapViewport')
  };

  const mobileMedia=window.matchMedia('(max-width: 860px)');
  const mobilePanelClasses=['mobile-nav-open','mobile-library-open','mobile-inspector-open','mobile-console-open'];
  function syncMobilePanels(){
    const open=mobilePanelClasses.some(c=>document.body.classList.contains(c));
    document.body.classList.toggle('mobile-panel-open',open);
    const map={mobileNodesBtn:'mobile-library-open',mobileInspectorBtn:'mobile-inspector-open',mobileLogsBtn:'mobile-console-open'};
    Object.entries(map).forEach(([id,cls])=>$('#'+id)?.classList.toggle('active',document.body.classList.contains(cls)));
    $('#mobileCanvasBtn')?.classList.toggle('active',!open);
  }
  function closeMobilePanels(){mobilePanelClasses.forEach(c=>document.body.classList.remove(c));syncMobilePanels()}
  function toggleMobilePanel(cls){
    const willOpen=!document.body.classList.contains(cls);mobilePanelClasses.forEach(c=>document.body.classList.remove(c));
    if(willOpen)document.body.classList.add(cls);syncMobilePanels();
  }
  function prepareMobileCanvas(){
    if(!mobileMedia.matches)return;
    if(state.zoom<.88){state.zoom=.92;state.panX=12;state.panY=12;}
    state.minimap=false;
  }
  prepareMobileCanvas();


  function portColor(type){return {Image:'#ef2d63',Video:'#ff6e59',Text:'#a879ff',Boolean:'#35d39a',Number:'#ffa62b',JSON:'#5aa8ff',Mask:'#e66aff',Any:'#99919c'}[type]||'#99919c'}
  function addRecent(name){state.recent=[name,...state.recent.filter(x=>x!==name)].slice(0,12);state.save();}
  function renderLibrary(){
    const q=refs.nodeSearchInput.value.trim().toLowerCase();
    let list=NodeRegistry.items.filter(n=>(libraryCategory==='All'||n.category===libraryCategory)&&(n.name.toLowerCase().includes(q)||n.category.toLowerCase().includes(q)));
    if(libraryTab==='recent') list=state.recent.map(n=>NodeRegistry.find(n)).filter(Boolean);
    if(libraryTab==='favorites') list=list.filter(n=>state.favorites.has(n.name));
    refs.nodeList.innerHTML='';
    if(!list.length){refs.nodeList.innerHTML='<div style="padding:30px 10px;color:#655e69;text-align:center;font-size:9px">No nodes found</div>';return;}
    let last='';
    list.forEach(def=>{
      if(libraryTab==='all' && def.category!==last){const label=document.createElement('div');label.className='node-category-label';label.textContent=def.category.toUpperCase();refs.nodeList.append(label);last=def.category;}
      const el=document.createElement('div');el.className='library-node';el.draggable=true;el.dataset.node=def.name;
      el.innerHTML=`<div class="node-icon" style="--node-color:${def.color};background:${def.color}18;color:${def.color}">${def.icon}</div><div class="library-copy"><strong>${esc(def.name)}</strong><small>${esc(def.description)}</small></div><button class="add-node" title="Add node">+</button><button class="favorite-star ${state.favorites.has(def.name)?'active':''}" title="Favorite">★</button>`;
      el.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-cobra-node',def.name);e.dataTransfer.effectAllowed='copy';});
      el.querySelector('.add-node').onclick=e=>{e.stopPropagation();addNode(def.name,state.mouseWorld.x,state.mouseWorld.y);};
      el.querySelector('.favorite-star').onclick=e=>{e.stopPropagation();toggleFavorite(def.name);};
      el.ondblclick=()=>addNode(def.name,state.mouseWorld.x,state.mouseWorld.y);
      refs.nodeList.append(el);
    });
  }
  function renderCategoryFilter(){
    refs.categoryFilter.innerHTML=['All',...Object.keys(CATEGORY_META)].map(c=>`<button class="${c===libraryCategory?'active':''}" data-cat="${c}">${c}</button>`).join('');
    refs.categoryFilter.onclick=e=>{const b=e.target.closest('button');if(!b)return;libraryCategory=b.dataset.cat;renderCategoryFilter();renderLibrary();};
  }
  function toggleFavorite(name){state.favorites.has(name)?state.favorites.delete(name):state.favorites.add(name);state.save();renderLibrary();toast('info','Favorites updated',`${name} ${state.favorites.has(name)?'added to':'removed from'} favorites.`);}

  function renderAll(){renderFrames();renderNotes();renderNodes();renderConnections();applyTransform();renderInspector();renderMinimap();renderExecution();updateStats();state.save();}
  function applyTransform(){
    refs.world.style.transform=`translate(${state.panX}px,${state.panY}px) scale(${state.zoom})`;
    refs.grid.style.backgroundSize=`${22*state.zoom}px ${22*state.zoom}px`;
    refs.grid.style.backgroundPosition=`${state.panX}px ${state.panY}px`;
    refs.grid.classList.toggle('hidden-grid',!state.grid);
    $('#zoomValueBtn').textContent=`${Math.round(state.zoom*100)}%`;$('#topZoom').textContent=`${Math.round(state.zoom*100)}%`;
    renderMinimap();
  }
  function renderFrames(){
    refs.frameLayer.innerHTML='';
    state.frames.forEach(f=>{const el=document.createElement('div');el.className='workflow-frame';el.dataset.frameId=f.id;el.style.cssText=`left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px;--frame-color:${f.color}`;el.innerHTML=`<div class="frame-title">${esc(f.title)}<span>${nodesInsideFrame(f).length} nodes</span></div>`;refs.frameLayer.append(el);});
  }
  function nodesInsideFrame(f){return state.nodes.filter(n=>n.x>=f.x&&n.y>=f.y&&n.x+n.width<=f.x+f.w&&n.y+108<=f.y+f.h)}
  function renderNotes(){
    refs.notesLayer.innerHTML='';state.notes.forEach(n=>{const el=document.createElement('div');el.className='sticky-note';el.dataset.noteId=n.id;el.style.cssText=`left:${n.x}px;top:${n.y}px;width:${n.w||210}px`;el.innerHTML=n.text.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');refs.notesLayer.append(el);});
  }
  function renderNodes(){
    refs.nodesLayer.innerHTML='';
    state.nodes.forEach(node=>{
      const def=NodeRegistry.find(node.type);const el=document.createElement('article');
      el.className=`workflow-node ${state.selected.has(node.id)?'selected':''} ${node.status||'idle'} ${node.disabled?'disabled':''} ${node.locked?'locked':''}`;
      el.dataset.nodeId=node.id;el.style.cssText=`left:${node.x}px;top:${node.y}px;width:${node.width||210}px;--node-color:${def.color}`;
      const preview=node.image?`<div class="node-preview" style="background-image:url('${node.image}')"></div>`:'';
      const inputs=(node.inputs||[]).map((p,i)=>`<span class="port input" data-port-kind="input" data-port-index="${i}" data-port-type="${p.type}" style="top:${55+i*22}px;--port-color:${portColor(p.type)}" title="${p.name} · ${p.type}"></span><span class="port-label input" style="top:${56+i*22}px">${esc(p.name)}</span>`).join('');
      const outputs=(node.outputs||[]).map((p,i)=>`<span class="port output" data-port-kind="output" data-port-index="${i}" data-port-type="${p.type}" style="top:${55+i*22}px;--port-color:${portColor(p.type)}" title="${p.name} · ${p.type}"></span><span class="port-label output" style="top:${56+i*22}px">${esc(p.name)}</span>`).join('');
      el.innerHTML=`${inputs}${outputs}<header class="node-header"><div class="node-icon">${def.icon}</div><div class="node-heading"><strong>${esc(node.title)}</strong><small>${esc(node.category.toUpperCase())}</small></div><button class="node-menu-btn" title="Node menu">•••</button></header><div class="node-body">${preview}<div class="node-summary">${esc(node.summary)}</div><div class="node-meta"><span class="node-state">${statusLabel(node)}</span><span class="node-badge">${node.badge||'LOCAL'} · ${node.runtime||'—'}</span></div><div class="node-progress"><i style="width:${node.progress||0}%"></i></div></div><span class="node-resize"></span>`;
      refs.nodesLayer.append(el);
    });
  }
  function statusLabel(n){return ({idle:'IDLE',running:'RUNNING',success:'DONE',warning:'WARNING',error:'ERROR',cached:'CACHED'})[n.status]||String(n.status).toUpperCase()}
  function nodePortPos(node, kind, index){return {x:node.x+(kind==='output'?(node.width||210):0),y:node.y+60+index*22};}
  function renderConnections(){
    refs.connectionGroup.innerHTML='';
    state.connections.forEach(c=>{
      const a=state.nodes.find(n=>n.id===c.from),b=state.nodes.find(n=>n.id===c.to);if(!a||!b)return;
      const p1=nodePortPos(a,'output',c.sourcePort||0),p2=nodePortPos(b,'input',c.targetPort||0);const dx=Math.max(65,Math.abs(p2.x-p1.x)*.48);
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',`M ${p1.x} ${p1.y} C ${p1.x+dx} ${p1.y}, ${p2.x-dx} ${p2.y}, ${p2.x} ${p2.y}`);path.setAttribute('class',`connection ${state.selectedConnection===c.id?'selected':''} ${c.running?'running':''} ${c.disabled?'disabled':''}`);path.dataset.connectionId=c.id;path.style.stroke=portColor(c.type||'Image');refs.connectionGroup.append(path);
    });
  }
  function renderMinimap(){
    if(!state.minimap){refs.minimap.hidden=true;return}refs.minimap.hidden=false;
    const all=[...state.nodes.map(n=>({x:n.x,y:n.y,w:n.width||210,h:110})),...state.frames.map(f=>({x:f.x,y:f.y,w:f.w,h:f.h}))];
    if(!all.length)return;const minX=Math.min(...all.map(i=>i.x))-80,minY=Math.min(...all.map(i=>i.y))-80,maxX=Math.max(...all.map(i=>i.x+i.w))+80,maxY=Math.max(...all.map(i=>i.y+i.h))+80;const W=maxX-minX,H=maxY-minY,s=Math.min(160/W,100/H);
    refs.minimapContent.innerHTML='';
    state.frames.forEach(f=>{const d=document.createElement('div');d.className='minimap-frame';d.style.cssText=`left:${(f.x-minX)*s}px;top:${(f.y-minY)*s}px;width:${f.w*s}px;height:${f.h*s}px`;refs.minimapContent.append(d)});
    state.nodes.forEach(n=>{const d=document.createElement('div');d.className='minimap-node';d.style.cssText=`left:${(n.x-minX)*s}px;top:${(n.y-minY)*s}px;width:${(n.width||210)*s}px;height:${110*s}px;background:${NodeRegistry.find(n.type).color};opacity:${n.status==='running'?1:.72}`;refs.minimapContent.append(d)});
    const rect=refs.viewport.getBoundingClientRect();const worldLeft=-state.panX/state.zoom,worldTop=-state.panY/state.zoom,worldW=rect.width/state.zoom,worldH=rect.height/state.zoom;
    refs.minimapViewport.style.cssText=`left:${(worldLeft-minX)*s}px;top:${(worldTop-minY)*s}px;width:${worldW*s}px;height:${worldH*s}px`;
    refs.minimap.dataset.map=JSON.stringify({minX,minY,s});
  }

  function addNode(name,x,y,extra={}){state.pushHistory();const n=makeNode(name,Math.round((x-105)/11)*11,Math.round((y-55)/11)*11,extra);state.nodes.push(n);state.selected=new Set([n.id]);addRecent(name);renderAll();if(mobileMedia.matches)closeMobilePanels();toast('success','Node added',`${name} was added to the workflow.`);return n;}
  function deleteSelection(){if(!state.selected.size&&!state.selectedConnection)return;state.pushHistory();if(state.selectedConnection){state.connections=state.connections.filter(c=>c.id!==state.selectedConnection);state.selectedConnection=null;}if(state.selected.size){state.nodes=state.nodes.filter(n=>!state.selected.has(n.id));state.connections=state.connections.filter(c=>!state.selected.has(c.from)&&!state.selected.has(c.to));state.selected.clear();}renderAll();toast('info','Selection deleted','The selected workflow items were removed.');}
  function duplicateSelection(){if(!state.selected.size)return;state.pushHistory();const old=[...state.selected].map(id=>state.nodes.find(n=>n.id===id)).filter(Boolean),map=new Map(),copies=[];old.forEach(n=>{const c=structuredClone(n);c.id=uid('node');c.x+=28;c.y+=28;c.title=`${n.title} Copy`;c.status='idle';c.progress=0;map.set(n.id,c.id);copies.push(c)});state.nodes.push(...copies);state.connections.filter(c=>map.has(c.from)&&map.has(c.to)).forEach(c=>state.connections.push({...c,id:uid('conn'),from:map.get(c.from),to:map.get(c.to)}));state.selected=new Set(copies.map(c=>c.id));renderAll();}
  function selectNode(id,add=false){if(!add)state.selected.clear();state.selected.has(id)&&add?state.selected.delete(id):state.selected.add(id);state.selectedConnection=null;renderNodes();renderConnections();renderInspector();}
  function copySelection(){const nodes=state.nodes.filter(n=>state.selected.has(n.id));if(!nodes.length)return;localStorage.setItem('cobra-clipboard',JSON.stringify(nodes));toast('info','Copied',`${nodes.length} node${nodes.length>1?'s':''} copied.`);}
  function pasteSelection(){try{const data=JSON.parse(localStorage.getItem('cobra-clipboard')||'[]');if(!data.length)return;state.pushHistory();const copies=data.map(n=>({...n,id:uid('node'),x:n.x+45,y:n.y+45,status:'idle',progress:0}));state.nodes.push(...copies);state.selected=new Set(copies.map(n=>n.id));renderAll();}catch{toast('error','Paste failed','The clipboard data is invalid.')}}

  function getWorldPoint(clientX,clientY){const r=refs.viewport.getBoundingClientRect();return {x:(clientX-r.left-state.panX)/state.zoom,y:(clientY-r.top-state.panY)/state.zoom};}
  function startNodeDrag(e,nodeEl){const id=nodeEl.dataset.nodeId,n=state.nodes.find(x=>x.id===id);if(!n||n.locked||e.button!==0)return;if(!state.selected.has(id))selectNode(id,e.shiftKey);state.pushHistory();const p=getWorldPoint(e.clientX,e.clientY);const originals=[...state.selected].map(sid=>{const x=state.nodes.find(n=>n.id===sid);return{x,id:sid,ox:x.x,oy:x.y}});dragState={start:p,originals};e.preventDefault();}
  function moveNodeDrag(e){if(!dragState)return;const p=getWorldPoint(e.clientX,e.clientY),dx=p.x-dragState.start.x,dy=p.y-dragState.start.y;dragState.originals.forEach(o=>{const n=state.nodes.find(n=>n.id===o.id);if(n&&!n.locked){n.x=Math.round((o.ox+dx)/11)*11;n.y=Math.round((o.oy+dy)/11)*11;const el=$(`[data-node-id="${n.id}"]`);if(el){el.style.left=n.x+'px';el.style.top=n.y+'px'}}});renderConnections();renderMinimap();}
  function endNodeDrag(){if(!dragState)return;dragState=null;state.save();renderFrames();}

  function beginConnection(e,port){if(port.dataset.portKind!=='output')return;const nodeEl=port.closest('.workflow-node'),node=state.nodes.find(n=>n.id===nodeEl.dataset.nodeId);const idx=Number(port.dataset.portIndex);connectionDrag={nodeId:node.id,index:idx,type:port.dataset.portType,start:nodePortPos(node,'output',idx)};refs.tempConnection.hidden=false;e.stopPropagation();e.preventDefault();}
  function moveConnection(e){if(!connectionDrag)return;const p=getWorldPoint(e.clientX,e.clientY),a=connectionDrag.start,dx=Math.max(65,Math.abs(p.x-a.x)*.48);refs.tempConnection.setAttribute('d',`M ${a.x} ${a.y} C ${a.x+dx} ${a.y}, ${p.x-dx} ${p.y}, ${p.x} ${p.y}`);}
  function endConnection(e){if(!connectionDrag)return;const target=e.target.closest('.port.input');if(target){const nodeEl=target.closest('.workflow-node'),toId=nodeEl.dataset.nodeId,tt=target.dataset.portType;if(toId!==connectionDrag.nodeId && compatible(connectionDrag.type,tt)){state.pushHistory();state.connections.push({id:uid('conn'),from:connectionDrag.nodeId,to:toId,sourcePort:connectionDrag.index,targetPort:Number(target.dataset.portIndex),type:connectionDrag.type,disabled:false});toast('success','Nodes connected',`${connectionDrag.type} connection created.`);}else toast('error','Invalid connection',`Cannot connect ${connectionDrag.type} to ${tt}.`);}connectionDrag=null;refs.tempConnection.hidden=true;refs.tempConnection.setAttribute('d','');renderAll();}
  function compatible(a,b){return a===b||a==='Any'||b==='Any'||(a==='Image'&&b==='Mask')}

  function renderInspector(){
    const id=[...state.selected][0],n=state.nodes.find(x=>x.id===id);$('#mobileInspectorBtn')?.classList.toggle('has-selection',!!n);if(!n){refs.inspectorEmpty.classList.remove('hidden');refs.inspectorContent.classList.add('hidden');return}
    refs.inspectorEmpty.classList.add('hidden');refs.inspectorContent.classList.remove('hidden');const def=NodeRegistry.find(n.type);
    $('#inspectorTitle').textContent=n.title;$('#inspectorSubtitle').textContent=n.category.toUpperCase();$('#inspectorIcon').textContent=def.icon;$('#inspectorIcon').style.cssText=`--node-color:${def.color};background:${def.color}18;color:${def.color}`;
    $$('#inspectorTabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===inspectorTab));
    refs.inspectorBody.innerHTML=inspectorHtml(n,inspectorTab);bindInspector(n);
  }
  function inspectorHtml(n,tab){
    if(tab==='preview')return `<div class="preview-pane" style="background-image:url('${n.image||'final-preview.png'}')"></div><div class="info-card" style="margin-top:12px">Preview data is simulated locally. Connect a compatible source node to update this result.</div>`;
    if(tab==='inputs')return `<div class="property-section"><h4>INPUT PORTS</h4>${(n.inputs||[]).map((p,i)=>`<div class="toggle-row"><span><i style="color:${portColor(p.type)}">●</i> ${esc(p.name)}</span><span>${p.type}</span></div>`).join('')||'<div class="info-card">This node has no input ports.</div>'}</div>`;
    if(tab==='outputs')return `<div class="property-section"><h4>OUTPUT PORTS</h4>${(n.outputs||[]).map(p=>`<div class="toggle-row"><span><i style="color:${portColor(p.type)}">●</i> ${esc(p.name)}</span><span>${p.type}</span></div>`).join('')||'<div class="info-card">This node has no output ports.</div>'}</div>`;
    if(tab==='advanced')return `<div class="property-section"><h4>EXECUTION</h4>${toggleField('Cache result','cache',n.data.cache)}${toggleField('Skip if input unchanged','skip',n.data.skip)}${toggleField('Continue on warning','continue',n.data.continue)}</div><div class="field"><label>GPU Priority</label><select data-field="priority"><option>Low</option><option ${n.data.priority==='Normal'?'selected':''}>Normal</option><option>High</option><option>Realtime</option></select></div><div class="field"><label>Retry count</label><input type="number" data-field="retry" value="${n.data.retry||2}" min="0" max="10"></div><div class="info-card">Node ID: ${n.id}<br>Local execution · deterministic cache enabled</div>`;
    let special='';
    if(n.type==='Consistent Character')special=`${rangeField('Identity Strength','identity',n.data.identity||98,0,100,'%')}<div class="field"><label>Facial Consistency</label><select data-field="faceConsistency"><option>Balanced</option><option selected>Maximum</option></select></div>${toggleField('Preserve Age','preserveAge',n.data.preserveAge)}${toggleField('Preserve Ethnicity','preserveEthnicity',n.data.preserveEthnicity)}${toggleField('Preserve Facial Structure','preserveStructure',n.data.preserveStructure)}<div class="field"><label>Expression Freedom</label><select data-field="expressionFreedom"><option>Low</option><option selected>Medium</option><option>High</option></select></div><div class="field"><label>Pose Freedom</label><select data-field="poseFreedom"><option>Low</option><option>Medium</option><option selected>High</option></select></div>`;
    if(['Prompt Generator','Prompt Enhancer','Generate Scene','Text to Image','Image to Image'].includes(n.type))special+=`<div class="field"><label>Prompt</label><textarea data-field="prompt">${esc(n.data.prompt||DEFAULT_PROMPT)}</textarea></div>`;
    return `<div class="property-section"><h4>NODE</h4><div class="field"><label>Display name</label><input type="text" data-field="title" value="${esc(n.title)}"></div><div class="field"><label>Operation</label><select data-field="model"><option>Cobra Image XL</option><option>Cobra Turbo</option><option>Local SDXL</option><option>Flux Pro</option></select></div>${special||rangeField('Strength','strength',n.data.strength||65,0,100,'%')}</div><div class="property-section"><h4>OUTPUT</h4><div class="field"><label>Aspect ratio</label><select data-field="aspect"><option ${n.data.aspect==='9:16'?'selected':''}>9:16</option><option>1:1</option><option>16:9</option><option>4:5</option></select></div><div class="field"><label>Seed</label><input type="number" data-field="seed" value="${n.data.seed||842193}"></div>${rangeField('Guidance','guidance',n.data.guidance||7.5,1,20,'')}</div><div class="info-card">Non-destructive processing is enabled. The original asset remains unchanged.</div>`;
  }
  function rangeField(label,key,value,min,max,suffix){return `<div class="field"><label>${label}<span>${value}${suffix}</span></label><div class="range-wrap"><input type="range" data-field="${key}" min="${min}" max="${max}" step="${max<=20?.1:1}" value="${value}"><span class="range-value">${value}${suffix}</span></div></div>`}
  function toggleField(label,key,on){return `<div class="toggle-row"><span>${label}</span><button class="toggle ${on?'on':''}" data-toggle="${key}" aria-label="${label}"></button></div>`}
  function bindInspector(n){
    $$('[data-field]',refs.inspectorBody).forEach(el=>{const evt=el.tagName==='TEXTAREA'||el.tagName==='INPUT'?'input':'change';el.addEventListener(evt,()=>{const key=el.dataset.field,val=el.type==='range'||el.type==='number'?Number(el.value):el.value;if(key==='title')n.title=val;else n.data[key]=val;updateNodeSummary(n,key,val);renderNodes();renderConnections();if(el.type==='range'){const out=el.parentElement.querySelector('.range-value');if(out)out.textContent=el.value+(el.max==='100'?'%':'');}})});
    $$('[data-toggle]',refs.inspectorBody).forEach(b=>b.onclick=()=>{const k=b.dataset.toggle;n.data[k]=!n.data[k];b.classList.toggle('on',n.data[k]);renderNodes();state.save();});
  }
  function updateNodeSummary(n,key,val){if(key==='identity')n.summary=`Identity strength · ${val}%`;else if(key==='aspect')n.summary=`${val} · ${n.data.width||1080}×${n.data.height||1920}`;else if(key==='strength')n.summary=`${n.type} · ${val}%`;state.save();}

  function renderExecution(){
    $$('.execution-tabs [data-exec-tab]').forEach(b=>b.classList.toggle('active',b.dataset.execTab===execTab));
    if(execTab==='console'||execTab==='errors'){
      const logs=execTab==='errors'?state.logs.filter(l=>l.type==='error'):state.logs;refs.executionContent.innerHTML=logs.map(l=>`<div class="log-entry ${l.type||'info'}"><time>${l.time||'--:--:--'}</time><span>${esc(l.message)}</span></div>`).join('')||'<div class="log-entry">No entries yet.</div>';refs.executionContent.scrollTop=refs.executionContent.scrollHeight;
    } else if(execTab==='queue'){
      refs.executionContent.innerHTML=`<div class="queue-table">${state.queue.map((j,i)=>`<div class="queue-row" draggable="true" data-job="${i}"><strong>${esc(j.name)}</strong><span>${j.priority}</span><div class="queue-progress"><i style="width:${j.progress}%"></i></div><span>${j.status}</span><span>${j.cost}</span><button class="icon-btn" data-cancel-job="${i}">×</button></div>`).join('')}</div>`;
    } else if(execTab==='analytics'){
      refs.executionContent.innerHTML=`<div class="analytics-grid"><div class="metric-card"><small>PROCESSING TIME</small><strong>14.8s</strong><i style="--v:74%"></i></div><div class="metric-card"><small>ESTIMATED COST</small><strong>$0.42</strong><i style="--v:42%"></i></div><div class="metric-card"><small>GPU UTILIZATION</small><strong>84%</strong><i style="--v:84%"></i></div><div class="metric-card"><small>PEAK MEMORY</small><strong>10.7 GB</strong><i style="--v:67%"></i></div></div>`;
    } else refs.executionContent.innerHTML='<div class="results-grid"><div class="log-entry success">Latest result · 1080 × 1920 PNG · 12 nodes · $0.42</div></div>';
  }
  function log(message,type='info'){state.logs.push({message,type,time:nowTime()});renderExecution();}
  function updateStats(){
    const required=state.nodes.filter(n=>n.inputs?.length&&!state.connections.some(c=>c.to===n.id)).length;$('#requiredCount').textContent=required;$('#requiredCount').parentElement.style.display=required?'flex':'none';
    $('#runningCount').textContent=state.nodes.filter(n=>n.status==='running').length;$('#failedCount').textContent=state.nodes.filter(n=>n.status==='error').length;
  }

  async function runWorkflow(startNodeId=null){
    if(state.running){toast('warning','Workflow already running','Stop or wait for the current execution.');return}
    const required=state.nodes.filter(n=>n.inputs?.length&&!state.connections.some(c=>c.to===n.id)&&!['Prompt Generator'].includes(n.type));
    if(required.length && !startNodeId){required.forEach(n=>n.status='warning');renderAll();toast('warning','Validation notice',`${required.length} node inputs are optional or unconnected. Continuing demo execution.`);}
    state.running=true;state.stopRequested=false;$('#runBtn').classList.add('hidden');$('#stopBtn').classList.remove('hidden');$('#queueStatus').textContent='Workflow running';log('Workflow validation completed. Starting local execution.','success');
    const order=executionOrder(startNodeId);const started=performance.now();
    for(const node of order){
      if(state.stopRequested)break;while(state.paused&&!state.stopRequested)await sleep(120);
      node.status='running';node.progress=4;node.runtime='0.0s';state.connections.filter(c=>c.to===node.id).forEach(c=>c.running=true);renderNodes();renderConnections();updateStats();log(`Running ${node.title}…`,'info');
      const dur=380+Math.random()*850;const steps=10;for(let i=1;i<=steps;i++){if(state.stopRequested)break;await sleep(dur/steps);node.progress=i*10;node.runtime=`${(dur*i/steps/1000).toFixed(1)}s`;renderNodes();}
      state.connections.forEach(c=>c.running=false);if(state.stopRequested){node.status='warning';log(`Execution stopped at ${node.title}.`,'warning');break}
      node.status=Math.random()<.12?'cached':'success';node.progress=100;renderNodes();renderConnections();log(`${node.title} completed in ${(dur/1000).toFixed(2)}s${node.status==='cached'?' · cache hit':''}.`,'success');
    }
    state.running=false;$('#runBtn').classList.remove('hidden');$('#stopBtn').classList.add('hidden');$('#queueStatus').textContent=state.stopRequested?'Execution stopped':'Queue idle';updateStats();
    if(!state.stopRequested){const rt=((performance.now()-started)/1000).toFixed(1);$('#finalRuntime').textContent=`${rt}s`;log(`Workflow completed successfully in ${rt}s. Output exported as PNG.`,'success');$('#completedCount').textContent=Number($('#completedCount').textContent)+1;setTimeout(()=>openModal('previewModal'),350);}
    state.save();
  }
  function executionOrder(startId){
    let nodes=[...state.nodes];if(startId){const reachable=new Set([startId]);let changed=true;while(changed){changed=false;state.connections.forEach(c=>{if(reachable.has(c.from)&&!reachable.has(c.to)){reachable.add(c.to);changed=true}})}nodes=nodes.filter(n=>reachable.has(n.id));}
    const indeg=new Map(nodes.map(n=>[n.id,0]));state.connections.forEach(c=>{if(indeg.has(c.to)&&indeg.has(c.from))indeg.set(c.to,indeg.get(c.to)+1)});const q=nodes.filter(n=>indeg.get(n.id)===0),out=[];while(q.length){const n=q.shift();out.push(n);state.connections.filter(c=>c.from===n.id).forEach(c=>{if(indeg.has(c.to)){indeg.set(c.to,indeg.get(c.to)-1);if(indeg.get(c.to)===0)q.push(nodes.find(n=>n.id===c.to))}})}return out.length===nodes.length?out:nodes;
  }
  function stopWorkflow(){state.stopRequested=true;state.paused=false;toast('warning','Stopping workflow','The active node will stop safely.');}

  function autoLayout(){state.pushHistory();const order=executionOrder(),levels=new Map();order.forEach(n=>{const parents=state.connections.filter(c=>c.to===n.id).map(c=>levels.get(c.from)||0);levels.set(n.id,parents.length?Math.max(...parents)+1:0)});const buckets={};order.forEach(n=>(buckets[levels.get(n.id)]??=[]).push(n));Object.entries(buckets).forEach(([level,list])=>list.forEach((n,i)=>{n.x=80+Number(level)*285;n.y=120+i*165}));state.frames=[];renderAll();toast('success','Auto layout complete','Nodes were arranged from left to right.');}
  function fitView(){if(!state.nodes.length)return;const minX=Math.min(...state.nodes.map(n=>n.x))-70,minY=Math.min(...state.nodes.map(n=>n.y))-70,maxX=Math.max(...state.nodes.map(n=>n.x+(n.width||210)))+70,maxY=Math.max(...state.nodes.map(n=>n.y+130))+70,r=refs.viewport.getBoundingClientRect();state.zoom=clamp(Math.min(r.width/(maxX-minX),r.height/(maxY-minY)),.25,1.2);state.panX=-minX*state.zoom+(r.width-(maxX-minX)*state.zoom)/2;state.panY=-minY*state.zoom+(r.height-(maxY-minY)*state.zoom)/2;applyTransform();}
  function zoomAt(factor,cx,cy){const r=refs.viewport.getBoundingClientRect(),x=cx-r.left,y=cy-r.top,wx=(x-state.panX)/state.zoom,wy=(y-state.panY)/state.zoom;state.zoom=clamp(state.zoom*factor,.2,2.2);state.panX=x-wx*state.zoom;state.panY=y-wy*state.zoom;applyTransform();}

  function showContextMenu(e,type,id){
    e.preventDefault();e.stopPropagation();let items=[];
    if(type==='node')items=[['▶','Run Node',()=>runWorkflow(id)],['↦','Run From Here',()=>runWorkflow(id)],['⚙','Open Inspector',()=>selectNode(id)],['⧉','Duplicate',duplicateSelection],['□','Copy',copySelection],['◌','Disable / Enable',()=>toggleNodeProp(id,'disabled')],['⌖','Lock Position',()=>toggleNodeProp(id,'locked')],['★','Add to Favorites',()=>toggleFavorite(state.nodes.find(n=>n.id===id).type)],['','sep'],['⌫','Delete',deleteSelection,'danger']];
    else if(type==='connection')items=[['◉','Inspect Data',()=>toast('info','Connection data','Image · 1080×1920 · 8-bit RGB')],['◌','Disable Connection',()=>{const c=state.connections.find(c=>c.id===id);c.disabled=!c.disabled;renderConnections()}],['','sep'],['⌫','Delete Connection',()=>{state.selectedConnection=id;deleteSelection()},'danger']];
    else if(type==='frame')items=[['✎','Rename',()=>renameFrame(id)],['⌘','Auto Arrange Children',()=>autoArrangeFrame(id)],['⌖','Select Children',()=>selectFrameChildren(id)],['','sep'],['⌫','Delete Frame',()=>{state.frames=state.frames.filter(f=>f.id!==id);renderAll()},'danger']];
    else items=[['+','Add Node',()=>openCommandPalette()],['⌕','Search Nodes',()=>openCommandPalette()],['□','Paste',pasteSelection],['⌘','Select All',()=>{state.selected=new Set(state.nodes.map(n=>n.id));renderAll()}],['','sep'],['↹','Auto Layout',autoLayout],['▤','Add Sticky Note',()=>addSticky(state.mouseWorld.x,state.mouseWorld.y)],['▣','Create Frame',()=>addFrame(state.mouseWorld.x,state.mouseWorld.y)],['{}','Workflow Variables',()=>openModal('variablesModal')],['⊡','Fit View',fitView],['#','Toggle Grid',()=>{state.grid=!state.grid;applyTransform()}]];
    refs.contextMenu.innerHTML=items.map((it,i)=>it[1]==='sep'?'<div class="separator"></div>':`<button data-i="${i}" class="${it[3]||''}"><span>${it[0]}</span>${it[1]}</button>`).join('');
    refs.contextMenu.hidden=false;const w=205,h=items.length*31;refs.contextMenu.style.left=Math.min(e.clientX,innerWidth-w-8)+'px';refs.contextMenu.style.top=Math.min(e.clientY,innerHeight-h-8)+'px';
    refs.contextMenu.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;items[Number(b.dataset.i)][2]?.();hideContextMenu();};
  }
  function hideContextMenu(){refs.contextMenu.hidden=true}
  function toggleNodeProp(id,key){const n=state.nodes.find(n=>n.id===id);if(n){n[key]=!n[key];renderAll()}}
  function renameFrame(id){const f=state.frames.find(f=>f.id===id),name=prompt('Frame name',f.title);if(name){f.title=name;renderFrames()}}
  function selectFrameChildren(id){const f=state.frames.find(f=>f.id===id);state.selected=new Set(nodesInsideFrame(f).map(n=>n.id));renderAll()}
  function autoArrangeFrame(id){const f=state.frames.find(f=>f.id===id),nodes=nodesInsideFrame(f);nodes.forEach((n,i)=>{n.x=f.x+30+(i%3)*235;n.y=f.y+55+Math.floor(i/3)*145});renderAll()}
  function addSticky(x,y){state.pushHistory();state.notes.push({id:uid('note'),x,y,w:220,text:'**New note**\nDouble-click to edit this workflow note.'});renderAll()}
  function addFrame(x,y){state.pushHistory();state.frames.push({id:uid('frame'),title:'NEW GROUP',x,y,w:520,h:300,color:'#ef2d63'});renderAll()}

  function openCommandPalette(){hideContextMenu();refs.commandPalette.hidden=false;refs.commandInput.value='';commandIndex=0;renderCommandResults();setTimeout(()=>refs.commandInput.focus(),30)}
  function closeCommandPalette(){refs.commandPalette.hidden=true}
  function fuzzyScore(name,q){name=name.toLowerCase();q=q.toLowerCase();if(name.includes(q))return 100-q.length;let score=0,j=0;for(const c of name){if(c===q[j]){score+=2;j++}}return j===q.length?score:-1}
  function renderCommandResults(){const q=refs.commandInput.value.trim();commandItems=NodeRegistry.items.map(n=>({n,s:q?fuzzyScore(n.name,q):state.favorites.has(n.name)?90:state.recent.includes(n.name)?80:10})).filter(x=>x.s>=0).sort((a,b)=>b.s-a.s).slice(0,14).map(x=>x.n);commandIndex=clamp(commandIndex,0,Math.max(0,commandItems.length-1));refs.commandResults.innerHTML=commandItems.map((n,i)=>`<div class="command-item ${i===commandIndex?'active':''}" data-command-i="${i}"><div class="node-icon" style="--node-color:${n.color};background:${n.color}18;color:${n.color}">${n.icon}</div><div><strong>${esc(n.name)}</strong><small>${esc(n.description)}</small></div><em>${n.category}</em></div>`).join('');}
  function chooseCommand(i=commandIndex){const n=commandItems[i];if(!n)return;addNode(n.name,state.mouseWorld.x,state.mouseWorld.y);closeCommandPalette();}

  function renderTemplates(filter='All'){const filters=['All','Free','Pro','Most Popular','Newest','Fastest','Lowest Cost'];$('#templateFilters').innerHTML=filters.map(x=>`<button class="${x===filter?'active':''}" data-template-filter="${x}">${x}</button>`).join('');let list=templates;if(filter==='Free'||filter==='Pro')list=list.filter(t=>t.tier===filter);if(filter==='Lowest Cost')list=[...list].sort((a,b)=>a.cost-b.cost);if(filter==='Fastest')list=[...list].sort((a,b)=>a.time-b.time);$('#templateGrid').innerHTML=list.map((t,i)=>`<article class="template-card"><div class="template-thumb"></div><div class="template-body"><small>${t.category.toUpperCase()} · ${t.tier.toUpperCase()}</small><h3>${esc(t.name)}</h3><div class="template-stats"><span>${t.nodes} nodes</span><span>${t.time}s</span><span>$${t.cost}</span><span>★ ${t.rating}</span></div><div class="template-actions"><button data-preview-template="${esc(t.name)}">Preview</button><button data-install-template="${esc(t.name)}">Install</button></div></div></article>`).join('');}
  function installTemplate(name){confirmAction('Install template?',`Replace the current canvas with the “${name}” template workflow?`,()=>{const demo=createDefaultWorkflow();demo.nodes.forEach((n,i)=>{n.title=i===0?`${name} Source`:n.title});Object.assign(state,demo);state.selected.clear();renderAll();closeModal('templatesModal');toast('success','Template installed',`${name} is ready to edit.`);});}
  function renderVariables(){const q=($('#variableSearch')?.value||'').toLowerCase();$('#variablesTable').innerHTML=state.variables.filter(v=>v.name.toLowerCase().includes(q)).map((v,i)=>`<div class="variable-row" data-var-index="${i}"><input data-var-key="name" value="${esc(v.name)}"><select data-var-key="type"><option ${v.type==='Text'?'selected':''}>Text</option><option ${v.type==='Number'?'selected':''}>Number</option><option ${v.type==='Boolean'?'selected':''}>Boolean</option><option ${v.type==='Color'?'selected':''}>Color</option></select><input data-var-key="value" value="${esc(v.value)}"><button data-copy-var="${v.name}" title="Copy token">⧉</button><button data-delete-var="${i}" title="Delete">×</button></div>`).join('');}

  function openModal(id){$('#'+id).hidden=false;if(id==='templatesModal')renderTemplates();if(id==='variablesModal')renderVariables()}
  function closeModal(id){$('#'+id).hidden=true}
  let confirmCallback=null;
  function confirmAction(title,message,callback){$('#confirmTitle').textContent=title;$('#confirmMessage').textContent=message;confirmCallback=callback;openModal('confirmModal')}
  function toast(type,title,message){const el=document.createElement('div');el.className=`toast ${type}`;el.innerHTML=`<i>${type==='success'?'✓':type==='error'?'!':type==='warning'?'△':'i'}</i><div><strong>${esc(title)}</strong><p>${esc(message)}</p></div>`;$('#toastRegion').append(el);setTimeout(()=>{el.style.opacity='0';el.style.transform='translateX(20px)';setTimeout(()=>el.remove(),250)},3500)}

  function exportWorkflow(){const data=state.snapshot(),blob=new Blob([JSON.stringify(JSON.parse(data),null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cobra-pov-calculator-workflow.json';a.click();URL.revokeObjectURL(a.href);toast('success','Workflow exported','JSON file downloaded successfully.')}
  function importWorkflow(file){const reader=new FileReader();reader.onload=()=>{try{state.pushHistory();state.restore(reader.result);toast('success','Workflow imported','The workflow was rebuilt from JSON.')}catch{toast('error','Import failed','The selected file is not a valid COBRA workflow.')}};reader.readAsText(file)}
  function downloadResult(){const a=document.createElement('a');a.href='final-preview.png';a.download='cobra-pov-calculator-final.png';a.click();}

  function updateUndoButtons(){$('#undoBtn').disabled=!state.history.length;$('#redoBtn').disabled=!state.future.length}

  // Canvas interactions
  refs.viewport.addEventListener('pointerdown',e=>{
    const node=e.target.closest('.workflow-node'),port=e.target.closest('.port'),frame=e.target.closest('.workflow-frame'),note=e.target.closest('.sticky-note');
    if(port){beginConnection(e,port);return}
    if(node){if(e.target.closest('.node-menu-btn')){selectNode(node.dataset.nodeId);showContextMenu(e,'node',node.dataset.nodeId);return}if(e.target.closest('.node-resize')){const n=state.nodes.find(n=>n.id===node.dataset.nodeId);resizeState={n,startX:e.clientX,startW:n.width||210};return}startNodeDrag(e,node);return}
    if(frame&&e.target.closest('.frame-title')){const f=state.frames.find(f=>f.id===frame.dataset.frameId),p=getWorldPoint(e.clientX,e.clientY),children=nodesInsideFrame(f).map(n=>({id:n.id,x:n.x,y:n.y}));dragState={frame:f,start:p,fx:f.x,fy:f.y,children};state.pushHistory();return}
    if(note){const n=state.notes.find(n=>n.id===note.dataset.noteId),p=getWorldPoint(e.clientX,e.clientY);dragState={note:n,start:p,nx:n.x,ny:n.y};state.pushHistory();return}
    if(e.button===1||state.spaceDown){spaceGestureUsed=state.spaceDown;panState={x:e.clientX,y:e.clientY,panX:state.panX,panY:state.panY};refs.viewport.classList.add('panning');e.preventDefault();return}
    if(e.button===0){state.selected.clear();state.selectedConnection=null;renderNodes();renderConnections();renderInspector();selectionState={startX:e.clientX,startY:e.clientY};refs.selectionBox.hidden=false;Object.assign(refs.selectionBox.style,{left:(e.clientX-refs.viewport.getBoundingClientRect().left)+'px',top:(e.clientY-refs.viewport.getBoundingClientRect().top)+'px',width:'0',height:'0'});}
  });
  window.addEventListener('pointermove',e=>{
    state.mouseWorld=getWorldPoint(e.clientX,e.clientY);
    if(connectionDrag){moveConnection(e);return}
    if(resizeState){resizeState.n.width=clamp(resizeState.startW+(e.clientX-resizeState.startX)/state.zoom,180,420);renderNodes();renderConnections();return}
    if(panState){state.panX=panState.panX+e.clientX-panState.x;state.panY=panState.panY+e.clientY-panState.y;applyTransform();return}
    if(dragState?.frame){const p=getWorldPoint(e.clientX,e.clientY),dx=p.x-dragState.start.x,dy=p.y-dragState.start.y;dragState.frame.x=dragState.fx+dx;dragState.frame.y=dragState.fy+dy;dragState.children.forEach(c=>{const n=state.nodes.find(n=>n.id===c.id);n.x=c.x+dx;n.y=c.y+dy});renderFrames();renderNodes();renderConnections();return}
    if(dragState?.note){const p=getWorldPoint(e.clientX,e.clientY);dragState.note.x=dragState.nx+p.x-dragState.start.x;dragState.note.y=dragState.ny+p.y-dragState.start.y;renderNotes();return}
    moveNodeDrag(e);
    if(selectionState){const r=refs.viewport.getBoundingClientRect(),x1=selectionState.startX-r.left,y1=selectionState.startY-r.top,x2=e.clientX-r.left,y2=e.clientY-r.top;Object.assign(refs.selectionBox.style,{left:Math.min(x1,x2)+'px',top:Math.min(y1,y2)+'px',width:Math.abs(x2-x1)+'px',height:Math.abs(y2-y1)+'px'});}
  });
  window.addEventListener('pointerup',e=>{
    if(connectionDrag){endConnection(e);return}if(resizeState){resizeState=null;state.save()}if(panState){panState=null;refs.viewport.classList.remove('panning');state.save()}if(dragState){if(dragState.frame||dragState.note){dragState=null;state.save();renderAll()}else endNodeDrag()}
    if(selectionState){const box=refs.selectionBox.getBoundingClientRect();state.nodes.forEach(n=>{const el=$(`[data-node-id="${n.id}"]`);if(!el)return;const r=el.getBoundingClientRect();if(r.right>=box.left&&r.left<=box.right&&r.bottom>=box.top&&r.top<=box.bottom)state.selected.add(n.id)});selectionState=null;refs.selectionBox.hidden=true;renderNodes();renderInspector();}
  });
  refs.viewport.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.deltaY<0?1.1:.9,e.clientX,e.clientY)},{passive:false});
  refs.viewport.addEventListener('contextmenu',e=>{const node=e.target.closest('.workflow-node'),conn=e.target.closest('.connection'),frame=e.target.closest('.workflow-frame');if(node){selectNode(node.dataset.nodeId);showContextMenu(e,'node',node.dataset.nodeId)}else if(conn){state.selectedConnection=conn.dataset.connectionId;renderConnections();showContextMenu(e,'connection',conn.dataset.connectionId)}else if(frame)showContextMenu(e,'frame',frame.dataset.frameId);else showContextMenu(e,'canvas')});
  refs.viewport.addEventListener('dblclick',e=>{const node=e.target.closest('.workflow-node'),note=e.target.closest('.sticky-note');if(node){selectNode(node.dataset.nodeId);return}if(note){const n=state.notes.find(n=>n.id===note.dataset.noteId),v=prompt('Edit note',n.text.replace(/\n/g,'\n'));if(v!==null){n.text=v;renderNotes()}}else openCommandPalette()});
  refs.viewport.addEventListener('dragover',e=>{e.preventDefault();refs.viewport.classList.add('drag-over')});refs.viewport.addEventListener('dragleave',()=>refs.viewport.classList.remove('drag-over'));
  refs.viewport.addEventListener('drop',e=>{e.preventDefault();refs.viewport.classList.remove('drag-over');const p=getWorldPoint(e.clientX,e.clientY),nodeName=e.dataTransfer.getData('application/x-cobra-node');if(nodeName){addNode(nodeName,p.x,p.y);return}const files=[...e.dataTransfer.files];files.forEach((file,i)=>{const isVideo=file.type.startsWith('video/'),n=addNode(isVideo?'Import Video':'Import Image',p.x+i*35,p.y+i*35,{title:file.name,summary:`${(file.size/1024/1024).toFixed(1)} MB · ${file.type||'file'}`});if(file.type.startsWith('image/')){const reader=new FileReader();reader.onload=()=>{n.image=reader.result;renderNodes();state.save()};reader.readAsDataURL(file)}})});

  // UI bindings
  refs.nodeSearchInput.addEventListener('input',renderLibrary);$('#clearNodeSearch').onclick=()=>{refs.nodeSearchInput.value='';renderLibrary()};
  $$('.library-tabs button[data-library-tab]').forEach(b=>b.onclick=()=>{libraryTab=b.dataset.libraryTab;$$('.library-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderLibrary()});
  $('#collapseLibraryBtn').onclick=()=>{if(mobileMedia.matches)closeMobilePanels();else document.body.classList.toggle('library-collapsed')};
  $('#mobileMenuBtn').onclick=()=>toggleMobilePanel('mobile-nav-open');
  $('#mobileNavCloseBtn').onclick=closeMobilePanels;
  $('#mobileNodesBtn').onclick=()=>toggleMobilePanel('mobile-library-open');
  $('#mobileCanvasBtn').onclick=closeMobilePanels;
  $('#mobileInspectorBtn').onclick=()=>toggleMobilePanel('mobile-inspector-open');
  $('#mobileInspectorCloseBtn').onclick=closeMobilePanels;
  $('#mobileLogsBtn').onclick=()=>toggleMobilePanel('mobile-console-open');
  $('#mobileScrim').onclick=closeMobilePanels;

  $$('.primary-nav button').forEach(b=>b.onclick=()=>{if(b.dataset.nav==='Workflow')return;toast('info',b.dataset.nav,`${b.dataset.nav} is available as a simulated workspace in this prototype.`)});
  $('#globalSearchBtn').onclick=openCommandPalette;$('#saveBtn').onclick=()=>{state.save();toast('success','Workflow saved','All nodes, positions, and settings were saved locally.')};
  $('#runBtn').onclick=()=>runWorkflow();$('#stopBtn').onclick=stopWorkflow;$('#undoBtn').onclick=()=>state.undo();$('#redoBtn').onclick=()=>state.redo();$('#fitBtn').onclick=fitView;$('#fitViewBtn').onclick=fitView;$('#autoLayoutBtn').onclick=autoLayout;
  $('#zoomInBtn').onclick=()=>zoomAt(1.12,refs.viewport.getBoundingClientRect().left+refs.viewport.clientWidth/2,refs.viewport.getBoundingClientRect().top+refs.viewport.clientHeight/2);$('#zoomOutBtn').onclick=()=>zoomAt(.89,refs.viewport.getBoundingClientRect().left+refs.viewport.clientWidth/2,refs.viewport.getBoundingClientRect().top+refs.viewport.clientHeight/2);$('#zoomValueBtn').onclick=()=>{state.zoom=1;state.panX=30;state.panY=30;applyTransform()};
  $('#gridToggleBtn').onclick=e=>{state.grid=!state.grid;e.currentTarget.classList.toggle('active',state.grid);applyTransform()};$('#minimapToggleBtn').onclick=e=>{state.minimap=!state.minimap;e.currentTarget.classList.toggle('active',state.minimap);renderMinimap()};
  $('#deleteSelectedBtn').onclick=deleteSelection;$('#templatesBtn').onclick=()=>openModal('templatesModal');
  $$('#inspectorTabs button').forEach(b=>b.onclick=()=>{inspectorTab=b.dataset.tab;renderInspector()});
  $$('.execution-tabs [data-exec-tab]').forEach(b=>b.onclick=()=>{execTab=b.dataset.execTab;renderExecution()});$('#clearConsoleBtn').onclick=()=>{state.logs=[];renderExecution()};$('#toggleConsoleBtn').onclick=()=>$('#executionPanel').classList.toggle('collapsed');
  $('#commandInput').addEventListener('input',()=>{commandIndex=0;renderCommandResults()});$('#commandInput').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){commandIndex=clamp(commandIndex+1,0,commandItems.length-1);renderCommandResults();e.preventDefault()}if(e.key==='ArrowUp'){commandIndex=clamp(commandIndex-1,0,commandItems.length-1);renderCommandResults();e.preventDefault()}if(e.key==='Enter'){chooseCommand();e.preventDefault()}if(e.key==='Escape')closeCommandPalette()});$('#commandResults').onclick=e=>{const item=e.target.closest('[data-command-i]');if(item)chooseCommand(Number(item.dataset.commandI))};
  refs.commandPalette.addEventListener('pointerdown',e=>{if(e.target===refs.commandPalette)closeCommandPalette()});
  $$('[data-close-modal]').forEach(b=>b.onclick=()=>closeModal(b.dataset.closeModal));
  $('#templateFilters').onclick=e=>{const b=e.target.closest('[data-template-filter]');if(b)renderTemplates(b.dataset.templateFilter)};$('#templateGrid').onclick=e=>{const install=e.target.closest('[data-install-template]'),preview=e.target.closest('[data-preview-template]');if(install)installTemplate(install.dataset.installTemplate);if(preview)toast('info','Template preview',`${preview.dataset.previewTemplate} contains a production-ready node graph.`)};
  $('#addVariableBtn').onclick=()=>{state.variables.push({name:'NEW_VARIABLE',type:'Text',value:''});renderVariables()};$('#variableSearch').addEventListener('input',renderVariables);$('#variablesTable').addEventListener('input',e=>{const row=e.target.closest('[data-var-index]');if(!row)return;const index=Number(row.dataset.varIndex),key=e.target.dataset.varKey;if(key)state.variables[index][key]=e.target.value;state.save()});$('#variablesTable').addEventListener('click',e=>{const del=e.target.closest('[data-delete-var]'),copy=e.target.closest('[data-copy-var]');if(del){state.variables.splice(Number(del.dataset.deleteVar),1);renderVariables()}if(copy){navigator.clipboard?.writeText(`{{${copy.dataset.copyVar}}}`);toast('success','Variable copied',`{{${copy.dataset.copyVar}}} copied to clipboard.`)}});
  $('#confirmActionBtn').onclick=()=>{confirmCallback?.();confirmCallback=null;closeModal('confirmModal')};$('#downloadResultBtn').onclick=downloadResult;
  $('#minimap').addEventListener('pointerdown',e=>{const m=JSON.parse(refs.minimap.dataset.map||'{}');if(!m.s)return;const r=refs.minimap.getBoundingClientRect(),wx=m.minX+(e.clientX-r.left)/m.s,wy=m.minY+(e.clientY-r.top)/m.s,vr=refs.viewport.getBoundingClientRect();state.panX=vr.width/2-wx*state.zoom;state.panY=vr.height/2-wy*state.zoom;applyTransform()});

  document.addEventListener('click',e=>{if(!e.target.closest('#contextMenu'))hideContextMenu()});
  document.addEventListener('keydown',e=>{
    const typing=['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);if(e.code==='Space'&&!typing){state.spaceDown=true;if(!e.repeat)spaceGestureUsed=false;e.preventDefault()}
    if(typing)return;const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.key.toLowerCase()==='k'){openCommandPalette();e.preventDefault()}else if(mod&&e.key.toLowerCase()==='z'&&!e.shiftKey){state.undo();e.preventDefault()}else if((mod&&e.shiftKey&&e.key.toLowerCase()==='z')||(mod&&e.key.toLowerCase()==='y')){state.redo();e.preventDefault()}else if(mod&&e.key.toLowerCase()==='c'){copySelection();e.preventDefault()}else if(mod&&e.key.toLowerCase()==='v'){pasteSelection();e.preventDefault()}else if(mod&&e.key.toLowerCase()==='d'){duplicateSelection();e.preventDefault()}else if(mod&&e.key.toLowerCase()==='a'){state.selected=new Set(state.nodes.map(n=>n.id));renderAll();e.preventDefault()}else if(mod&&e.key.toLowerCase()==='s'){state.save();toast('success','Saved','Workflow saved locally.');e.preventDefault()}else if(e.key==='Delete'||e.key==='Backspace')deleteSelection();else if(e.key.toLowerCase()==='f')fitView();else if(e.key==='Home'){state.zoom=1;state.panX=30;state.panY=30;applyTransform()}else if(e.key.toLowerCase()==='g'){state.grid=!state.grid;applyTransform()}else if(e.key.toLowerCase()==='m'){state.minimap=!state.minimap;renderMinimap()}else if(e.key.toLowerCase()==='r')runWorkflow();else if(e.key==='Escape'){closeMobilePanels();hideContextMenu();closeCommandPalette();$$('.modal-backdrop').forEach(m=>m.hidden=true);state.selected.clear();renderAll()}
  });
  document.addEventListener('keyup',e=>{if(e.code==='Space'){state.spaceDown=false;if(!spaceGestureUsed&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))openCommandPalette();spaceGestureUsed=false}});
  window.addEventListener('beforeunload',()=>state.save());window.addEventListener('resize',()=>{if(!mobileMedia.matches)closeMobilePanels();applyTransform();renderMinimap()});mobileMedia.addEventListener?.('change',()=>{if(mobileMedia.matches)prepareMobileCanvas();else closeMobilePanels();applyTransform();renderMinimap()});

  // Add import/export menu to secondary actions by context click
  $('#saveBtn').addEventListener('contextmenu',e=>{e.preventDefault();refs.contextMenu.innerHTML=`<button id="exportNow">⇩ Export workflow JSON</button><button id="importNow">⇧ Import workflow JSON</button><button id="variablesNow">{} Workflow variables</button>`;refs.contextMenu.hidden=false;refs.contextMenu.style.left=(e.clientX-110)+'px';refs.contextMenu.style.top=(e.clientY+5)+'px';$('#exportNow').onclick=exportWorkflow;$('#importNow').onclick=()=>$('#workflowImportInput').click();$('#variablesNow').onclick=()=>openModal('variablesModal')});
  $('#workflowImportInput').onchange=e=>e.target.files[0]&&importWorkflow(e.target.files[0]);

  renderCategoryFilter();renderLibrary();renderAll();updateUndoButtons();
  setTimeout(()=>toast('success','COBRA engine ready','Interactive workflow canvas loaded successfully.'),500);
})();
