const el = id => document.getElementById(id);
let approvalId, recorder, stream, timer, audioContext, silenceTimer;
const log = message => { el('log').textContent = message; };
const key = () => el('key').value.trim();
function reply(yes) {
  if (approvalId === undefined) return;
  window.popupAgent.approve(approvalId, yes);
  approvalId = undefined;
  el('approval').hidden = true;
}
el('yes').onclick = () => reply(true);
el('no').onclick = () => reply(false);
window.popupAgent.onEvent(event => {
  if (event.kind === 'approval') {
    approvalId = event.id;
    el('proposal').textContent = event.message;
    el('approval').hidden = false;
  } else if (event.kind === 'status') log(event.message);
  else if (event.kind === 'closeApproval') { approvalId = undefined; el('approval').hidden = true; }
});
el('run').onclick = async () => {
  if (!key() || !el('task').value.trim()) { log('Enter your API key and a task first.'); el('settings').open = true; return; }
  el('run').disabled = true; el('stop').disabled = false;
  try {
    const result = await window.popupAgent.run({
      key: key(), model: el('model').value.trim(), task: el('task').value.trim(), screen: el('screen').checked
    });
    log(result);
    if (el('speak').checked && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(result);
      utterance.lang = /[\u0900-\u097f]/.test(result) ? 'hi-IN' : 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  } catch (e) { log(e.message); }
  finally { el('run').disabled = false; el('stop').disabled = true; reply(false); }
};
el('stop').onclick = () => { window.popupAgent.stop(); log('Stopping…'); reply(false); };
el('mic').onclick = async () => {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
  if (!key()) { log('Enter your API key before recording.'); el('settings').open = true; return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recorder = new MediaRecorder(stream);
    try {
      audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      audioContext.createMediaStreamSource(stream).connect(analyser);
      analyser.fftSize = 1024;
      const samples = new Float32Array(analyser.fftSize);
      const started = Date.now();
      let lastSpeech = started, heard = false;
      silenceTimer = setInterval(() => {
        if (recorder.state !== 'recording') return;
        analyser.getFloatTimeDomainData(samples);
        const level = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
        if (level > 0.018) { heard = true; lastSpeech = Date.now(); }
        if ((heard && Date.now() - lastSpeech > 1500) || (!heard && Date.now() - started > 5000)) recorder.stop();
      }, 150);
    } catch { /* The 15 second timer still ends the recording. */ }
    const chunks = [];
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      clearTimeout(timer);
      clearInterval(silenceTimer);
      if (audioContext) { audioContext.close().catch(() => {}); audioContext = undefined; }
      stream.getTracks().forEach(t => t.stop());
      el('mic').textContent = '● Record voice'; el('mic').disabled = true;
      try {
        log('Transcribing audio with OpenAI…');
        const blob = new Blob(chunks, { type: recorder.mimeType });
        const text = await window.popupAgent.transcribe({ key: key(), audio: await blob.arrayBuffer(), mime: blob.type });
        el('task').value = text; log('Review the transcript, then select Run task.');
        if (text && el('auto').checked) el('run').click();
      } catch (e) { log(e.message); }
      finally { el('mic').disabled = false; }
    };
    recorder.start(); el('mic').textContent = '■ Stop recording';
    log('Listening. Recording ends after a pause or 15 seconds and is sent to OpenAI.');
    timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 15000);
  } catch (e) {
    clearInterval(silenceTimer);
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = undefined; }
    if (stream) stream.getTracks().forEach(t => t.stop());
    log('Microphone unavailable: ' + e.message);
  }
};
