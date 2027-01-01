const el = id => document.getElementById(id);
let approvalId, recorder, stream, timer, audioContext, silenceTimer;
const log = message => { el('log').textContent = message; };
const key = () => el('key').value.trim();
function status(state, label) {
  el('status').dataset.state = state;
  el('status-text').textContent = label;
}
function settings(open) {
  el('settings').hidden = !open;
  el('settings-toggle').setAttribute('aria-expanded', String(open));
  if (open) el('key').focus();
}
function engine(freefall) {
  el('freefall').checked = freefall;
  for (const [id, selected] of [['engine-freefall', freefall], ['engine-local', !freefall]]) {
    el(id).classList.toggle('selected', selected);
    el(id).setAttribute('aria-pressed', String(selected));
  }
  el('engine-note').textContent = freefall ? 'Freefall opens an interactive console for live control.' : 'Local runs one reviewed action at a time in this popup.';
}
function micState(on) {
  el('mic').classList.toggle('recording', on);
  el('mic').setAttribute('aria-label', on ? 'Stop recording' : 'Record voice');
  el('mic').title = on ? 'Stop recording' : 'Record voice';
}
function step(message, state) {
  const li = document.createElement('li');
  li.textContent = message;
  li.dataset.state = state;
  el('steps').appendChild(li);
  el('steps').hidden = false;
  el('steps').scrollTop = el('steps').scrollHeight;
}
el('settings-toggle').onclick = () => settings(el('settings').hidden);
el('settings-done').onclick = () => settings(false);
el('hide').onclick = () => window.popupAgent.hide();
el('engine-freefall').onclick = () => engine(true);
el('engine-local').onclick = () => engine(false);
el('windows-voice').onclick = () => {
  el('task').focus();
  log('Press Windows + H to use Windows voice typing in the task box.');
};
el('theme').onchange = () => {
  document.documentElement.dataset.theme = el('theme').value;
  try { localStorage.setItem('assistant-theme', el('theme').value); } catch {}
};
try { el('theme').value = localStorage.getItem('assistant-theme') || 'system'; } catch {}
document.documentElement.dataset.theme = el('theme').value;
el('task').addEventListener('input', () => {
  el('task').style.height = 'auto';
  el('task').style.height = Math.min(110, el('task').scrollHeight) + 'px';
});
el('task').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault(); if (!el('run').disabled) el('run').click();
  }
});
new ResizeObserver(() => window.popupAgent.resize(el('app').getBoundingClientRect().height))
  .observe(el('app'));
function reply(yes) {
  if (approvalId === undefined) return;
  window.popupAgent.approve(approvalId, yes);
  approvalId = undefined;
  el('approval').hidden = true;
}
el('yes').onclick = () => reply(true);
el('no').onclick = () => reply(false);
el('setup').onclick = async () => {
  try { await window.popupAgent.setupFreefall(); log('Setup opened. Complete it in the new window.'); }
  catch (e) { log(e.message); }
};
window.popupAgent.onEvent(event => {
  if (event.kind === 'approval') {
    approvalId = event.id;
    el('proposal').textContent = event.message;
    el('approval').hidden = false;
    status('idle', 'Review action');
    el('approval').scrollIntoView({ block: 'nearest' });
  } else if (event.kind === 'status') { log(event.message); status('working', 'Working'); }
  else if (event.kind === 'step') step(event.message, event.state);
  else if (event.kind === 'shortcut') document.querySelector('footer').title = event.message;
  else if (event.kind === 'closeApproval') { approvalId = undefined; el('approval').hidden = true; }
});
el('run').onclick = async () => {
  if (!key() || !el('task').value.trim()) {
    log('Enter your API key and a task first.'); status('idle', 'Setup needed');
    if (!key()) settings(true); else el('task').focus();
    return;
  }
  el('task-title').textContent = el('task').value.trim();
  el('steps').replaceChildren(); el('steps').hidden = true;
  el('stop').hidden = false; status('working', 'Working');
  el('run').disabled = true; el('stop').disabled = false;
  try {
    const result = await window.popupAgent.run({
      key: key(), model: el('model').value.trim(), task: el('task').value.trim(), screen: el('screen').checked,
      freefall: el('freefall').checked
    });
    log(result);
    status('done', 'Finished');
    if (el('speak').checked && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(result);
      utterance.lang = /[\u0900-\u097f]/.test(result) ? 'hi-IN' : 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  } catch (e) { log(e.message); status('error', 'Needs attention'); if (e.message.includes('Set up Freefall')) settings(true); }
  finally { el('run').disabled = false; el('stop').disabled = true; el('stop').hidden = true; reply(false); }
};
el('stop').onclick = async () => {
  await window.popupAgent.stop();
  log(el('freefall').checked ? 'Press Esc twice in the Freefall console to stop.' : 'Stopping…');
  reply(false);
};
el('mic').onclick = async () => {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
  if (!key()) { log('Enter your API key before recording.'); settings(true); return; }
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
      micState(false); el('mic').disabled = true; status('working', 'Transcribing');
      try {
        log('Transcribing audio with OpenAI…');
        const blob = new Blob(chunks, { type: recorder.mimeType });
        const result = await window.popupAgent.transcribe({ key: key(), audio: await blob.arrayBuffer(), mime: blob.type });
        if (!result.ok) throw new Error(result.error + ' You can also type or press Windows + H in the task box.');
        const text = result.text;
        el('task').value = text; el('task').dispatchEvent(new Event('input'));
        log('Review the transcript, then select Run task.'); status('idle', 'Waiting for you');
        if (text && el('auto').checked) el('run').click();
      } catch (e) { log(e.message); status('error', 'Needs attention'); }
      finally { el('mic').disabled = false; }
    };
    recorder.start(); micState(true); status('listening', 'Listening');
    log('Listening. Recording ends after a pause or 15 seconds and is sent to OpenAI.');
    timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 15000);
  } catch (e) {
    clearInterval(silenceTimer);
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = undefined; }
    if (stream) stream.getTracks().forEach(t => t.stop());
    log('Microphone unavailable: ' + e.message); status('error', 'Needs attention');
  }
};
