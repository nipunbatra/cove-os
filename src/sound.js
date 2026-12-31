// Sound belongs to Cove. Leave the device volume and external websites alone.
Object.assign(paths,{
 speaker:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',
 up:'M5 15 12 8 19 15'
})
let audioContext
function unlockAudio(){
 if(!window.AudioContext)return
 try{
   audioContext||=new AudioContext()
   if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})
 }catch{}
}
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>{
 if(preferences.sounds&&!preferences.muted&&(!audioContext||audioContext.state==='suspended'))unlockAudio()
},{capture:true,passive:true})
function playAlert(timer=false,preview=false){
 if(!preferences.sounds||preferences.muted||(!preview&&preferences.quiet))return
 unlockAudio()
 const ctx=audioContext
 if(!ctx||ctx.state!=='running')return
 // A short, damped UI ping with a soft attack.
 const at=ctx.currentTime,stop=at+(timer ? .68 : .29),wave=ctx.createOscillator(),gain=ctx.createGain()
 wave.frequency.value=timer?870:710
 gain.gain.setValueAtTime(0,at)
 gain.gain.linearRampToValueAtTime(.24*preferences.volume*preferences.alertVolume,at+.009)
 gain.gain.setTargetAtTime(0,at+.01,timer ? .115 : .043)
 wave.connect(gain);gain.connect(ctx.destination);wave.start(at);wave.stop(stop)
 wave.onended=()=>{gain.disconnect();wave.disconnect()}
}
function attachVolume(v){
 v.volume=preferences.volume;v.muted=preferences.muted
 v.onvolumechange=()=>{
   if(!v.isConnected||Math.abs(v.volume-preferences.volume)<.0001&&v.muted===preferences.muted)return
   preferences.muted=v.muted;preferences.volume=v.volume;syncSound();persist()
 }
 syncSound()
}
function syncSound(){
 const {volume,muted}=preferences
 for(const v of $$('#win-player video,#peekFile video,#peekFile audio')){
   if(Math.abs(v.volume-volume)>.0001)v.volume=volume
   if(v.muted!==muted)v.muted=muted
 }
 for(const el of $$('[data-p=volume]'))el.value=volume
 for(const el of $$('[data-toggle=muted]'))el.checked=muted
 for(const n of $$('#speaker,[data-do=muteCove]'))n.innerHTML=sym(muted||volume===0?'mute':'speaker')
 for(const n of $$('[data-do=muteCove]'))n.setAttribute('aria-pressed',muted)
 for(const el of $$('.soundValue'))el.textContent=muted?'Muted':Math.round(volume*100)+'%'
 updateNowPlaying(mediaState.player.video)
}
const playbackTime=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00'
function updateNowPlaying(v){
 for(const el of $$('.nowTitle'))el.textContent=v?mediaState.player.doc.name:'Nothing playing'
 for(const el of $$('.nowTime'))el.textContent=v?playbackTime(v.currentTime)+' / '+playbackTime(v.duration):'Open Player'
 for(const b of $$('.nowToggle'))b.innerHTML=sym(!v||v.paused?'play':'pause')
 for(const x of $$('.nowSeek')){x.max=v?.duration||1;x.value=v?.currentTime||0;x.disabled=!v}
}
function soundSettings(){
 return '<h3>Sound</h3><div class="prefGroup">'+rangeSlider('volume','Output volume',0,1,.01)+tick('muted','Mute Cove')+'</div><h3>Alerts</h3><div class="prefGroup">'+tick('sounds','Notification sounds')+rangeSlider('alertVolume','Alert volume',0,1,.01)+'</div>'+cmd('trySound','Play Test Sound','class="btn"')+' '+cmd('media:surf','Open Surf in Player','class="btn"')+'<p>These controls apply to Player, Quick Look and Cove alerts. Focus silences notifications. Websites and other apps have their own controls.</p>'
}
actions.trySound=()=>{
 if(!preferences.sounds||!preferences.volume||!preferences.alertVolume||preferences.muted)return toast('Unmute Cove and enable alert sounds to hear a test.')
 playAlert(false,true)
}
actions.muteCove=()=>{preferences.muted=!preferences.muted;syncSound();persist()}
actions.nowToggle=()=>mediaState.player.video?actions.togglePlayback():launch('player')
actions.audioMenu=(_,b)=>{
 popup(b,'<div class="soundPanel"><div class="stay soundLevel"><strong>Sound</strong><span class="spacer"></span><small class="soundValue"></small></div><div class="stay flex">'+tool('muteCove','speaker','Mute Cove')+'<input type="range" data-p="volume" min="0" max="1" step=".01" aria-label="Volume"></div>'+sep+
 '<div class="nowPlaying stay">'+cmd('launch:player',art('player')+'<span><b class="nowTitle ell"></b><small class="nowTime"></small></span>')+
 cmd('nowToggle',sym('play'),'class="nowToggle tool" aria-label="Play or pause"')+'</div><input class="nowSeek" aria-label="Playback position" type="range" min="0" step=".1">'+sep+row('pref:sound','Sound Settings…')+'</div>')
 const seek=$('.nowSeek',pop)
 if(seek)seek.oninput=()=>{const v=mediaState.player.video;if(v)v.currentTime=+seek.value}
 syncSound()
}
