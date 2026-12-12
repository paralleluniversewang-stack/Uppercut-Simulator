// Original real-time audio. All envelopes use the audio clock, independent of FPS.
let ctx, output, noise, charging, muted = false;
const last = {};

function init() {
  if (ctx) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  ctx = new Audio({latencyHint:'interactive'});
  output = ctx.createGain();
  output.gain.value = muted ? 0 : 1;
  // Soft peak limit for simultaneous impacts, hit confirms and movement.
  const limiter = ctx.createWaveShaper();
  limiter.curve = Float32Array.from({length:2049}, (_,i) => .88*Math.tanh((i-1024)/205));
  const headroom = ctx.createGain();
  headroom.gain.value = .25;
  output.connect(headroom).connect(limiter).connect(ctx.destination);
  noise = ctx.createBuffer(1, 2*ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
}

// Band-passed air and pitched layers share a sweep and a transient envelope.
function voice(type, from, to, gain, duration, delay=0, attack=.004, bus=output, sweep=1.4) {
  const t = ctx.currentTime + delay;
  const env = ctx.createGain();
  const air = type === 'air';
  const src = air ? ctx.createBufferSource() : ctx.createOscillator();
  const node = air ? ctx.createBiquadFilter() : src;
  if (air) {
    src.buffer = noise;
    src.loop = true;
    node.type = 'bandpass';
    node.Q.value = .72;
    src.connect(node);
  } else src.type = type;
  node.frequency.setValueAtTime(from,t);
  node.frequency.exponentialRampToValueAtTime(to,t+(duration ? attack+duration*.38 : sweep));
  node.connect(env).connect(bus);
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(gain,t+attack);
  if (air) src.start(t,Math.random()*1.9);
  else src.start(t);
  if (duration) {
    env.gain.exponentialRampToValueAtTime(.0001,t+attack+duration);
    src.stop(t+attack+duration+.01);
  }
  return src;
}

function stopCharge() {
  if (!charging) return;
  charging.bus.gain.setTargetAtTime(0,ctx.currentTime,.006);
  for (const layer of charging.layers) layer.stop(ctx.currentTime+.04);
  charging = null;
}

export function sound(name, amount=1) {
  if (name === 'mute') {
    muted = !!amount;
    if (ctx) output.gain.setTargetAtTime(muted ? 0 : 1,ctx.currentTime,.012);
    return;
  }
  if (name === 'init') {
    init();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(()=>{});
    return;
  }
  if (!ctx) return;
  if (['charge','cancel','punch','reset'].includes(name)) stopCharge();
  if (name === 'cancel' || (muted && name !== 'charge')) return;
  // Merge pellet and multi-target confirmations on the same simulation tick.
  if (['hit','kill','shield','wall'].includes(name) && ctx.currentTime-last[name]<.045) return;
  last[name] = ctx.currentTime;
  const a = Math.max(.2,Math.min(1,amount));
  const tone = (...args) => voice('sine',...args);
  const air = (...args) => voice('air',...args);
  const clang = (f,v,d=0) => {
    tone(f,f*.95,v,.2,d);
    tone(f*2.67,f*2.63,v*.45,.13,d);
    air(5300,2200,v*3,.09,d);
  };
  const impact = (v,d=0) => {
    tone(165,43,.55*v,.58,d);
    air(1750,125,.74*v,.51,d);
    air(6100,1600,.44*v,.1,d);
  };
  switch(name) {
    case 'charge': {
      const bus = ctx.createGain();
      bus.connect(output);
      charging = {bus,layers:[
        voice('triangle',56,208,.082,0,0,.28,bus,amount),
        voice('sine',72,214,.04,0,0,amount,bus,amount),
        voice('air',340,2500,.094,0,0,amount*.93,bus,amount)
      ]};
      clang(410,.08);
      break;
    }
    case 'punch':
      impact(.62+.38*a);
      air(4200,290,.59,.55,0,.045);
      voice('triangle',500,68,.21,.42);
      break;
    case 'shot':
      tone(274,70,.32,.27);
      air(6800,420,.56,.21);
      voice('triangle',1250,190,.12,.14);
      clang(780,.064,.047);
      break;
    case 'reload': clang(1220,.031); tone(580,920,.027,.1,.03); break;
    case 'jump': air(370,1900,.2,.21,0,.03); clang(315,.04); break;
    case 'land': impact(.36*a); clang(298,.045*a,.037); break;
    case 'step':
      tone(108+Math.random()*22,63,.09*a,.15);
      air(600+Math.random()*340,250,.21*a,.18);
      break;
    case 'upper':
      air(380,4700,.46,.35,0,.086);
      voice('triangle',97,510,.16,.33,0,.112);
      impact(.65,.045);
      break;
    case 'slam': impact(1); clang(255,.15,.014); air(800,120,.69,.98,.04); break;
    case 'lift':
      air(190,7300,.31,.68,0,.2);
      voice('triangle',114,918,.12,.56,0,.18);
      tone(220,440,.1,.66,.18);
      break;
    case 'fall':
      air(5300,540,.61,.43,0,.27);
      voice('triangle',890,64,.16,.42,0,.31);
      break;
    case 'meteor':
      impact(1); impact(.69,.1);
      tone(86,31,.4,1.7,.037);
      air(1700,100,.79,1.75,.122);
      for (let i=0;i<8;i++) clang(280+Math.random()*650,.072-i*.008,.08+i*.049);
      break;
    case 'hit': clang(1640,.09); air(7700,2800,.21,.086); break;
    case 'kill':
      clang(850,.11);
      tone(740,740,.117,.31);
      tone(1109,1109,.098,.54,.07);
      break;
    case 'shield': tone(330,660,.065,.3,0,.042); tone(660,990,.04,.23,.03); break;
    case 'melee': air(580,2950,.35,.19,0,.045); tone(142,57,.21,.18,.052); break;
    case 'wall': impact(.78); clang(381,.12); clang(230,.08,.073); break;
    case 'reset': tone(493,392,.08,.16); tone(587,784,.07,.21,.06); break;
  }
}
