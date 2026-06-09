import { useState } from "react";
const PASSWORD = "mipassword123";
export default function Login({ onLogin }) {
  const [pass, setPass] = useState("");
  const [error, setError] = useState(false);
  function handleSubmit(e) {
    e.preventDefault();
    if (pass === PASSWORD) { onLogin(); }
    else { setError(true); setTimeout(() => setError(false), 2000); }
  }
  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ background:"#fff", borderRadius:20, padding:"40px 48px", minWidth:300, textAlign:"center" }}>
        <div style={{ fontSize:48 }}>💰</div>
        <h1 style={{ fontSize:22, fontWeight:800, margin:"10px 0 6px" }}>Finanzas Personales</h1>
        <p style={{ color:"#9ca3af", fontSize:14, marginBottom:24 }}>Ingresá tu contraseña</p>
        <form onSubmit={handleSubmit}>
          <input type="password" placeholder="Contraseña" value={pass} onChange={e=>setPass(e.target.value)} autoFocus
            style={{ width:"100%", padding:"10px", borderRadius:10, border:`2px solid ${error?"#ef4444":"#e5e7eb"}`, fontSize:15, outline:"none", marginBottom:10 }}/>
          {error && <p style={{ color:"#ef4444", fontSize:13, marginBottom:8 }}>Contraseña incorrecta</p>}
          <button type="submit" style={{ width:"100%", padding:"11px", borderRadius:10, background:"#6366f1", color:"#fff", fontWeight:700, border:"none", fontSize:15, cursor:"pointer" }}>Ingresar</button>
        </form>
      </div>
    </div>
  );
}
