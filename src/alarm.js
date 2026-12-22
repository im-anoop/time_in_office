let ctx
let timer

export function unlockAudio() {
  ctx ??= new AudioContext()
  ctx.resume()
}

function chime() {
  if (ctx.state !== 'running') return
  ;[660, 880, 1100].forEach((freq, i) => {
    const at = ctx.currentTime + i * 0.25
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.3, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.22)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.23)
  })
}

export function startAlarm() {
  unlockAudio()
  stopAlarm()
  chime()
  timer = setInterval(chime, 1500)
}

export function stopAlarm() {
  clearInterval(timer)
}
