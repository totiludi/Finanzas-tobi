import { useState } from "react";
import Login from "./Login.jsx";
import Finanzas from "./Finanzas.jsx";
export default function App() {
  const [ok, setOk] = useState(false);
  if (!ok) return <Login onLogin={() => setOk(true)} />;
  return <Finanzas />;
}
