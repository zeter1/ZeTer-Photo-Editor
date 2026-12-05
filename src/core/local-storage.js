// Accessing the property itself can throw SecurityError (before getItem/setItem).
// Explicitly injected storage, including null, is owned by the caller.
export function getAvailableLocalStorage(target=globalThis){
  try{return target.localStorage??null;}
  catch{return null;}
}
