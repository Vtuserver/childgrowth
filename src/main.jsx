import {useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';
import {LineChart,Line,XAxis,YAxis,Tooltip,ResponsiveContainer} from 'recharts';
import {jsPDF} from 'jspdf';import {ref,val} from './who.js';import './app.css';
import { Analytics } from '@vercel/analytics/react';
const store=()=>localStorage.token?localStorage:sessionStorage;
async function api(path,method='GET',body){const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+store().token},body:body&&JSON.stringify(body)});
 const d=await r.json().catch(()=>({error:'Server error'}));if(!r.ok)throw Error(d.error);return d}
function Form({fields,button,onSave,init={}}){const[err,setErr]=useState(''),[busy,setBusy]=useState(false);
 return <form onSubmit={async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));setBusy(true);setErr('');try{await onSave(v);f.reset();setErr('Saved')}catch(x){setErr(x.message)}setBusy(false)}}>
 {fields.map(([n,l,t='text',req=true])=><label key={n}>{l}{Array.isArray(t)?<select name={n} defaultValue={init[n]}>{t.map(o=><option key={o}>{o}</option>)}</select>:<input name={n} type={t} step="any" required={req} defaultValue={init[n]}/>}</label>)}
 <button disabled={busy}>{button}</button><p role="status">{err}</p></form>}
function Auth({done}){const[reg,setReg]=useState(false),[show,setShow]=useState(false),[keep,setKeep]=useState(false);
 return <section><h1>Track their growth. Protect their future.</h1><p>Child growth monitoring using WHO Child Growth Standards.</p>
 <Form key={String(reg)} button={reg?'Create account':'Log in'} fields={[...(reg?[['fullName','Full name'],['role','Role',['Parent/Guardian','Healthcare Worker']]]:[]),['email','Email','email'],['password','Password',show?'text':'password'],...(reg?[['confirm','Confirm password',show?'text':'password']]:[])]}
 onSave={async v=>{if(reg&&v.password!==v.confirm)throw Error('Passwords do not match');const d=await api(reg?'register':'login','POST',v);const s=keep?localStorage:sessionStorage;s.token=d.token;s.name=d.name;done()}}/>
 <label className="c"><input type="checkbox" onChange={e=>setShow(e.target.checked)}/> Show password</label><label className="c"><input type="checkbox" onChange={e=>setKeep(e.target.checked)}/> Remember me</label>
 <button className="alt" onClick={()=>setReg(!reg)}>{reg?'I already have an account':'Create an account'}</button></section>}
const day=d=>d.slice(0,10);
function age(dob){const a=new Date(dob),b=new Date();let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();const at=n=>new Date(a.getFullYear(),a.getMonth()+n,Math.min(a.getDate(),new Date(a.getFullYear(),a.getMonth()+n+1,0).getDate()));if(at(m)>b)m--;return`${Math.floor(m/12)} y ${m%12} m ${Math.floor((b-at(m))/864e5)} d`}
const kinds={wfa:['Weight-for-age',m=>m.weight],lhfa:['Height-for-age',m=>m.assessment.len],wfh:['Weight-for-height',m=>m.weight],bfa:['BMI-for-age',m=>m.assessment.bmi],hcfa:['Head circumference',m=>m.headCircumference]};
function Chart({child}){const[k,setK]=useState('wfa');const ms=child.measurements,last=ms.at(-1),by=k==='wfh';
 const key=by&&last.assessment.days<731?'wfl':k,t=ref(key,child.sex);
 const curve=Object.keys(t).map(Number).sort((a,b)=>a-b).filter((x,i)=>i%(by?10:30)===0).map(x=>{const p=t[by?x.toFixed(1):x];return{x:by?x:x/30.4375,a:val(p,-3),b:val(p,-2),c:val(p,0),d:val(p,2),e:val(p,3)}});
 const pts=ms.filter(m=>kinds[k][1](m)&&(!by||(m.assessment.days<731)===(key==='wfl'))).map(m=>({x:by?m.assessment.len:m.assessment.days/30.4375,child:kinds[k][1](m),date:day(m.measurementDate)}));
 return <><select value={k} onChange={e=>setK(e.target.value)}>{Object.entries(kinds).map(([v,[n]])=><option key={v} value={v}>{n}</option>)}</select>
 <ResponsiveContainer height={300}><LineChart data={[...curve,...pts].sort((a,b)=>a.x-b.x)}><XAxis dataKey="x" type="number" domain={['dataMin','dataMax']} tickFormatter={Math.round}/><YAxis domain={['auto','auto']} width={36}/><Tooltip labelFormatter={x=>(by?'cm ':'months ')+x.toFixed(1)} formatter={(v,n,i)=>[v.toFixed(1),n==='child'?i.payload.date:n]}/>
 {[['a','-3 SD','#c0392b'],['b','-2 SD','#d68910'],['c','Median','#2e8b57'],['d','+2 SD','#d68910'],['e','+3 SD','#c0392b'],['child','child','#2878B8']].map(([d,n,c])=><Line key={d} dataKey={d} name={n} stroke={c} strokeWidth={d==='child'?3:1} dot={d==='child'} connectNulls isAnimationActive={false}/>)}</LineChart></ResponsiveContainer>
 <p>{by?'Length/height (cm)':'Age (months)'} across; {k==='bfa'?'BMI (kg/m²)':k==='lhfa'||k==='hcfa'?'cm':'kg'} up.</p></>}
const lines=(c,m)=>{const a=m.assessment;return[`${day(m.measurementDate)}: ${a.nutritionalClassification}`,`${m.weight} kg, ${m.height} cm (${m.measurementPosition}), BMI ${a.bmi}, MUAC ${m.MUAC||'-'} cm`,`WAZ ${a.WAZ}, HAZ ${a.HAZ}, WHZ ${a.WHZ??'-'}, BAZ ${a.BAZ}, HC z ${a.HCZ??'-'}`,...Object.entries(a.status).map(x=>x.join(': ')),`MUAC: ${a.MUACClassification}`]};
function report(c){const p=new jsPDF(),m=c.measurements.at(-1);
 p.text(p.splitTextToSize([`ChildGrowth report: ${c.childName}`,`${c.sex}, born ${day(c.dateOfBirth)}, age at assessment ${m.assessment.days} days`,'',...lines(c,m),`Notes: ${m.notes||'-'}`,'Follow-up: confirm flagged results by re-measuring and follow national protocol.','','This report provides anthropometric growth assessment based on WHO growth standards and references. It is intended to support growth monitoring and does not replace a comprehensive clinical assessment by a qualified healthcare professional.'].join('\n'),180),15,20);p.save('childgrowth-report.pdf')}
const childFields=[['childName','Name or ID code'],['dateOfBirth','Date of birth','date'],['sex','Sex',['Female','Male']]];
function App(){const[on,setOn]=useState(!!store().token),[kids,setKids]=useState([]),[sel,setSel]=useState(),[err,setErr]=useState('');
 const load=()=>api('children').then(setKids).catch(e=>setErr(e.message));useEffect(()=>{if(on)load()},[on]);
 if(!on)return <Auth done={()=>setOn(true)}/>;
 const c=kids.find(k=>k._id===sel),all=kids.flatMap(k=>k.measurements);
 const out=()=>{localStorage.clear();sessionStorage.clear();location.reload()};
 return <main><nav><button onClick={()=>setSel()}>ChildGrowth</button><button onClick={out}>Log out</button></nav><p role="alert">{err}</p>
 {!c?<><h1>Welcome back, {store().name}!</h1><p>{kids.length} children, {all.length} assessments, {kids.filter(k=>k.measurements.at(-1)&&!k.measurements.at(-1).assessment.nutritionalClassification.startsWith('No')).length} needing follow-up</p>
 {kids.map(k=>{const m=k.measurements.at(-1);return <button className="card" key={k._id} onClick={()=>setSel(k._id)}><b>{k.childName}</b><br/>{k.sex}, {age(k.dateOfBirth)}<br/>{m?`${m.weight} kg, ${m.height} cm on ${day(m.measurementDate)}`:'No measurements yet'}</button>})}
 <h2>Add new child</h2><Form fields={childFields} button="Add child" onSave={async v=>{await api('children','POST',v);await load()}}/></>:
 <div key={c._id}><h1>{c.childName}</h1><p>{c.sex}, born {day(c.dateOfBirth)}, {age(c.dateOfBirth)}</p>
 {c.measurements.length>0&&<><Chart child={c}/><button onClick={()=>report(c)}>Download PDF report</button>{[...c.measurements].reverse().map(m=><article key={m._id}>{lines(c,m).map(l=><div key={l}>{l}</div>)}</article>)}</>}
 <h2>Add measurement</h2><p>Remove shoes and heavy clothing. Under 2 years, measure lying down; from 2 years, standing. MUAC: left upper arm, midway between shoulder and elbow. Oedema: press both feet for 3 seconds and look for a pit.</p>
 <Form button="Save and assess" fields={[['measurementDate','Date measured','date'],['weight','Weight (kg)','number'],['height','Length or height (cm)','number'],['measurementPosition','Position',['lying','standing']],['MUAC','MUAC (cm)','number',false],['headCircumference','Head circumference (cm)','number',false],['oedema','Bilateral pitting oedema',['No','Yes']],['notes','Notes','text',false]]}
 onSave={async v=>{await api(`children/${c._id}/measurements`,'POST',{...v,weight:+v.weight,height:+v.height,MUAC:+v.MUAC||null,headCircumference:+v.headCircumference||null,bilateralPittingOedema:v.oedema==='Yes'});await load()}}/>
 <h2>Edit profile</h2><Form fields={childFields} init={{...c,dateOfBirth:day(c.dateOfBirth)}} button="Save profile" onSave={async v=>{await api('children/'+c._id,'PUT',v);await load()}}/>
 <button className="alt" onClick={async()=>{if(confirm('Delete this child and all records?')){await api('children/'+c._id,'DELETE');setSel();load()}}}>Delete child</button></div>}
 </main>}
// createRoot(document.getElementById('root')).render(<App/>)//
createRoot(document.getElementById('root')).render(<><App/><Analytics/></>);
