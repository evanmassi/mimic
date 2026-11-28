// PITFALL: crypto.randomUUID exists only on https and localhost, and a phone testing over the LAN loads plain http.
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");
