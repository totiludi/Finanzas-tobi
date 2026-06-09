import { useState, useMemo } from "react";

const CATS = {
  ingreso: ["Sueldo","Freelance","Alquiler","Dividendos","Otro ingreso"],
  gasto: ["Vivienda","Alimentación","Transporte","Salud","Educación","Entretenimiento","Ropa","Servicios","Otro gasto"],
};
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const MESES_CORTO = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const hoy = new Date();

function fmtARS(n) { return new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:2}).format(n||0); }
function fmtUSD(n) { return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(n||0); }
function fmt(n,m){ return m==="USD"?fmtUSD(n):fmtARS(n); }
function toARS(monto,moneda,tc){ return moneda==="USD"?monto*tc:monto; }
function padZ(n){ return String(n).padStart(2,"0"); }
function fechaStr(d){ return `${padZ(d.dia)}/${padZ(d.mes+1)}/${d.anio}`; }

function Badge({color,children}){
  const map={green:"#d1fae5;#065f46",red:"#fee2e2;#991b1b",blue:"#dbeafe;#1e40af",yellow:"#fef9c3;#92400e",purple:"#ede9fe;#5b21b6",gray:"#f3f4f6;#374151"};
  const [bg,cl]=(map[color]||map.gray).split(";");
  return <span style={{padding:"2px 10px",borderRadius:999,fontSize:11,fontWeight:700,background:bg,color:cl}}>{children}</span>;
}
function Card({title,value,sub,color="#6366f1"}){
  return(
    <div style={{background:"#fff",borderRadius:14,padding:"16px 20px",boxShadow:"0 1px 6px #0001",borderTop:`4px solid ${color}`,minWidth:140}}>
      <div style={{fontSize:11,color:"#6b7280",fontWeight:700,marginBottom:3,textTransform:"uppercase",letterSpacing:.5}}>{title}</div>
      <div style={{fontSize:19,fontWeight:800,color:"#111"}}>{value}</div>
      {sub&&<div style={{fontSize:11,color:"#9ca3af",marginTop:2}}>{sub}</div>}
    </div>
  );
}
function ProgressBar({val,max,color="#6366f1"}){
  const pct=max>0?Math.min(100,(val/max)*100):0;
  return <div style={{background:"#e5e7eb",borderRadius:999,height:7,overflow:"hidden"}}><div style={{width:`${pct}%`,background:color,height:"100%",borderRadius:999,transition:"width .4s"}}/></div>;
}
function MonedaBadge({m}){
  return <span style={{padding:"1px 7px",borderRadius:999,fontSize:10,fontWeight:800,background:m==="USD"?"#fef9c3":"#dbeafe",color:m==="USD"?"#92400e":"#1e40af"}}>{m}</span>;
}

const inp = {padding:"8px 11px",borderRadius:8,border:"1px solid #e5e7eb",fontSize:13,outline:"none",background:"#fafafa"};
const btn = {padding:"8px 16px",borderRadius:8,background:"#6366f1",color:"#fff",border:"none",fontWeight:700,cursor:"pointer",fontSize:13};

const TABS=["📊 Resumen","📒 Libro Diario","📅 Presupuesto","🎯 Ahorros","💳 Deudas","📈 Inversiones"];

let _id=10;
const ID=()=>++_id;

export default function Finanzas(){
  const [tab,setTab]=useState(0);
  const [mes,setMes]=useState(hoy.getMonth());
  const [anio,setAnio]=useState(hoy.getFullYear());
  const [tc,setTc]=useState(1200);
  const [tcStatus,setTcStatus]=useState("idle");

  const fetchDolar=async()=>{
    setTcStatus("loading");
    try{
      const r=await fetch("https://dolarapi.com/v1/dolares/blue");
      const d=await r.json();
      setTc(Math.round((d.compra+d.venta)/2));
      setTcStatus("ok");
    }catch{setTcStatus("error");}
  };

  const [movs,setMovs]=useState([]);
  const diasEnMes = new Date(anio, mes+1, 0).getDate();
  const [newMov,setNewMov]=useState({tipo:"gasto",cat:"Alimentación",desc:"",monto:"",moneda:"ARS",dia:hoy.getDate()});

  const movsDelMes=useMemo(()=>movs.filter(m=>m.mes===mes&&m.anio===anio),[movs,mes,anio]);
  const movsOrdenados=useMemo(()=>[...movsDelMes].sort((a,b)=>a.dia-b.dia||a.id-b.id),[movsDelMes]);

  const asientosConSaldo=useMemo(()=>{
    let saldo=0;
    return movsOrdenados.map((m,i)=>{
      const arsVal=toARS(m.monto,m.moneda,tc);
      if(m.tipo==="ingreso") saldo+=arsVal; else saldo-=arsVal;
      return {...m,arsVal,saldo,nro:i+1};
    });
  },[movsOrdenados,tc]);

  const totalIngresos=useMemo(()=>movsDelMes.filter(m=>m.tipo==="ingreso").reduce((a,b)=>a+toARS(b.monto,b.moneda,tc),0),[movsDelMes,tc]);
  const totalGastos=useMemo(()=>movsDelMes.filter(m=>m.tipo==="gasto").reduce((a,b)=>a+toARS(b.monto,b.moneda,tc),0),[movsDelMes,tc]);
  const balance=totalIngresos-totalGastos;

  const gastosPorCatARS=useMemo(()=>{
    const r={};
    movsDelMes.filter(m=>m.tipo==="gasto").forEach(m=>{r[m.cat]=(r[m.cat]||0)+toARS(m.monto,m.moneda,tc);});
    return r;
  },[movsDelMes,tc]);

  const [presup,setPresup]=useState({Alimentación:80000,Vivienda:130000,Transporte:25000,Salud:15000,Educación:10000,Entretenimiento:20000,Ropa:10000,Servicios:15000,"Otro gasto":10000});
  const [presupMoneda,setPresupMoneda]=useState(Object.fromEntries(CATS.gasto.map(c=>[c,"ARS"])));

  const [metas,setMetas]=useState([]);
  const [newMeta,setNewMeta]=useState({nombre:"",meta:"",actual:"",moneda:"ARS",color:"#6366f1"});

  const [deudas,setDeudas]=useState([]);
  const [newDeuda,setNewDeuda]=useState({nombre:"",total:"",pagado:"",moneda:"ARS",cuotas:"",pagadas:"",color:"#ef4444"});

  const [inversiones,setInversiones]=useState([]);
  const [newInv,setNewInv]=useState({nombre:"",tipo:"Renta fija",capital:"",valorActual:"",moneda:"ARS",color:"#6366f1"});

  function addMov(){
    if(!newMov.desc||!newMov.monto) return;
    setMovs(p=>[...p,{...newMov,id:ID(),monto:Number(newMov.monto),dia:Number(newMov.dia),mes,anio}]);
    setNewMov({tipo:"gasto",cat:"Alimentación",desc:"",monto:"",moneda:"ARS",dia:hoy.getDate()});
  }
  function addMeta(){if(!newMeta.nombre||!newMeta.meta)return;setMetas(p=>[...p,{...newMeta,id:ID(),meta:Number(newMeta.meta),actual:Number(newMeta.actual)||0}]);setNewMeta({nombre:"",meta:"",actual:"",moneda:"ARS",color:"#6366f1"});}
  function addDeuda(){if(!newDeuda.nombre||!newDeuda.total)return;setDeudas(p=>[...p,{...newDeuda,id:ID(),total:Number(newDeuda.total),pagado:Number(newDeuda.pagado)||0,cuotas:Number(newDeuda.cuotas)||1,pagadas:Number(newDeuda.pagadas)||0}]);setNewDeuda({nombre:"",total:"",pagado:"",moneda:"ARS",cuotas:"",pagadas:"",color:"#ef4444"});}
  function addInv(){if(!newInv.nombre||!newInv.capital)return;setInversiones(p=>[...p,{...newInv,id:ID(),capital:Number(newInv.capital),valorActual:Number(newInv.valorActual)||Number(newInv.capital)}]);setNewInv({nombre:"",tipo:"Renta fija",capital:"",valorActual:"",moneda:"ARS",color:"#6366f1"});}

  const totalDeudaARS=deudas.reduce((a,b)=>a+toARS(b.total-b.pagado,b.moneda,tc),0);
  const totalInvCapitalARS=inversiones.reduce((a,b)=>a+toARS(b.capital,b.moneda,tc),0);
  const totalInvActualARS=inversiones.reduce((a,b)=>a+toARS(b.valorActual,b.moneda,tc),0);
  const totalMetasARS=metas.reduce((a,b)=>a+toARS(b.meta,b.moneda,tc),0);
  const totalMetasActualARS=metas.reduce((a,b)=>a+toARS(b.actual,b.moneda,tc),0);

  function MonedaSelect({val,onChange}){
    return <select value={val} onChange={e=>onChange(e.target.value)} style={{...inp,width:78,fontWeight:700,color:val==="USD"?"#92400e":"#1e40af"}}>
      <option value="ARS">ARS $</option><option value="USD">USD $</option>
    </select>;
  }

  const thS={padding:"9px 12px",textAlign:"left",fontSize:11,color:"#6b7280",fontWeight:800,textTransform:"uppercase",letterSpacing:.5,background:"#f8fafc",borderBottom:"2px solid #e5e7eb"};
  const tdS={padding:"9px 12px",fontSize:13,borderBottom:"1px solid #f3f4f6",verticalAlign:"middle"};

  return(
    <div style={{fontFamily:"'Inter',sans-serif",background:"#f1f5f9",minHeight:"100vh"}}>
      <div style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)",padding:"20px 24px 14px",color:"#fff"}}>
        <div style={{fontSize:20,fontWeight:800}}>💰 Finanzas Personales</div>
        <div style={{fontSize:12,opacity:.8,marginTop:1}}>Tu dinero bajo control — ARS y USD</div>
        <div style={{marginTop:10,display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <select value={mes} onChange={e=>setMes(Number(e.target.value))} style={{...inp,background:"#fff2",color:"#fff",border:"1px solid #fff5",fontWeight:700,fontSize:13}}>
            {MESES_CORTO.map((m,i)=><option key={i} value={i} style={{color:"#111"}}>{m}</option>)}
          </select>
          <select value={anio} onChange={e=>setAnio(Number(e.target.value))} style={{...inp,background:"#fff2",color:"#fff",border:"1px solid #fff5",fontWeight:700,fontSize:13}}>
            {[2024,2025,2026,2027].map(a=><option key={a} value={a} style={{color:"#111"}}>{a}</option>)}
          </select>
          <div style={{display:"flex",alignItems:"center",gap:5,background:"#fff2",borderRadius:8,padding:"5px 10px",border:"1px solid #fff5"}}>
            <span style={{fontSize:11,fontWeight:700}}>💵 Blue:</span>
            <input type="number" value={tc} onChange={e=>setTc(Number(e.target.value))} style={{width:74,background:"transparent",border:"none",color:"#fff",fontWeight:700,fontSize:13,outline:"none"}}/>
            <span style={{fontSize:11}}>ARS</span>
            <button onClick={fetchDolar} title="Actualizar cotización" style={{background:"#fff3",border:"none",borderRadius:6,color:"#fff",cursor:"pointer",padding:"2px 7px",fontSize:12}}>
              {tcStatus==="loading"?"⏳":tcStatus==="ok"?"✅":tcStatus==="error"?"❌":"🔄"}
            </button>
          </div>
        </div>
      </div>

      <div style={{display:"flex",overflowX:"auto",background:"#fff",borderBottom:"2px solid #e5e7eb",padding:"0 6px"}}>
        {TABS.map((t,i)=>(
          <button key={i} onClick={()=>setTab(i)} style={{padding:"11px 13px",border:"none",background:"none",fontWeight:700,fontSize:12,cursor:"pointer",color:tab===i?"#6366f1":"#6b7280",borderBottom:tab===i?"2px solid #6366f1":"2px solid transparent",marginBottom:-2,whiteSpace:"nowrap"}}>{t}</button>
        ))}
      </div>

      <div style={{padding:"18px 18px 40px"}}>

        {tab===0&&(
          <div>
            <div style={{display:"flex",flexWrap:"wrap",gap:12,marginBottom:20}}>
              <Card title="Ingresos" value={fmtARS(totalIngresos)} sub={`≈ ${fmtUSD(totalIngresos/tc)}`} color="#10b981"/>
              <Card title="Egresos" value={fmtARS(totalGastos)} sub={`≈ ${fmtUSD(totalGastos/tc)}`} color="#ef4444"/>
              <Card title="Balance" value={fmtARS(balance)} sub={`≈ ${fmtUSD(balance/tc)} ${balance>=0?"✅":"⚠️"}`} color={balance>=0?"#6366f1":"#f97316"}/>
              <Card title="Deuda pendiente" value={fmtARS(totalDeudaARS)} sub={`≈ ${fmtUSD(totalDeudaARS/tc)}`} color="#f97316"/>
              <Card title="Inversiones" value={fmtARS(totalInvActualARS)} sub={`≈ ${fmtUSD(totalInvActualARS/tc)}`} color="#8b5cf6"/>
            </div>
            <div style={{background:"#fff",borderRadius:14,padding:"16px 18px",boxShadow:"0 1px 6px #0001"}}>
              <div style={{fontWeight:800,marginBottom:12,fontSize:14}}>Egresos por categoría — {MESES[mes]} {anio}</div>
              {Object.entries(gastosPorCatARS).length===0&&<div style={{color:"#9ca3af",fontSize:13}}>Sin egresos registrados este mes.</div>}
              {Object.entries(gastosPorCatARS).map(([cat,val])=>{
                const maxARS=presupMoneda[cat]==="USD"?(presup[cat]||0)*tc:(presup[cat]||0);
                const over=val>maxARS&&maxARS>0;
                return(
                  <div key={cat} style={{marginBottom:10}}>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
                      <span>{cat}</span>
                      <span style={{fontWeight:700}}>{fmtARS(val)}{maxARS?` / ${fmtARS(maxARS)}`:""}</span>
                    </div>
                    <ProgressBar val={val} max={maxARS||val} color={over?"#ef4444":"#6366f1"}/>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab===1&&(
          <div>
            <div style={{background:"#fff",borderRadius:14,padding:"16px 18px",marginBottom:16,boxShadow:"0 1px 6px #0001"}}>
              <div style={{fontWeight:800,marginBottom:10,fontSize:14}}>➕ Nuevo asiento</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                <select value={newMov.tipo} onChange={e=>setNewMov(p=>({...p,tipo:e.target.value,cat:CATS[e.target.value][0]}))} style={inp}>
                  <option value="ingreso">Ingreso (Haber)</option>
                  <option value="gasto">Egreso (Debe)</option>
                </select>
                <select value={newMov.cat} onChange={e=>setNewMov(p=>({...p,cat:e.target.value}))} style={inp}>
                  {CATS[newMov.tipo].map(c=><option key={c}>{c}</option>)}
                </select>
                <input placeholder="Concepto / descripción" value={newMov.desc} onChange={e=>setNewMov(p=>({...p,desc:e.target.value}))} style={{...inp,minWidth:180}}/>
                <input type="number" placeholder="Importe" value={newMov.monto} onChange={e=>setNewMov(p=>({...p,monto:e.target.value}))} style={{...inp,width:110}}/>
                <MonedaSelect val={newMov.moneda} onChange={v=>setNewMov(p=>({...p,moneda:v}))}/>
                <div style={{display:"flex",alignItems:"center",gap:5}}>
                  <span style={{fontSize:12,color:"#6b7280",fontWeight:600}}>Día:</span>
                  <input type="number" min={1} max={diasEnMes} value={newMov.dia} onChange={e=>setNewMov(p=>({...p,dia:e.target.value}))} style={{...inp,width:60}}/>
                </div>
                <button onClick={addMov} style={btn}>Registrar asiento</button>
              </div>
            </div>

            <div style={{background:"#fff",borderRadius:14,overflow:"hidden",boxShadow:"0 1px 8px #0001"}}>
              <div style={{background:"#1e1b4b",color:"#fff",padding:"14px 20px",textAlign:"center"}}>
                <div style={{fontSize:13,fontWeight:800,letterSpacing:1,textTransform:"uppercase"}}>Libro Diario — Caja</div>
                <div style={{fontSize:12,opacity:.75,marginTop:2}}>{MESES[mes]} {anio}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",background:"#f8fafc",borderBottom:"2px solid #e5e7eb"}}>
                <div style={{padding:"10px 16px",borderRight:"1px solid #e5e7eb"}}>
                  <div style={{fontSize:10,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5}}>Total Debe (Egresos)</div>
                  <div style={{fontSize:16,fontWeight:800,color:"#ef4444",marginTop:2}}>{fmtARS(totalGastos)}</div>
                  <div style={{fontSize:10,color:"#9ca3af"}}>≈ {fmtUSD(totalGastos/tc)}</div>
                </div>
                <div style={{padding:"10px 16px",borderRight:"1px solid #e5e7eb"}}>
                  <div style={{fontSize:10,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5}}>Total Haber (Ingresos)</div>
                  <div style={{fontSize:16,fontWeight:800,color:"#10b981",marginTop:2}}>{fmtARS(totalIngresos)}</div>
                  <div style={{fontSize:10,color:"#9ca3af"}}>≈ {fmtUSD(totalIngresos/tc)}</div>
                </div>
                <div style={{padding:"10px 16px"}}>
                  <div style={{fontSize:10,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5}}>Saldo Final</div>
                  <div style={{fontSize:16,fontWeight:800,color:balance>=0?"#6366f1":"#f97316",marginTop:2}}>{fmtARS(balance)}</div>
                  <div style={{fontSize:10,color:"#9ca3af"}}>≈ {fmtUSD(balance/tc)}</div>
                </div>
              </div>
              <div style={{overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:720}}>
                  <thead>
                    <tr>
                      <th style={{...thS,width:36}}>N°</th>
                      <th style={{...thS,width:90}}>Fecha</th>
                      <th style={{...thS}}>Cuenta / Concepto</th>
                      <th style={{...thS,width:90}}>Categoría</th>
                      <th style={{...thS,width:50,textAlign:"center"}}>Mon.</th>
                      <th style={{...thS,width:130,textAlign:"right",color:"#ef4444"}}>DEBE</th>
                      <th style={{...thS,width:130,textAlign:"right",color:"#10b981"}}>HABER</th>
                      <th style={{...thS,width:140,textAlign:"right"}}>Saldo acum. (ARS)</th>
                      <th style={{...thS,width:32}}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {asientosConSaldo.length===0&&(
                      <tr><td colSpan={9} style={{...tdS,textAlign:"center",color:"#9ca3af",padding:28}}>Sin asientos este mes. Registrá tu primer movimiento arriba.</td></tr>
                    )}
                    {asientosConSaldo.map((m,idx)=>{
                      const isIngreso=m.tipo==="ingreso";
                      const rowBg=idx%2===0?"#fff":"#fafbff";
                      return(
                        <tr key={m.id} style={{background:rowBg}}>
                          <td style={{...tdS,color:"#9ca3af",fontWeight:700,fontSize:11,textAlign:"center"}}>{String(m.nro).padStart(3,"0")}</td>
                          <td style={{...tdS}}><span style={{fontFamily:"monospace",fontSize:12,fontWeight:700,color:"#374151"}}>{fechaStr(m)}</span></td>
                          <td style={{...tdS}}>
                            <div style={{fontWeight:700,fontSize:13,color:"#111",paddingLeft:isIngreso?0:16}}>{m.desc}</div>
                            <div style={{fontSize:11,color:"#9ca3af",paddingLeft:isIngreso?0:16}}>{isIngreso?"Ingreso a Caja":"Salida de Caja"}</div>
                          </td>
                          <td style={{...tdS}}><Badge color={isIngreso?"green":"red"}>{m.cat}</Badge></td>
                          <td style={{...tdS,textAlign:"center"}}><MonedaBadge m={m.moneda}/></td>
                          <td style={{...tdS,textAlign:"right",fontWeight:700,color:"#ef4444",fontFamily:"monospace"}}>{!isIngreso?fmt(m.monto,m.moneda):""}</td>
                          <td style={{...tdS,textAlign:"right",fontWeight:700,color:"#10b981",fontFamily:"monospace"}}>{isIngreso?fmt(m.monto,m.moneda):""}</td>
                          <td style={{...tdS,textAlign:"right",fontFamily:"monospace",fontWeight:800,color:m.saldo>=0?"#6366f1":"#f97316",fontSize:13}}>
                            <div>{fmtARS(m.saldo)}</div>
                            {m.moneda==="USD"&&<div style={{fontSize:10,color:"#9ca3af",fontWeight:400}}>orig: {fmt(m.monto,m.moneda)}</div>}
                          </td>
                          <td style={{...tdS,textAlign:"center"}}>
                            <button onClick={()=>setMovs(p=>p.filter(x=>x.id!==m.id))} style={{background:"#fee2e2",border:"none",borderRadius:6,color:"#ef4444",cursor:"pointer",padding:"2px 7px",fontSize:11}}>✕</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {asientosConSaldo.length>0&&(
                    <tfoot>
                      <tr style={{background:"#1e1b4b"}}>
                        <td colSpan={5} style={{...tdS,color:"#fff",fontWeight:800,fontSize:12,textTransform:"uppercase",letterSpacing:.5,borderBottom:"none"}}>Totales del período</td>
                        <td style={{...tdS,textAlign:"right",fontWeight:800,color:"#fca5a5",fontFamily:"monospace",fontSize:13,borderBottom:"none"}}>{fmtARS(totalGastos)}</td>
                        <td style={{...tdS,textAlign:"right",fontWeight:800,color:"#6ee7b7",fontFamily:"monospace",fontSize:13,borderBottom:"none"}}>{fmtARS(totalIngresos)}</td>
                        <td style={{...tdS,textAlign:"right",fontWeight:800,color:balance>=0?"#a5b4fc":"#fdba74",fontFamily:"monospace",fontSize:13,borderBottom:"none"}}>{fmtARS(balance)}</td>
                        <td style={{borderBottom:"none"}}></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
        )}

        {tab===2&&(
          <div style={{background:"#fff",borderRadius:14,padding:"16px 18px",boxShadow:"0 1px 6px #0001"}}>
            <div style={{fontWeight:800,marginBottom:4,fontSize:14}}>Presupuesto mensual por categoría</div>
            <div style={{fontSize:12,color:"#9ca3af",marginBottom:16}}>Definí el límite en ARS o USD. Se convierte automáticamente.</div>
            {CATS.gasto.map(cat=>{
              const gastadoARS=gastosPorCatARS[cat]||0;
              const limARS=presupMoneda[cat]==="USD"?(presup[cat]||0)*tc:(presup[cat]||0);
              const over=gastadoARS>limARS&&limARS>0;
              return(
                <div key={cat} style={{marginBottom:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4,flexWrap:"wrap",gap:6}}>
                    <span style={{fontWeight:700,fontSize:13}}>{cat}</span>
                    <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                      <span style={{fontSize:11,color:over?"#ef4444":"#6b7280"}}>Gastado: {fmtARS(gastadoARS)}</span>
                      <input type="number" value={presup[cat]||""} onChange={e=>setPresup(p=>({...p,[cat]:Number(e.target.value)}))} placeholder="Límite" style={{...inp,width:95,fontSize:12}}/>
                      <MonedaSelect val={presupMoneda[cat]} onChange={v=>setPresupMoneda(p=>({...p,[cat]:v}))}/>
                    </div>
                  </div>
                  <ProgressBar val={gastadoARS} max={limARS||gastadoARS||1} color={over?"#ef4444":"#10b981"}/>
                  {over&&<div style={{fontSize:11,color:"#ef4444",marginTop:2}}>⚠️ Excediste en {fmtARS(gastadoARS-limARS)}</div>}
                </div>
              );
            })}
          </div>
        )}

        {tab===3&&(
          <div>
            <div style={{background:"#fff",borderRadius:14,padding:"16px 18px",marginBottom:16,boxShadow:"0 1px 6px #0001"}}>
              <div style={{fontWeight:800,marginBottom:10,fontSize:14}}>➕ Nueva meta</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                <input placeholder="Nombre" value={newMeta.nombre} onChange={e=>setNewMeta(p=>({...p,nombre:e.target.value}))} style={{...inp,minWidth:150}}/>
                <input type="number" placeholder="Meta total" value={newMeta.meta} onChange={e=>setNewMeta(p=>({...p,meta:e.target.value}))} style={{...inp,width:110}}/>
                <input type="number" placeholder="Ahorrado" value={newMeta.actual} onChange={e=>setNewMeta(p=>({...p,actual:e.target.value}))} style={{...inp,width:100}}/>
                <MonedaSelect val={newMeta.moneda} onChange={v=>setNewMeta(p=>({...p,moneda:v}))}/>
                <input type="color" value={newMeta.color} onChange={e=>setNewMeta(p=>({...p,color:e.target.value}))} style={{...inp,width:42,padding:3}}/>
                <button onClick={addMeta} style={btn}>Agregar</button>
              </div>
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:12,marginBottom:16}}>
              <Card title="Total metas" value={fmtARS(totalMetasARS)} sub={`≈ ${fmtUSD(totalMetasARS/tc)}`} color="#6366f1"/>
              <Card title="Total ahorrado" value={fmtARS(totalMetasActualARS)} sub={`${totalMetasARS>0?Math.round(totalMetasActualARS/totalMetasARS*100):0}% del objetivo`} color="#10b981"/>
            </div>
            {metas.map(m=>{
              const pct=m.meta>0?Math.min(100,Math.round(m.actual/m.meta*100)):0;
              return(
                <div key={m.id} style={{background:"#fff",borderRadius:14,padding:"16px 18px",marginBottom:12,boxShadow:"0 1px 6px #0001",borderLeft:`5px solid ${m.color}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{fontWeight:800,fontSize:14}}>🎯 {m.nombre}</span><MonedaBadge m={m.moneda}/></div>
                    <button onClick={()=>setMetas(p=>p.filter(x=>x.id!==m.id))} style={{background:"#fee2e2",border:"none",borderRadius:6,color:"#ef4444",cursor:"pointer",padding:"2px 7px",fontSize:11}}>✕</button>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#6b7280",margin:"7px 0 4px"}}>
                    <span>{fmt(m.actual,m.moneda)} ahorrado</span><span>Meta: {fmt(m.meta,m.moneda)}</span>
                  </div>
                  {m.moneda==="USD"&&<div style={{fontSize:10,color:"#9ca3af",marginBottom:4}}>{fmtARS(m.actual*tc)} / {fmtARS(m.meta*tc)}</div>}
                  <ProgressBar val={m.actual} max={m.meta} color={m.color}/>
                  <div style={{marginTop:5,fontSize:11,color:"#6b7280"}}>{pct}% completado · Falta {fmt(m.meta-m.actual,m.moneda)}</div>
                  <div style={{marginTop:8,display:"flex",gap:8}}>
                    <input type="number" placeholder={`Añadir ${m.moneda}`} style={{...inp,fontSize:12,width:130}} id={`meta-${m.id}`}/>
                    <button style={{...btn,padding:"6px 12px",fontSize:12}} onClick={()=>{const v=Number(document.getElementById(`meta-${m.id}`).value);if(v>0){setMetas(p=>p.map(x=>x.id===m.id?{...x,actual:x.actual+v}:x));document.getElementById(`meta-${m.id}`).value="";}}}>+ Añadir</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab===4&&(
          <div>
            <div style={{background:"#fff",borderRadius:14,padding:"16px 18px",marginBottom:16,boxShadow:"0 1px 6px #0001"}}>
              <div style={{fontWeight:800,marginBottom:10,fontSize:14}}>➕ Agregar deuda</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                <input placeholder="Nombre" value={newDeuda.nombre} onChange={e=>setNewDeuda(p=>({...p,nombre:e.target.value}))} style={{...inp,minWidth:130}}/>
                <input type="number" placeholder="Total deuda" value={newDeuda.total} onChange={e=>setNewDeuda(p=>({...p,total:e.target.value}))} style={{...inp,width:115}}/>
                <input type="number" placeholder="Ya pagado" value={newDeuda.pagado} onChange={e=>setNewDeuda(p=>({...p,pagado:e.target.value}))} style={{...inp,width:105}}/>
                <MonedaSelect val={newDeuda.moneda} onChange={v=>setNewDeuda(p=>({...p,moneda:v}))}/>
                <input type="number" placeholder="N° cuotas" value={newDeuda.cuotas} onChange={e=>setNewDeuda(p=>({...p,cuotas:e.target.value}))} style={{...inp,width:85}}/>
                <input type="number" placeholder="Pagas" value={newDeuda.pagadas} onChange={e=>setNewDeuda(p=>({...p,pagadas:e.target.value}))} style={{...inp,width:75}}/>
                <input type="color" value={newDeuda.color} onChange={e=>setNewDeuda(p=>({...p,color:e.target.value}))} style={{...inp,width:42,padding:3}}/>
                <button onClick={addDeuda} style={btn}>Agregar</button>
              </div>
            </div>
            <Card title="Deuda total pendiente" value={fmtARS(totalDeudaARS)} sub={`≈ ${fmtUSD(totalDeudaARS/tc)}`} color="#ef4444"/>
            <div style={{marginTop:14,display:"flex",flexDirection:"column",gap:12}}>
              {deudas.map(d=>{
                const pend=d.total-d.pagado;
                const pct=Math.round(d.pagado/d.total*100);
                const cuotaVal=d.cuotas>0?Math.round(d.total/d.cuotas):0;
                return(
                  <div key={d.id} style={{background:"#fff",borderRadius:14,padding:"16px 18px",boxShadow:"0 1px 6px #0001",borderLeft:`5px solid ${d.color}`}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{fontWeight:800,fontSize:14}}>💳 {d.nombre}</span><MonedaBadge m={d.moneda}/></div>
                      <button onClick={()=>setDeudas(p=>p.filter(x=>x.id!==d.id))} style={{background:"#fee2e2",border:"none",borderRadius:6,color:"#ef4444",cursor:"pointer",padding:"2px 7px",fontSize:11}}>✕</button>
                    </div>
                    <div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:12,color:"#6b7280",margin:"7px 0 4px"}}>
                      <span>Pendiente: <b style={{color:"#ef4444"}}>{fmt(pend,d.moneda)}</b></span>
                      <span>Cuota: <b>{fmt(cuotaVal,d.moneda)}</b></span>
                      <span>Cuotas: {d.pagadas}/{d.cuotas}</span>
                    </div>
                    {d.moneda==="USD"&&<div style={{fontSize:10,color:"#9ca3af",marginBottom:4}}>Pendiente ARS: {fmtARS(pend*tc)}</div>}
                    <ProgressBar val={d.pagado} max={d.total} color={d.color}/>
                    <div style={{marginTop:5,fontSize:11,color:"#6b7280"}}>{pct}% pagado</div>
                    <button style={{...btn,marginTop:8,padding:"6px 12px",fontSize:12,background:"#10b981"}} onClick={()=>setDeudas(p=>p.map(x=>x.id===d.id?{...x,pagado:Math.min(x.total,x.pagado+cuotaVal),pagadas:Math.min(x.cuotas,x.pagadas+1)}:x))}>✓ Pago de cuota</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab===5&&(
          <div>
            <div style={{background:"#fff",borderRadius:14,padding:"16px 18px",marginBottom:16,boxShadow:"0 1px 6px #0001"}}>
              <div style={{fontWeight:800,marginBottom:10,fontSize:14}}>➕ Agregar inversión</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                <input placeholder="Nombre" value={newInv.nombre} onChange={e=>setNewInv(p=>({...p,nombre:e.target.value}))} style={{...inp,minWidth:120}}/>
                <select value={newInv.tipo} onChange={e=>setNewInv(p=>({...p,tipo:e.target.value}))} style={inp}>
                  {["Renta fija","Renta variable","Cripto","Inmueble","Otro"].map(t=><option key={t}>{t}</option>)}
                </select>
                <input type="number" placeholder="Capital" value={newInv.capital} onChange={e=>setNewInv(p=>({...p,capital:e.target.value}))} style={{...inp,width:115}}/>
                <input type="number" placeholder="Valor actual" value={newInv.valorActual} onChange={e=>setNewInv(p=>({...p,valorActual:e.target.value}))} style={{...inp,width:115}}/>
                <MonedaSelect val={newInv.moneda} onChange={v=>setNewInv(p=>({...p,moneda:v}))}/>
                <input type="color" value={newInv.color} onChange={e=>setNewInv(p=>({...p,color:e.target.value}))} style={{...inp,width:42,padding:3}}/>
                <button onClick={addInv} style={btn}>Agregar</button>
              </div>
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:12,marginBottom:16}}>
              <Card title="Capital total" value={fmtARS(totalInvCapitalARS)} sub={`≈ ${fmtUSD(totalInvCapitalARS/tc)}`} color="#8b5cf6"/>
              <Card title="Valor actual" value={fmtARS(totalInvActualARS)} sub={`≈ ${fmtUSD(totalInvActualARS/tc)}`} color="#6366f1"/>
              <Card title="Resultado" value={fmtARS(totalInvActualARS-totalInvCapitalARS)} sub={`${totalInvCapitalARS>0?((totalInvActualARS-totalInvCapitalARS)/totalInvCapitalARS*100).toFixed(1):0}% rendimiento`} color={totalInvActualARS>=totalInvCapitalARS?"#10b981":"#ef4444"}/>
            </div>
            {inversiones.map(inv=>{
              const rend=inv.valorActual-inv.capital;
              const pct=inv.capital>0?((rend/inv.capital)*100).toFixed(1):0;
              return(
                <div key={inv.id} style={{background:"#fff",borderRadius:14,padding:"16px 18px",marginBottom:12,boxShadow:"0 1px 6px #0001",borderLeft:`5px solid ${inv.color}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{fontWeight:800,fontSize:14}}>📈 {inv.nombre}</span><Badge color="blue">{inv.tipo}</Badge><MonedaBadge m={inv.moneda}/></div>
                    <button onClick={()=>setInversiones(p=>p.filter(x=>x.id!==inv.id))} style={{background:"#fee2e2",border:"none",borderRadius:6,color:"#ef4444",cursor:"pointer",padding:"2px 7px",fontSize:11}}>✕</button>
                  </div>
                  <div style={{display:"flex",gap:16,flexWrap:"wrap",marginTop:8,fontSize:12}}>
                    <span>Capital: <b>{fmt(inv.capital,inv.moneda)}</b></span>
                    <span>Valor actual: <b>{fmt(inv.valorActual,inv.moneda)}</b></span>
                    <span style={{color:rend>=0?"#10b981":"#ef4444"}}>Resultado: <b>{rend>=0?"+":""}{fmt(rend,inv.moneda)} ({pct}%)</b></span>
                  </div>
                  {inv.moneda==="USD"&&<div style={{fontSize:10,color:"#9ca3af",marginTop:2}}>Valor ARS: {fmtARS(inv.valorActual*tc)}</div>}
                  <div style={{marginTop:8,display:"flex",gap:8}}>
                    <input type="number" placeholder={`Nuevo valor (${inv.moneda})`} style={{...inp,fontSize:12,width:155}} id={`inv-${inv.id}`}/>
                    <button style={{...btn,padding:"6px 12px",fontSize:12}} onClick={()=>{const v=Number(document.getElementById(`inv-${inv.id}`).value);if(v>0){setInversiones(p=>p.map(x=>x.id===inv.id?{...x,valorActual:v}:x));document.getElementById(`inv-${inv.id}`).value="";}}}>Actualizar</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
