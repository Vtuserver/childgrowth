import D from './who.json' with { type: 'json' };
export const val=([l,m,s],z)=>l?m*(1+l*s*z)**(1/l):m*Math.exp(s*z);
function score(y,p,adj){if(!p)return null;const[l,m,s]=p;let z=l?((y/m)**l-1)/(l*s):Math.log(y/m)/s;
 if(adj&&z>3)z=3+(y-val(p,3))/(val(p,3)-val(p,2));
 if(adj&&z<-3)z=-3+(y-val(p,-3))/(val(p,-2)-val(p,-3));return Math.round(z*100)/100}
const table=k=>D[k];
export const ref=(k,sex)=>table(k)[sex==='Male'?1:2];
export const ageDays=(dob,on)=>Math.round((new Date(on)-new Date(dob))/864e5);
const out=(z,a,b)=>z===null||z<a||z>b;
const label=(z,a,b,low,high)=>z===null?'Not available':out(z,a,b)?'Implausible: re-measure':z<-3?'Severe '+low:z<-2?'Moderate '+low:high&&z>3?'Obesity':high&&z>2?'Possible overweight':'Not classified as '+low+(high?' or overweight':'');
export function assess(sex,dob,m){
 const days=ageDays(dob,m.measurementDate);
 if(!(days>=0&&days<=1856))throw Error('This version covers ages 0 to 5 years');
 const{weight:w,height:h,MUAC:mu,headCircumference:hc}=m;
 if(!(w>=.9&&w<=58&&h>=38&&h<=150))throw Error('Check weight and length/height');
 if(mu&&!(mu>=6&&mu<=26))throw Error('Enter MUAC in centimetres');
 const young=days<731,pos=m.measurementPosition;
 const len=young&&pos==='standing'?h+.7:!young&&pos==='lying'?h-.7:h;
 const bmi=w/(len/100)**2;
 const WAZ=score(w,ref('wfa',sex)[days],true),HAZ=score(len,ref('lhfa',sex)[days]),
 WHZ=score(w,ref(young?'wfl':'wfh',sex)[len.toFixed(1)],true),BAZ=score(bmi,ref('bfa',sex)[days],true),
 HCZ=hc?score(hc,ref('hcfa',sex)[days]):null;
 const mok=mu&&days>=183&&days<1826;
 const MUACClassification=!mok?'Not applicable':mu<11.5?'Severe acute malnutrition criterion':mu<12.5?'Moderate acute malnutrition criterion':'Does not meet MUAC criterion';
 const wz=out(WHZ,-5,5)?0:WHZ;
 const nutritionalClassification=m.bilateralPittingOedema?'URGENT: bilateral pitting oedema':wz<-3||(mok&&mu<11.5)?'URGENT: severe acute malnutrition criteria':wz<-2||(mok&&mu<12.5)?'Follow up: moderate acute malnutrition criteria':[WAZ,HAZ].some(z=>z<-2)||wz>2?'Follow up: review growth':'No flag on these measurements';
 return{days,len,bmi:Math.round(bmi*10)/10,WAZ,HAZ,WHZ,BAZ,HCZ,MUACClassification,nutritionalClassification,
  status:{'Weight-for-age':label(WAZ,-6,5,'underweight'),'Height-for-age':label(HAZ,-6,6,'stunting'),'Weight-for-height':label(WHZ,-5,5,'wasting',true)}};
}
