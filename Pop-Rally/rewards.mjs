// Basket styles are purely cosmetic. Both games contribute their best stars.
export const STYLES=[
 {name:'Picnic',stars:0},
 {name:'Berry',stars:1,shape:'heart',paint:['#781655','#fc4586','#ffc3ca']},
 {name:'Lagoon',stars:6,shape:'drop',paint:['#11418d','#21c7eb','#a0ffed']},
 {name:'Citrus',stars:18,shape:'bolt',paint:['#146347','#72cd35','#f3ff96']},
 {name:'Cosmic',stars:48,shape:'moon',paint:['#3a207c','#9443e9','#ecb9ff']},
 {name:'Royal',stars:100,shape:'crown',paint:['#893118','#f59517','#fff596']},
];
export function totalStars(save){
 return ['rush','merge'].reduce((sum,m)=>sum+save[m].reduce((n,r)=>n+r.stars,0),0);
}
export function available(index,stars){
 return Number.isInteger(index)&&index>=0&&index<STYLES.length&&stars>=STYLES[index].stars;
}
export function newReward(before,now){
 return STYLES.findIndex(s=>s.stars>before&&s.stars<=now);
}
export function multiplier(streak){
 return 1+Math.min(3,Math.floor(streak/5));
}
