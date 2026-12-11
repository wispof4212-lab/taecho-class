/* Keys taken from the 28체제 final one-page keys and scores from the matching question PDFs. */
(() => {
  'use strict';
  const exams={
    '2711':{year:2027,key:'155523453423532142531353155424215445355421244',three:[6,7,15,19,24,30,34,35,41,45]},
    '2511':{year:2025,key:'243533531245321231531223222152241445211454352',three:[7,15,20,23,27,30,34,37,42,45]},
    '2311':{year:2023,key:'153455314145325245253441425521435153341521423',three:[6,9,15,19,24,30,33,36,41,45]},
  };
  function grade(exam,items){
    let score=0,correct=0,blank=0;
    const wrong=[],review=[];
    if(!exam || items.length!==45)throw new Error('시험이나 문항 수가 올바르지 않아요.');
    for(let j=0;j<45;j++){
      const {state,value}=items[j],number=j+1;
      if(state==='review'){review.push(number);continue;}
      if(!value)blank++;
      if(String(value)===exam.key[j]){score+=exam.three.includes(number)?3:2;correct++;}
      else wrong.push(number);
    }
    return {score,correct,blank,wrong,review};
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={exams,grade};return;}
  const $=(id)=>document.getElementById(id);
  let items=null, busy=false, generation=0, previewURL=null;
  const selected=()=>exams[$('exam').value];
  function buttons(){
    for(const id of ['pick','capture'])$(id).disabled=busy;
    $('exam').disabled=busy;
  }
  function status(message, error=false){
    const line=$('status');
    line.textContent=message;
    line.hidden=!message;
    line.classList.toggle('error',error);
  }
  function reportScan(){
    if(!selected()){
      status('사진을 읽었어요. 아래에서 시험을 선택해 주세요.');
    }else if(items.some(item=>item.state==='review')){
      status('사진을 읽었어요. 애매한 답안만 확인해 주세요.');
    }else{
      status('판독과 채점이 끝났어요.');
    }
  }
  function revealResult(){
    const result=$('result');
    if(!result.hidden)result.scrollIntoView({block:'nearest'});
  }
  function preview(file){
    if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null;}
    if(!file){$('preview').removeAttribute('src');return;}
    previewURL=URL.createObjectURL(file);$('preview').src=previewURL;
  }
  function clear(){
    ++generation;items=null;busy=false;
    $('result').hidden=true;$('entry-details').open=false;$('photo-details').open=false;
    $('answers').replaceChildren();preview(null);buttons();
    status('');
  }
  function update(showReview=false){
    const exam=selected();
    if(!items||!exam){$('result').hidden=true;return;}
    const {score,correct,blank,wrong,review}=grade(exam,items);
    $('result-exam').textContent=exam.year+'학년도 수능';
    $('score').replaceChildren();
    if(review.length){
      $('result-count').textContent='확인이 필요한 문항 '+review.length+'개';
      $('wrong').textContent=review.map(n=>n+'번').join(', ')+' 마킹을 확인하면 점수가 나와요.';
      if(showReview)$('entry-details').open=true;
    } else {
      const suffix=document.createElement('small');suffix.textContent=' / 100점';
      $('score').append(String(score),suffix);
      $('result-count').textContent='정답 '+correct+'개 · 오답 '+(wrong.length-blank)+'개 · 공란 '+blank+'개';
      $('wrong').textContent=wrong.length?'틀렸거나 비워 둔 문항: '+wrong.join(', ')+'번':'45문항 모두 맞았어요.';
    }
    Array.from($('answers').children).forEach((el,j)=>{
      el.classList.toggle('review',items[j].state==='review');
      el.classList.toggle('miss',wrong.includes(j+1));
    });
    $('result').hidden=false;
  }
  function answerFields(){
    const frag=document.createDocumentFragment();
    for(const [j,item] of items.entries()){
      const label=document.createElement('label');label.textContent=j+1+'번';
      const menu=document.createElement('select');
      menu.setAttribute('aria-label',(j+1)+'번 답안');
      for(const [v,t] of [['?','확인'],['','공란'],['1','①'],['2','②'],['3','③'],['4','④'],['5','⑤']])
        menu.add(new Option(t,v));
      menu.value=item.state==='review'?'?':(item.value??'');
      menu.addEventListener('change',()=>{
        const v=menu.value;
        items[j]={state:v==='?'?'review':v?'read':'blank',value:v&&v!=='?'?Number(v):null};
        update(false);
        reportScan();
      });
      label.append(menu);frag.append(label);
    }
    $('answers').replaceChildren(frag);
  }
  async function read(file){
    if(!file||busy)return;
    clear();const id=generation;busy=true;buttons();
    status('사진에서 45문항 마킹을 읽고 있어요…');
    try{
      const scan=await TaechoOmr28Reader.fromFile(file);
      if(id!==generation)return;
      items=scan.items;preview(file);answerFields();update(true);
      reportScan();
      revealResult();
    } catch(e){
      if(id===generation)status(e.message||'사진을 읽지 못했어요. 다시 시도해 주세요.',true);
    } finally{
      if(id===generation){busy=false;buttons();}
    }
  }
  $('pick').addEventListener('click',()=>$('file').click());
  $('capture').addEventListener('click',()=>$('camera').click());
  for(const id of ['file','camera'])$(id).addEventListener('change',e=>{
    const f=e.target.files[0];e.target.value='';read(f);
  });
  $('exam').addEventListener('change',()=>{
    const url=new URL(location.href);url.searchParams.delete('exam');
    if(selected())url.searchParams.set('exam',$('exam').value);
    history.replaceState(null,'',url);
    if(items){
      update(true);
      reportScan();
      revealResult();
    }
  });
  $('reset').addEventListener('click',()=>{clear();$('pick').focus();});
  $('upload').addEventListener('dragover',e=>{e.preventDefault();if(!busy)$('upload').classList.add('drag');});
  $('upload').addEventListener('dragleave',()=>$('upload').classList.remove('drag'));
  $('upload').addEventListener('drop',e=>{e.preventDefault();$('upload').classList.remove('drag');read(e.dataTransfer.files[0]);});
  window.addEventListener('pagehide',()=>preview(null));
  const params=new URLSearchParams(location.search);
  const id=params.get('exam');
  if(params.get('embedded')==='1')document.documentElement.classList.add('embedded');
  if(Object.hasOwn(exams,id))$('exam').value=id;
  clear();
})();
