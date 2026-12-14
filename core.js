export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function spring(state,target,dt,k=92,damping=13){const step=Math.min(dt,1/30);state.v+=(k*(target-state.x)-damping*state.v)*step;state.x+=state.v*step;return state.x;}
export function zone(x,y){if(x>665&&x<940&&y>275&&y<520)return 'tail';if(x>105&&x<395&&y>175&&y<475)return 'head';if(x>=350&&x<=745&&y>205&&y<500)return 'back';return null}
export function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export const coats=[
['橘虎斑','#c68247','#f1c28a','#8b492d','tabby'],['黑貓','#333139','#66616a','#16151a','plain'],['白貓','#ded9d0','#fffaf1','#b5a9a0','plain'],['銀虎斑','#929293','#dedbda','#414149','tabby'],['三花','#e0cfc0','#fbede0','#9f5f3c','calico'],['賓士','#353137','#625e62','#1b171d','tux'],['玳瑁','#51403b','#b68a58','#2a2222','calico'],['灰貓','#777d86','#b6b9c2','#4b505b','plain'],['棕虎斑','#947255','#c7ab83','#4f3929','tabby'],['暹羅','#d3bfa1','#f5e5cb','#66504a','point'],['布偶','#cfc0b4','#f5e6df','#86716a','long'],['西伯利亞','#a78b72','#e1c4a5','#635044','long'],['挪威森林','#6d6663','#b2a89f','#443c3a','long']
];