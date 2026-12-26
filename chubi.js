const TOKEN = "0xB5C5CbEDc1e4Ab0747d7ED536118c3276863905e";
const el = id => document.getElementById(id);
let cuenta;

function premios() {
  try { return Math.floor(Number(localStorage.getItem("chubiHito") || 0) / 20); }
  catch (e) { return 0; }
}

el("conectar").onclick = async () => {
  if (!window.ethereum) {
    el("estado").textContent = "No encontré una billetera. Instala MetaMask o abre esta página desde su navegador.";
    return;
  }
  try {
    [cuenta] = await ethereum.request({ method: "eth_requestAccounts" });
    await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x2105" }] });
    const data = "0x70a08231" + cuenta.slice(2).padStart(64, "0");
    const hex = await ethereum.request({ method: "eth_call", params: [{ to: TOKEN, data }, "latest"] });
    const saldo = Number(BigInt(hex) / 10n ** 16n) / 100;
    el("estado").textContent = `${cuenta.slice(0, 6)}…${cuenta.slice(-4)} · Saldo: ${saldo.toLocaleString("es-CL")} CHB · Premios ganados en este navegador: ${premios()} CHB`;
    el("pedir").hidden = premios() === 0;
  } catch (e) {
    el("estado").textContent = "No se pudo conectar. Revisa tu billetera y que tenga la red Base.";
  }
};

// Firmar un texto prueba que la billetera es tuya. No mueve fondos ni cuesta gas.
el("pedir").onclick = async () => {
  const mensaje = `Premio Chubi Coin\nBilletera: ${cuenta}\nPremios: ${premios()} CHB\nFecha: ${new Date().toISOString()}`;
  try {
    const hex = "0x" + Array.from(new TextEncoder().encode(mensaje), b => b.toString(16).padStart(2, "0")).join("");
    const firma = await ethereum.request({ method: "personal_sign", params: [hex, cuenta] });
    const texto = `${mensaje}\nFirma: ${firma}`;
    el("solicitud").textContent = texto;
    el("solicitud").hidden = false;
    location.href = "mailto:felohunter009@gmail.com?subject=Premio%20CHB&body=" + encodeURIComponent(texto);
  } catch (e) {
    el("estado").textContent = "Solicitud cancelada.";
  }
};
