/* Keys taken from the 28체제 final one-page keys and scores from the matching question PDFs. */
(() => {
  'use strict';
  const exams={
    '2711':{year:2027,key:'155523543423532142531353315424214545355241244',three:[6,8,15,19,24,30,33,35,40,45]},
    '2511r':{year:2025,key:'243535331245321231531232222152241445211352454',three:[6,15,20,24,27,30,34,37,42,45]},
    '2311':{year:2023,key:'153455311445325245253441521425142343515334152',three:[6,10,15,19,24,27,34,37,40,45]},
    '2709r2':{year:2027,key:'455244523454123125312345221325542554112331123',three:[10,15,20,23,27,30,33,36,39,45]},
    '2509r2':{year:2025,key:'521123441511355145234431334244314543155133452',three:[5,10,15,20,23,30,35,39,42,45]},
    '2309r3':{year:2023,key:'443553545431553124242551512433424145435433432',three:[8,15,20,23,27,29,33,35,42,45]},
    '2706r13':{year:2027,key:'535351524132145223555431231124554135423345213',three:[6,8,15,20,23,30,33,36,42,45]},
    '2506b13':{year:2025,key:'345515111345411241331521523432543433415252343',three:[6,15,19,24,27,30,33,37,41,45]},
    '2306b11':{year:2023,key:'143125115315421341231243523353434552212241135',three:[2,6,10,13,19,24,34,39,42,45]},
    '2611r2':{year:2026,key:'253524434114253551235311341325514424322413513',three:[8,15,20,23,26,30,32,38,42,45]},
    '2411r2':{year:2024,key:'454342113453223152314454142251213351122342135',three:[7,10,13,17,23,30,35,38,41,45]},
    '2211r3':{year:2022,key:'454425221513432325544241125253334142135453455',three:[10,15,20,23,27,30,35,39,42,45]},
    '2609r':{year:2026,key:'544442255422551154433355443312211515433543423',three:[6,10,15,19,24,30,33,36,40,45]},
    '2409r':{year:2024,key:'243425232135414535515452553355244425233241454',three:[9,13,19,24,27,30,33,39,42,45]},
    '2209r':{year:2022,key:'142535245123213554545311253144422444151242453',three:[8,15,20,23,26,30,33,36,41,45]},
    '2606t6':{year:2026,key:'441424551323445154433512353542334323545221132',three:[8,15,19,24,27,30,34,38,41,45]},
    '2406s6':{year:2024,key:'152241424224552143131234255253145541345342453',three:[5,10,13,17,23,29,33,38,42,44]},
    '2206s6':{year:2022,key:'215312425534422135421242353125452241553412133',three:[3,8,15,19,24,29,33,37,42,45]},
    '2511':{year:2025,key:'243533531245321231531223222152241445211454352',three:[7,15,20,23,27,30,34,37,42,45]},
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
  const outcomes={
    correct:{label:'정답',mark:'✓'},
    wrong:{label:'오답',mark:'×'},
    blank:{label:'공란',mark:'−'},
    review:{label:'확인 필요',mark:'?'},
  };
  const choices=['','①','②','③','④','⑤'];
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
      status('');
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
    $('result').hidden=true;
    for(const id of ['answer-key','entry-details','photo-details'])$(id).open=false;
    $('result-grid').replaceChildren();
    $('answers').replaceChildren();preview(null);buttons();
    status('');
  }
  function questionCell(number,label,mark){
    const cell=document.createElement('li');
    cell.setAttribute('aria-label',number+'번 '+label);
    const numberText=document.createElement('span');
    numberText.textContent=number;
    numberText.setAttribute('aria-hidden','true');
    const markText=document.createElement('span');
    markText.className='outcome-mark';
    markText.textContent=mark;
    markText.setAttribute('aria-hidden','true');
    cell.append(numberText,markText);
    return cell;
  }
  function renderKey(){
    const exam=selected();
    const grid=$('key-grid');
    grid.hidden=!exam;
    $('key-exam').textContent=exam
      ? $('exam').selectedOptions[0].textContent
      : '위에서 시험 회차를 선택해 주세요.';
    if(exam){
      const cells=Array.from(exam.key,(value,index)=>
        questionCell(index+1,'정답 '+value,choices[value])
      );
      grid.replaceChildren(...cells);
    }else{
      grid.replaceChildren();
    }
  }
  function showOutcomes(wrong){
    const answers=$('answers').children;
    const grid=document.createDocumentFragment();
    items.forEach((item,index)=>{
      const number=index+1;
      let kind=wrong.includes(number)?'wrong':'correct';
      if(item.state==='review')kind='review';
      else if(!item.value)kind='blank';
      const {label,mark}=outcomes[kind];
      const cell=questionCell(number,label,mark);
      cell.dataset.outcome=kind;
      grid.append(cell);
      answers[index].dataset.outcome=kind;
    });
    $('result-grid').replaceChildren(grid);
  }
  function update(showReview=false){
    const exam=selected();
    if(!items||!exam){$('result').hidden=true;return;}
    const {score,correct,blank,wrong,review}=grade(exam,items);
    $('result-exam').textContent=$('exam').selectedOptions[0].textContent;
    $('score').replaceChildren();
    const needsReview=review.length>0;
    $('correct-count').textContent=correct;
    $('wrong-count').textContent=wrong.length-blank;
    $('blank-count').textContent=blank;
    $('review-total').hidden=!needsReview;
    $('review-count').textContent=review.length;
    const message=$('review-message');
    message.hidden=!needsReview;
    message.textContent=needsReview?'확인이 필요한 답안을 수정하면 점수가 나와요.':'';
    if(needsReview){
      if(showReview)$('entry-details').open=true;
    }else{
      const suffix=document.createElement('small');suffix.textContent=' / 100점';
      $('score').append(String(score),suffix);
    }
    showOutcomes(wrong);
    $('result').hidden=false;
  }
  function answerFields(){
    const frag=document.createDocumentFragment();
    for(const [j,item] of items.entries()){
      const label=document.createElement('label');label.textContent=j+1+'번';
      const menu=document.createElement('select');
      menu.setAttribute('aria-label',(j+1)+'번 답안');
      menu.add(new Option('확인','?'));
      menu.add(new Option('공란',''));
      for(let value=1;value<choices.length;value++)menu.add(new Option(choices[value],String(value)));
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
      if(id===generation){
        status(e.message||'사진을 읽지 못했어요. 다시 시도해 주세요.',true);
        $('answer-key').open=true;
      }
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
    renderKey();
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
  renderKey();
})();
