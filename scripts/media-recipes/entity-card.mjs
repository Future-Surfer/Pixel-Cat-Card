// A compact dashboard vignette: the invisible support is geometry, never a painted floor.
export default {
 schema:1,id:'entity-card-draft-3',title:'Just one more scratch · draft 3',
 description:'A cursor interrupts card scratching, drops the cat one body length away, and the cat returns.',
 ariaLabel:'A ginger cat scratches a fictional temperature card. A simulated cursor moves the cat away; the cat walks back and scratches again.',
 width:560,height:244,scale:5,cursorScale:1.75,ground:220,durationMs:14000,floor:{left:12,right:548,visible:false},
 furniture:[{asset:'temperatureTile',x:248,top:38,scale:1.75}],
 tracks:[{id:'Curious cat',colour:'#bc7a40',outline:'#392b25',stages:[
  {id:'scratch',label:'An irresistible card edge',ms:4000,cat:{kind:'pose',pose:'postScratch',x:158,contactX:203,cycleOnly:true},cursor:{delayMs:1800,path:[{x:165,y:-24},{x:190,y:40},{x:222,y:74}],toGrab:true}},
  {id:'carry',label:'Caught in the act',ms:2200,cat:{kind:'held',fromPrevious:true,via:[{x:200,y:74},{x:135,y:65}],to:{x:100.5,y:97.5}}},
  {id:'land',label:'Just a little further away',ms:700,cat:{kind:'drop',fromPrevious:true,to:38},cursor:{fromHeld:true,path:[{x:77,y:60},{x:55,y:10},{x:35,y:-24}]}},
  {id:'pause',label:'A brief second thought',ms:500,cat:{kind:'pose',pose:'look',x:38,facing:-1}},
  {id:'turn',label:'Back to that edge',cat:{kind:'turn',x:38,facing:-1}},
  {id:'return',label:'A few unhurried steps back',cat:{kind:'walk',x:53,to:158,beatMs:105}},
  {id:'scratch-again',label:'Just one more scratch',until:{sceneEndOffsetMs:-400},cat:{kind:'pose',pose:'postScratch',x:158,contactX:203,cycleOnly:true}},
  {id:'loop',label:'An irresistible card edge',ms:400,cat:{kind:'pose',pose:'postScratch',x:158,contactX:203,cycleOnly:true,atMs:0}}
 ]}]
};
