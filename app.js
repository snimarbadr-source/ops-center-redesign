(() => {
  const $ = (id)=>document.getElementById(id);

  const receiverName = $('receiverName');
  const receiverCode = $('receiverCode');
  const deputyName   = $('deputyName');
  const deputyCode   = $('deputyCode');

  const dropzone   = $('dropzone');
  const imageInput = $('imageInput');
  const progressBar= $('progressBar');
  const progressText=$('progressText');

  const textInput = $('textInput');
  const importTextBtn = $('importTextBtn');
  const clearTextBtn  = $('clearTextBtn');

  const rowsTbody = $('rowsTbody');
  const resultBox = $('resultBox');
  const copyBtn   = $('copyBtn');
  const addRowBtn = $('addRowBtn');

  const modal = $('modal');
  const modalBackdrop = $('modalBackdrop');
  const modalClose = $('modalClose');
  const modalCancel= $('modalCancel');
  const modalSave  = $('modalSave');
  const mName = $('mName');
  const mCode = $('mCode');
  const mLoc  = $('mLoc');
  const mState= $('mState');

  const LOCS = ['لوس','ساندي','بوليتو'];
  const STATES = ['في الميدان','مشغول','خارج الخدمة'];

  let rows = [];
  let editingId = null;

  const uid = ()=> Math.random().toString(36).slice(2) + Date.now().toString(36);

  function setProgress(p){
    const v = Math.max(0, Math.min(100, Math.round(p)));
    progressBar.style.width = v+'%';
    progressText.textContent = v+'%';
  }

  function sanitizeCode(s){
    return (s||'').toString().toUpperCase()
      .replace(/[\u200f\u200e\s]/g,'')
      .replace(/[–—]/g,'-')
      .replace(/[^A-Z0-9\-]/g,'')
      .replace(/-/g,'');
  }

  function sanitizeArabicName(s){
    const t = (s||'').toString()
      .replace(/[\u200f\u200e]/g,' ')
      .replace(/[0-9A-Z\-]+/gi,' ')
      .replace(/[!@#$%^&*()=+~`\\\/\[\]{}<>_|]/g,' ')
      .replace(/\s+/g,' ')
      .trim();
    const m = t.match(/[\u0600-\u06FF][\u0600-\u06FF\sـ]{1,}/g);
    return m ? m.join(' ').replace(/\s+/g,' ').trim() : '';
  }

  function bestCodeFromString(s){
    const t = (s||'').toString().replace(/\s+/g,'').replace(/[–—]/g,'-').toUpperCase();
    const patterns = [
      /\bDS-?\d{1,3}\b/, /\bDA-?\d{1,3}\b/, /\bAD-?\d{1,3}\b/,
      /\bD-?\d{1,3}\b/,  /\bN-?\d{1,3}\b/,  /\bC-?\d{1,3}\b/,
      /\bT-?\d{1,3}\b/,  /\bV-?\d{1,3}\b/,  /\bA-?\d{1,3}\b/
    ];
    for (const p of patterns){
      const m = t.match(p);
      if (m) return sanitizeCode(m[0]);
    }
    return '';
  }

  function upsertRow(item){
    const code = sanitizeCode(item.code);
    const name = sanitizeArabicName(item.name) || (item.name||'').trim();
    if (!code || !name) return;

    const loc = LOCS.includes(item.loc) ? item.loc : 'لوس';
    const state = STATES.includes(item.state) ? item.state : 'في الميدان';

    const ex = rows.find(r => sanitizeCode(r.code) === code);
    if (ex){
      ex.name = name; ex.loc = loc; ex.state = state;
    } else {
      rows.unshift({ id: uid(), code, name, loc, state });
    }
  }

  function fmtLine(r){
    const name = sanitizeArabicName(r.name) || r.name;
    const code = sanitizeCode(r.code);
    const suffix = (r.state && r.state !== 'في الميدان') ? ` - ( ${r.state} )` : '';
    return `${name} | ${code}${suffix}`;
  }

  function buildResult(){
    const rName = (receiverName.value||'').trim();
    const rCode = sanitizeCode(receiverCode.value||'');
    const dName = (deputyName.value||'').trim();
    const dCode = sanitizeCode(deputyCode.value||'');

    const valid = rows.filter(r => r && sanitizeCode(r.code) && (sanitizeArabicName(r.name) || (r.name||'').trim()));
    const outOfService = valid.filter(r => r.state === 'خارج الخدمة');
    const inField = valid.filter(r => r.state !== 'خارج الخدمة' && (!rCode || sanitizeCode(r.code) !== rCode));

    const byLoc = { 'لوس':[], 'ساندي':[], 'بوليتو':[] };
    inField.forEach(r => { if (byLoc[r.loc]) byLoc[r.loc].push(r); });

    const lines = [];
    lines.push('📌 استلام العمليات 📌','');
    lines.push(`المستلم : ${rName}${rCode ? ' | '+rCode : ''}`,'');
    lines.push(`النائب : ${dName}${dCode ? ' | '+dCode : ''}`,'');
    lines.push(`عدد و اسماء الوحدات الاسعافيه في الميدان :{${inField.length}}`,'');
    for (const loc of LOCS){
      lines.push(`🏥 مستشفى ${loc}`);
      (byLoc[loc]||[]).forEach(r=>lines.push(fmtLine(r)));
      lines.push('');
    }
    lines.push(`خارج الخدمة : (${outOfService.length})`,'');
    lines.push('🎙️ تم استلام العمليات و جاهزون للتعامل مع البلاغات','');
    lines.push('الملاحظات : تحديث');
    resultBox.value = lines.join('\n');
  }

  function renderRows(){
    rowsTbody.innerHTML = '';
    if (!rows.length){
      rowsTbody.innerHTML = `<tr><td colspan="5" style="color:rgba(234,240,255,.55);padding:14px;text-align:center;">لا توجد بيانات بعد</td></tr>`;
      buildResult(); return;
    }
    const frag = document.createDocumentFragment();
    for (const r of rows){
      const tr = document.createElement('tr');

      const tdC = document.createElement('td'); tdC.textContent = sanitizeCode(r.code);
      const tdN = document.createElement('td'); tdN.textContent = sanitizeArabicName(r.name) || r.name;

      const tdL = document.createElement('td');
      const sL = document.createElement('select');
      for (const l of LOCS){ const o=document.createElement('option'); o.value=l; o.textContent=l; if (r.loc===l) o.selected=true; sL.appendChild(o); }
      sL.addEventListener('change', ()=>{ r.loc=sL.value; buildResult(); });
      tdL.appendChild(sL);

      const tdS = document.createElement('td');
      const sS = document.createElement('select');
      for (const st of STATES){ const o=document.createElement('option'); o.value=st; o.textContent=st; if (r.state===st) o.selected=true; sS.appendChild(o); }
      sS.addEventListener('change', ()=>{ r.state=sS.value; buildResult(); });
      tdS.appendChild(sS);

      const tdA = document.createElement('td');
      tdA.style.display='flex'; tdA.style.gap='8px';
      const bE = document.createElement('button'); bE.className='btn'; bE.type='button'; bE.textContent='تعديل';
      bE.addEventListener('click', ()=>openModal(r.id));
      const bD = document.createElement('button'); bD.className='btn ghost'; bD.type='button'; bD.textContent='حذف';
      bD.addEventListener('click', ()=>{ if (confirm('حذف هذا السطر؟')){ rows = rows.filter(x=>x.id!==r.id); renderRows(); }});
      tdA.appendChild(bE); tdA.appendChild(bD);

      tr.appendChild(tdC); tr.appendChild(tdN); tr.appendChild(tdL); tr.appendChild(tdS); tr.appendChild(tdA);
      frag.appendChild(tr);
    }
    rowsTbody.appendChild(frag);
    buildResult();
  }

  // Modal
  function openModal(id){
    editingId = id || null;
    const r = id ? rows.find(x=>x.id===id) : null;
    $('modalTitle').textContent = id ? 'تعديل' : 'إضافة';
    mName.value = r ? r.name : '';
    mCode.value = r ? r.code : '';
    mLoc.value  = r ? r.loc  : 'لوس';
    mState.value= r ? r.state: 'في الميدان';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden','false');
    setTimeout(()=>mName.focus(), 30);
  }
  function closeModal(){
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden','true');
    editingId = null;
  }
  modalBackdrop.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
  modalClose.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
  modalCancel.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
  modalSave.addEventListener('click', (e)=>{
    e.preventDefault();
    const name=(mName.value||'').trim();
    const code=sanitizeCode(mCode.value||'');
    if (!name || !code){ alert('يرجى إدخال الاسم والكود.'); return; }
    if (editingId){
      const r=rows.find(x=>x.id===editingId);
      if (r){ r.name=name; r.code=code; r.loc=mLoc.value; r.state=mState.value; }
    } else {
      upsertRow({ name, code, loc:mLoc.value, state:mState.value });
    }
    closeModal();
    renderRows();
  });

  // Text import
  function parsePairs(text){
    const lines = (text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const out = [];
    for (const line of lines){
      let namePart='', codePart='';
      const parts = line.split('|').map(s=>s.trim()).filter(Boolean);
      if (parts.length>=2){ namePart=parts[0]; codePart=parts.slice(1).join(' '); }
      else {
        const c = bestCodeFromString(line);
        if (c){ codePart=c; namePart=line.replace(new RegExp(c,'i'),' '); }
        else {
          const toks=line.split(/\s+/);
          codePart=toks.pop()||'';
          namePart=toks.join(' ');
        }
      }
      const code = bestCodeFromString(codePart) || sanitizeCode(codePart);
      const name = sanitizeArabicName(namePart) || namePart;
      if (code && name) out.push({ name, code, loc:'لوس', state:'في الميدان' });
    }
    return out;
  }
  importTextBtn.addEventListener('click', (e)=>{
    e.preventDefault();
    const items = parsePairs(textInput.value);
    if (!items.length) return alert('ما تم العثور على أسماء/أكواد من النص.');
    items.forEach(upsertRow); renderRows();
  });
  clearTextBtn.addEventListener('click', (e)=>{ e.preventDefault(); textInput.value=''; textInput.focus(); });

  // OCR (simple two-pass)
  function canvasFromImage(img){
    const c=document.createElement('canvas');
    const maxW=1600;
    const s=Math.min(1, maxW/img.naturalWidth);
    c.width=Math.floor(img.naturalWidth*s);
    c.height=Math.floor(img.naturalHeight*s);
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(img,0,0,c.width,c.height);
    return c;
  }
  function cropCanvas(src,x,y,w,h){
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.floor(w)); c.height=Math.max(1,Math.floor(h));
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(src,x,y,w,h,0,0,c.width,c.height);
    return c;
  }
  function autoCrop(src,pad=18){
    const w=src.width,h=src.height,ctx=src.getContext('2d',{willReadFrequently:true});
    const img=ctx.getImageData(0,0,w,h),d=img.data;
    let minX=w,minY=h,maxX=-1,maxY=-1;
    for (let y=0;y<h;y++){
      let row=false;
      for (let x=0;x<w;x++){
        const i=(y*w+x)*4;
        const v=(d[i]+d[i+1]+d[i+2])/3;
        if (v<120){ row=true; if (x<minX) minX=x; if (x>maxX) maxX=x; }
      }
      if (row){ if (y<minY) minY=y; if (y>maxY) maxY=y; }
    }
    if (maxX<0) return src;
    minX=Math.max(0,minX-pad); minY=Math.max(0,minY-pad);
    maxX=Math.min(w-1,maxX+pad); maxY=Math.min(h-1,maxY+pad);
    return cropCanvas(src,minX,minY,maxX-minX+1,maxY-minY+1);
  }

  function clusterByY(words, tol){
    const buckets=[];
    for (const w of words){
      const t=(w.text||'').trim(); if (!t) continue;
      const y=(w.bbox?.y0 ?? 0);
      let b=buckets.find(x=>Math.abs(x.y-y)<=tol);
      if (!b){ b={y, items:[]}; buckets.push(b); }
      b.items.push({text:t, x:(w.bbox?.x0??0)});
    }
    buckets.sort((a,b)=>a.y-b.y);
    for (const b of buckets) b.items.sort((a,b)=>a.x-b.x);
    return buckets;
  }
  function extractCodes(words){
    const b=clusterByY(words,24), out=[];
    for (const row of b){
      const full=row.items.map(i=>i.text).join(' ');
      const c=bestCodeFromString(full);
      if (c) out.push({y:row.y, code:c});
    }
    return out;
  }
  function extractNames(words){
    const b=clusterByY(words,24), out=[];
    for (const row of b){
      const full=row.items.map(i=>i.text).join(' ');
      const n=sanitizeArabicName(full);
      if (n) out.push({y:row.y, name:n});
    }
    return out;
  }
  function mergeByY(names,codes){
    const used=new Set(), out=[];
    for (const n of names){
      let bi=-1, bd=1e9;
      for (let i=0;i<codes.length;i++){
        if (used.has(i)) continue;
        const d=Math.abs(codes[i].y-n.y);
        if (d<bd){ bd=d; bi=i; }
      }
      if (bi!==-1 && bd<=50){
        used.add(bi);
        out.push({name:n.name, code:codes[bi].code, loc:'لوس', state:'في الميدان'});
      }
    }
    const map=new Map();
    out.forEach(r=>map.set(sanitizeCode(r.code), r));
    return Array.from(map.values());
  }

  async function runFromFile(file){
    try{
      setProgress(0);
      const url=URL.createObjectURL(file);
      const img=new Image(); img.crossOrigin='anonymous'; img.src=url;
      await img.decode();
      const base=autoCrop(canvasFromImage(img), 18);
      const w=base.width,h=base.height;
      const nameCrop=cropCanvas(base, Math.floor(w*0.02), 0, Math.floor(w*0.66), h);
      const codeCrop=cropCanvas(base, Math.floor(w*0.68), 0, Math.floor(w*0.24), h);

      const codeRes = await Tesseract.recognize(codeCrop,'eng',{
        logger:m=>{ if (m.status==='recognizing text' && typeof m.progress==='number') setProgress(m.progress*45); },
        tessedit_pageseg_mode: 6,
        preserve_interword_spaces: 1,
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'
      });

      const nameRes = await Tesseract.recognize(nameCrop,'ara',{
        logger:m=>{ if (m.status==='recognizing text' && typeof m.progress==='number') setProgress(45+m.progress*55); },
        tessedit_pageseg_mode: 6,
        preserve_interword_spaces: 1
      });

      const merged = mergeByY(extractNames(nameRes?.data?.words||[]), extractCodes(codeRes?.data?.words||[]));
      if (!merged.length) alert('لم يتم استخراج أسماء/أكواد بشكل كافٍ. جرّب لصق النص كبديل.');
      merged.forEach(upsertRow);
      renderRows();
      setProgress(100);
      URL.revokeObjectURL(url);
    } catch (e){
      console.error(e);
      alert('حدث خطأ أثناء الاستخراج. جرّب لصق النص كبديل.');
      setProgress(0);
    }
  }

  imageInput.addEventListener('change', (e)=>{
    const f=e.target.files?.[0];
    if (f) runFromFile(f);
    imageInput.value='';
  });

  dropzone.addEventListener('click', ()=>dropzone.focus());
  dropzone.addEventListener('dragover', (e)=>{ e.preventDefault(); });
  dropzone.addEventListener('drop', (e)=>{ e.preventDefault(); const f=e.dataTransfer?.files?.[0]; if (f) runFromFile(f); });

  document.addEventListener('paste', (e)=>{
    if (document.activeElement !== dropzone) return;
    const items=e.clipboardData?.items||[];
    for (const it of items){
      if (it.type && it.type.startsWith('image/')){
        const f=it.getAsFile();
        if (f) runFromFile(f);
        e.preventDefault();
        break;
      }
    }
  });

  addRowBtn.addEventListener('click', (e)=>{ e.preventDefault(); openModal(null); });

  copyBtn.addEventListener('click', async (e)=>{
    e.preventDefault();
    try{
      await navigator.clipboard.writeText(resultBox.value||'');
      copyBtn.textContent='تم النسخ';
      setTimeout(()=>copyBtn.textContent='نسخ النتيجة', 900);
    }catch{ alert('تعذر النسخ تلقائيًا. انسخ يدويًا.'); }
  });

  [receiverName, receiverCode, deputyName, deputyCode].forEach(el => el.addEventListener('input', buildResult));

  setProgress(0);
  renderRows();
})();