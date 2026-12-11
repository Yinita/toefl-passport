/* Microphone capture: local audio recording with optional browser speech recognition.
   No external transcription API. Gesture/UI ownership stays with the caller. */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

function capNew(){
  return {mode:SR?'sr':'audio', status:'idle', transcript:'', prev:'', rec:null,
    recOn:false, needTap:false, askedTap:false, active:false, stream:null,
    mediaRecorder:null, audioUrl:'', audioBlob:null, hasAudio:false, error:null,
    recognitionError:'', onModeChange:null, _epoch:0, _aborted:false,
    _stopRequested:false, _stopCallbacks:[], _startResolve:null, _stopResolve:null,
    _startPromise:null, _stopPromise:null, _finish:null, _recognitionTimer:null};
}
function capNotify(C){
  if(C && !C._aborted && typeof C.onModeChange==='function'){
    try{C.onModeChange(C);}catch(e){/* UI exceptions must not retain the microphone. */}
  }
}
function capTracksOff(stream){
  if(!stream || typeof stream.getTracks!=='function')return;
  stream.getTracks().forEach(track=>{try{track.stop();}catch(e){}});
}
function capDropAudio(C){
  if(C.audioUrl){try{URL.revokeObjectURL(C.audioUrl);}catch(e){}}
  C.audioUrl='';C.audioBlob=null;C.hasAudio=false;
}
function capErrorInfo(error){
  const name=error&&error.name||'RecordingError';
  const messages={NotAllowedError:'麦克风权限未开启。请在浏览器的网站设置中允许麦克风，然后重试。',
    PermissionDeniedError:'麦克风权限未开启。请允许麦克风，然后重试。',
    NotFoundError:'没有找到可用的麦克风，请连接麦克风后重试。',
    DevicesNotFoundError:'没有找到可用的麦克风。',
    NotReadableError:'麦克风暂时被占用，请关闭其他录音应用后重试。',
    TrackStartError:'麦克风暂时被其他应用占用。',
    SecurityError:'此页面无法使用麦克风，请通过 HTTPS 或本机地址打开。',
    UnsupportedError:'此浏览器暂不支持网页录音。可以换用支持录音的浏览器或选择文字回答。',
    EmptyRecordingError:'没有收到有效录音。请重新开始，并确认麦克风可以收音。',
    RecordingError:'录音没有完成，请重试；已保存的部分录音仍可回听。'};
  return {name,message:messages[name]||messages.RecordingError};
}
function capFinishWaiters(C,ok){
  const callbacks=C._stopCallbacks.splice(0),resolve=C._stopResolve;
  C._stopResolve=null;C.onStopped=null;
  if(resolve)resolve(!!ok);
  if(!C._aborted)callbacks.forEach(cb=>{try{cb();}catch(e){}});
}
function capReadText(C){
  const ta=typeof document!=='undefined' && document.getElementById('dict');
  if(ta){C.transcript=String(ta.value||'').trim();try{ta.blur();}catch(e){}}
}
function capStart(C,gesture,onModeChange){
  if(!C)return Promise.resolve(false);
  if(typeof onModeChange==='function')C.onModeChange=onModeChange;
  if(C.status==='recording' && C.active)return Promise.resolve(true);
  if(C._startPromise && C.status==='requesting')return C._startPromise;
  if(C.status==='stopping')return Promise.resolve(false);
  if(C.mode==='text' || C.mode==='dict'){
    C.mode='text';C.status='ready';C.needTap=false;C.active=false;C.recOn=false;capNotify(C);
    return Promise.resolve(false);
  }
  if(!gesture){
    C.needTap=true;C.askedTap=true;C.active=false;C.recOn=false;C.status='idle';capNotify(C);
    return Promise.resolve(false);
  }
  const token=++C._epoch;
  C._aborted=false;C._stopRequested=false;C._stopCallbacks=[];C._stopPromise=null;
  C.error=null;C.recognitionError='';C.transcript='';C.prev='';
  C.active=false;C.recOn=false;C.needTap=true;C.askedTap=true;C.status='requesting';
  C.stream=null;C.mediaRecorder=null;C.rec=null;capDropAudio(C);
  let started=false,startSettled=false,recorderDone=false,srDone=true,srRunning=false,finished=false;
  const chunks=[];
  const current=()=>C._epoch===token && !C._aborted;
  C._startPromise=new Promise(resolve=>{
    C._startResolve=value=>{if(startSettled)return;startSettled=true;resolve(!!value);};
  });
  const settleStart=value=>{if(C._startResolve)C._startResolve(value);};
  const finalize=()=>{
    if(!current() || finished || !recorderDone || !srDone)return;
    finished=true;clearTimeout(C._recognitionTimer);C._recognitionTimer=null;
    capTracksOff(C.stream);C.stream=null;C.active=false;C.recOn=false;C.needTap=false;
    if(chunks.length){
      const type=C.mediaRecorder&&C.mediaRecorder.mimeType || chunks[0].type || 'audio/webm';
      const blob=new Blob(chunks,{type});
      if(blob.size>0){
        try{C.audioUrl=URL.createObjectURL(blob);C.audioBlob=blob;C.hasAudio=true;}
        catch(error){C.error=capErrorInfo(error);}
      }
    }
    if(started && C.mediaRecorder && !C.hasAudio && !C.error){C.error=capErrorInfo({name:'EmptyRecordingError'});}
    C.status=C.error?'error':'ready';settleStart(started);capNotify(C);
    capFinishWaiters(C,!!(C.hasAudio || C.transcript.trim()));
  };
  C._finish=finalize;
  const fail=error=>{
    if(!current())return;
    C.error=capErrorInfo(error);C.status='error';C.active=false;C.recOn=false;C.needTap=true;
    capTracksOff(C.stream);C.stream=null;settleStart(false);
    if(C.rec){try{C.rec.abort();}catch(e){}}
    srDone=true;recorderDone=true;finalize();
  };
  const startRecognition=standalone=>{
    if(!SR || !current() || C._stopRequested)return;
    let recognition;
    try{
      recognition=new SR();C.rec=recognition;srDone=false;
      recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=true;
      recognition.onstart=()=>{
        if(!current()){try{recognition.abort();}catch(e){}return;}
        srRunning=true;
        if(C._stopRequested){if(standalone)recorderDone=true;try{recognition.stop();}catch(e){srDone=true;finalize();}return;}
        if(standalone){started=true;C.active=true;C.recOn=true;C.needTap=false;C.status='recording';settleStart(true);}
        capNotify(C);
      };
      recognition.onresult=event=>{
        if(!current())return;
        let text='';for(let i=0;i<event.results.length;i++)text+=event.results[i][0].transcript+' ';
        C.transcript=(C.prev+' '+text.trim()).trim();capNotify(C);
      };
      recognition.onerror=event=>{
        if(!current())return;
        srDone=true;srRunning=false;
        if(standalone){
          const name=['not-allowed','service-not-allowed'].includes(event.error)?'NotAllowedError':event.error==='audio-capture'?'NotFoundError':'RecordingError';
          C.error=capErrorInfo({name});C.active=false;C.recOn=false;C.needTap=true;recorderDone=true;settleStart(false);
        }else{
          C.mode='audio';C.recognitionError='自动转写暂不可用，录音仍会保存在本次回答中。';
        }
        capNotify(C);finalize();
      };
      recognition.onend=()=>{
        if(!current())return;
        srDone=true;srRunning=false;
        if(standalone){
          recorderDone=true;C.active=false;C.recOn=false;
          if(!started && !C.error && !C._stopRequested)C.error=capErrorInfo({name:'RecordingError'});
          settleStart(started);finalize();
        }else if(!C._stopRequested && C.active){
          C.mode='audio';C.recognitionError='自动转写已结束，录音继续保存。';capNotify(C);
        }
        finalize();
      };
      recognition.start();
    }catch(error){
      srDone=true;srRunning=false;
      if(standalone)fail(error);
      else{C.mode='audio';C.recognitionError='自动转写暂不可用，录音仍会保存在本次回答中。';capNotify(C);}
    }
  };
  C._stopRecognition=()=>{
    if(!C.rec || srDone){srDone=true;return;}
    try{C.rec.stop();}catch(e){srDone=true;srRunning=false;}
    clearTimeout(C._recognitionTimer);
    if(!srDone)C._recognitionTimer=setTimeout(()=>{
      if(!current())return;srDone=true;srRunning=false;
      try{C.rec.abort();}catch(e){}finalize();
    },1600);
  };
  capNotify(C);
  const mediaOK=!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  if(!mediaOK){
    if(SR){C.mode='sr';startRecognition(true);}
    else fail({name:window.isSecureContext===false?'SecurityError':'UnsupportedError'});
    return C._startPromise;
  }
  C.mode=SR?'sr':'audio';
  // The permission promise is not cancellable: stale streams are released on arrival.
  Promise.resolve().then(()=>{
    if(!current())return null;
    return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
  }).then(stream=>{
    if(!stream)return;
    if(!current()){capTracksOff(stream);return;}
    C.stream=stream;
    if(C._stopRequested){capTracksOff(stream);C.stream=null;recorderDone=true;srDone=true;settleStart(false);finalize();return;}
    let recorder;
    try{
      const candidates=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'];
      const mime=typeof MediaRecorder.isTypeSupported==='function'?candidates.find(t=>MediaRecorder.isTypeSupported(t)):null;
      recorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
      C.mediaRecorder=recorder;
      recorder.ondataavailable=event=>{if(current() && event.data && event.data.size>0)chunks.push(event.data);};
      recorder.onstart=()=>{
        if(!current()){try{recorder.stop();}catch(e){}capTracksOff(stream);return;}
        if(C._stopRequested){try{recorder.stop();}catch(e){recorderDone=true;finalize();}return;}
        started=true;C.status='recording';C.active=true;C.recOn=true;C.needTap=false;
        settleStart(true);capNotify(C);startRecognition(false);
      };
      recorder.onerror=event=>{
        if(!current())return;
        C.error=capErrorInfo(event.error||{name:'RecordingError'});C.active=false;C.recOn=false;C._stopRequested=true;C.status='stopping';
        C._stopRecognition();capTracksOff(C.stream);C.stream=null;
        try{if(recorder.state!=='inactive')recorder.stop();}catch(e){/* Track release still queues the recorder stop event. */}
        // Even when state is already inactive, the final dataavailable/onstop may still be queued.
        capNotify(C);
      };
      recorder.onstop=()=>{
        if(!current())return;
        recorderDone=true;C.active=false;C.recOn=false;
        if(!C._stopRequested){C._stopRequested=true;C._stopRecognition();}
        capTracksOff(C.stream);C.stream=null;finalize();
      };
      recorder.start(250);
    }catch(error){fail(error);}
  }).catch(fail);
  return C._startPromise;
}
function capStop(C,callback){
  if(!C){if(typeof callback==='function')callback();return Promise.resolve(false);}
  if(typeof callback==='function' && !C._stopCallbacks.includes(callback))C._stopCallbacks.push(callback);
  if(C._stopPromise && C.status==='stopping')return C._stopPromise;
  C._stopPromise=new Promise(resolve=>{C._stopResolve=resolve;});
  if(C.mode==='text' || C.mode==='dict'){
    capReadText(C);C.mode='text';C.status='ready';C.active=false;C.recOn=false;C.needTap=false;
    capNotify(C);capFinishWaiters(C,!!C.transcript.trim());return C._stopPromise;
  }
  if(['ready','error','idle'].includes(C.status)){
    C.active=false;C.recOn=false;capTracksOff(C.stream);C.stream=null;
    capFinishWaiters(C,!!(C.hasAudio || C.transcript.trim()));return C._stopPromise;
  }
  C._stopRequested=true;C.active=false;C.recOn=false;C.status='stopping';capNotify(C);
  if(C._stopRecognition)C._stopRecognition();
  const recorder=C.mediaRecorder;
  if(recorder){
    try{if(recorder.state!=='inactive')recorder.stop();else if(C._finish)C._finish();}catch(e){C.error=capErrorInfo(e);if(C._finish)C._finish();}
    // stop() queues the final dataavailable/onstop events; tracks need not stay live.
    capTracksOff(C.stream);C.stream=null;
  }
  // While permission is pending, the start worker completes the stop after releasing its stream.
  return C._stopPromise;
}
function capAbort(C){
  if(!C)return;
  C._aborted=true;C._epoch++;C._stopRequested=true;C.active=false;C.recOn=false;C.needTap=false;
  clearTimeout(C._recognitionTimer);C._recognitionTimer=null;
  const recorder=C.mediaRecorder;
  if(recorder){recorder.ondataavailable=null;recorder.onstart=null;recorder.onstop=null;recorder.onerror=null;try{if(recorder.state!=='inactive')recorder.stop();}catch(e){}}
  if(C.rec){C.rec.onresult=null;C.rec.onstart=null;C.rec.onend=null;C.rec.onerror=null;try{C.rec.abort();}catch(e){}}
  capTracksOff(C.stream);C.stream=null;C.rec=null;C.mediaRecorder=null;
  if(C._startResolve)C._startResolve(false);C._startResolve=null;
  if(C._stopResolve)C._stopResolve(false);C._stopResolve=null;
  C._stopCallbacks=[];C.onStopped=null;C._finish=null;C._stopRecognition=null;
  capDropAudio(C);C.status='idle';
}
function capUseText(C){
  if(!C)return Promise.resolve(false);
  const epoch=C._epoch;
  const apply=()=>{if(C._epoch!==epoch || C._aborted)return false;C.mode='text';C.error=null;C.status='ready';C.needTap=false;C.active=false;C.recOn=false;capNotify(C);return true;};
  if(['requesting','recording','stopping'].includes(C.status))return capStop(C).then(apply);
  return Promise.resolve(apply());
}
function capHTML(C){
  if(!C)return '';
  const text=C.transcript||'',audio=C.hasAudio&&C.audioUrl?`<audio class="voice-playback" controls preload="metadata" src="${esc(C.audioUrl)}" aria-label="回听本次回答录音"></audio>`:'';
  if(C.mode==='text' || C.mode==='dict')return `${audio}<textarea class="dict" id="dict" rows="4" placeholder="输入或修改你的回答" autocapitalize="sentences" spellcheck="false" aria-label="文字回答">${esc(text)}</textarea><p class="hint">当前使用文字回答；内容会在提交时保存。</p>`;
  if(C.status==='requesting')return '<p class="voice-status" role="status">正在请求麦克风权限…</p><p class="hint">请在浏览器提示中允许麦克风。录音会在权限开启后开始。</p>';
  if(C.status==='stopping')return '<p class="voice-status" role="status">正在保存本次录音…</p>';
  if(C.status==='error')return `${audio}<p class="hint" role="alert">${esc(C.error&&C.error.message||'麦克风暂不可用，请重试。')}</p><div class="btns"><button class="bigmain" data-act="capTap">重试麦克风</button><button class="ghost" data-act="capText">改用文字回答</button></div>`;
  if(C.status==='recording')return `<p class="voice-status" role="status">正在录音，停止后可以回听。</p>${C.mode==='sr'?`<p class="live" id="live" aria-live="polite">${esc(text)||'正在等待你开口…'}</p>`:`${text?`<p class="live" id="live">${esc(text)}</p>`:''}<p class="hint">${esc(C.recognitionError||'本浏览器将保存声音录音，结束后可回听并自评。')}</p>`}`;
  if(C.status==='ready')return `${audio}${text?`<p class="live" id="live">${esc(text)}</p>`:''}<p class="hint">${C.hasAudio?'录音已保存，可回听核对。':'本次尚未录到声音。'}</p><button class="ghost" data-act="capText">改用文字回答</button>`;
  return '<button class="bigmain" data-act="capTap">点击开始录音</button><button class="linkbtn" data-act="capText">改用文字回答</button>';
}
