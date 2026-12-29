const EN = document.documentElement.lang === "en";
const TOKEN = "0xB5C5CbEDc1e4Ab0747d7ED536118c3276863905e";
const el = id => document.getElementById(id);
let cuenta;
let ethereum; // billetera elegida

// EIP-6963: cada extensión se anuncia, aunque haya varias instaladas.
const billeteras = new Map();
window.addEventListener("eip6963:announceProvider", e => billeteras.set(e.detail.info.name, e.detail.provider));
window.dispatchEvent(new Event("eip6963:requestProvider"));

async function conectarBase() {
  try {
    await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x2105" }] });
  } catch (e) {
    if (e.code !== 4902) throw e; // 4902: la billetera aún no tiene Base
    await ethereum.request({ method: "wallet_addEthereumChain", params: [{
      chainId: "0x2105", chainName: "Base", rpcUrls: ["https://mainnet.base.org"],
      nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, blockExplorerUrls: ["https://basescan.org"] }] });
  }
}

function premios() {
  try { return Math.floor(Number(localStorage.getItem("chubiHito") || 0) / 20); }
  catch (e) { return 0; }
}

el("conectar").onclick = async () => {
  ethereum = billeteras.get("MetaMask") || billeteras.values().next().value || window.ethereum;
  if (!ethereum) {
    el("estado").textContent = (EN?"No wallet found. Install MetaMask or open this page in its browser.":"No encontré una billetera. Instala MetaMask o abre esta página desde su navegador.");
    return;
  }
  el("estado").textContent = (EN?"Open your wallet to approve the connection…":"Abre tu billetera para aprobar la conexión…");
  try {
    [cuenta] = await ethereum.request({ method: "eth_requestAccounts" });
    await conectarBase();
    const data = "0x70a08231" + cuenta.slice(2).padStart(64, "0");
    const hex = await ethereum.request({ method: "eth_call", params: [{ to: TOKEN, data }, "latest"] });
    const saldo = Number(BigInt(hex) / 10n ** 16n) / 100;
    el("estado").textContent = `${cuenta.slice(0, 6)}…${cuenta.slice(-4)} · ${EN?"Balance":"Saldo"}: ${saldo.toLocaleString(EN?"en-US":"es-CL")} CHB · ${EN?"Rewards earned in this browser":"Premios ganados en este navegador"}: ${premios()} CHB`;
    el("pedir").hidden = premios() === 0;
  } catch (e) {
    el("estado").textContent = e.code === -32002
      ? (EN?"A request is already pending. Open your wallet and approve it.":"Ya hay una solicitud pendiente. Abre el ícono de tu billetera y apruébala.")
      : (EN?`Could not connect (${e.code ?? "no code"}): ${e.message}`:`No se pudo conectar (${e.code ?? "sin código"}): ${e.message}`);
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
    location.href = "mailto:felipe@chubicoin.xyz?subject=Premio%20CHB&body=" + encodeURIComponent(texto);
  } catch (e) {
    el("estado").textContent = (EN?"Request cancelled.":"Solicitud cancelada.");
  }
};
