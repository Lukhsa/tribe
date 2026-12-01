// A quiet original generative soundscape. Nothing plays until explicitly enabled.
export class Soundscape {
  constructor(){this.ctx=null;this.enabled=false;this.nextNote=0;}
  set(enabled){this.enabled=enabled;if(enabled){this.init();this.ctx.resume();this.master.gain.setTargetAtTime(.1,this.ctx.currentTime,.7);}else if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.2);}
  init(){if(this.ctx)return;this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);
    const buffer=this.ctx.createBuffer(1,this.ctx.sampleRate*4,this.ctx.sampleRate),data=buffer.getChannelData(0);let prev=0;for(let i=0;i<data.length;i++){prev=(prev+(Math.random()*2-1)*.018)/1.018;data[i]=prev*3;}
    this.noise=this.ctx.createBufferSource();this.noise.buffer=buffer;this.noise.loop=true;const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=700;const gain=this.ctx.createGain();gain.gain.value=.32;this.noise.connect(filter).connect(gain).connect(this.master);this.noise.start();
  }
  note(freq,duration=2,vol=.12){if(!this.enabled||!this.ctx)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g).connect(this.master);o.start(t);o.stop(t+duration+.05);}
  chime(){this.note(523.25,.7,.2);setTimeout(()=>this.note(783.99,1.1,.15),130);}
  update(t){if(this.enabled&&t>this.nextNote){const notes=[261.63,293.66,329.63,392,440,523.25];this.note(notes[Math.floor(Math.random()*notes.length)],3,.07);this.nextNote=t+4+Math.random()*5;}}
}
