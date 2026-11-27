import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import "./supabase-config.js";

const $ = (id) => document.getElementById(id);
const url = window.SUPABASE_URL, key = window.SUPABASE_ANON_KEY;
const loginCard = $("login-card"), editor = $("editor");
let supabase, currentConfig;

function say(id, message) { $(id).textContent = message || ""; }
function splitLines(value) {
  return value.split("\\n").map(line => line.trim()).filter(Boolean).map(line => {
    const [name, link, enabled] = line.split("|").map(x => (x || "").trim());
    return {name, icon: (name || "?").slice(0,3).toUpperCase(), url: link || "#", enabled: !/^no|false|0$/i.test(enabled || "sì")};
  });
}
function fillForm(c) {
  currentConfig = structuredClone(c);
  $("site-title").value = c.title || "";
  $("site-description").value = c.description || "";
  $("eyebrow").value = c.theme?.text?.eyebrow || "";
  $("links-heading").value = c.theme?.text?.linksHeading || "";
  $("quiz-heading").value = c.theme?.text?.quizHeading || "";
  const colors = c.theme?.colors || {};
  $("color-background").value = colors.background || "#090711";
  $("color-panel").value = colors.panel || "#151120";
  $("color-text").value = colors.text || "#f7f3ff";
  $("color-muted").value = colors.muted || "#aaa2b9";
  $("color-accent").value = colors.accent || "#a78bfa";
  $("color-accent2").value = colors.accentSecondary || "#ec8bdc";
  $("font-heading").value = c.theme?.fonts?.heading || "Space Grotesk";
  $("font-body").value = c.theme?.fonts?.body || "DM Sans";
  $("image-profile").value = c.theme?.images?.profile || "";
  $("image-quiz").value = c.theme?.images?.quiz || "";
  $("image-result").value = c.theme?.images?.resultDefault || "";
  $("links-editor").value = (c.links || []).map(x => `${x.name} | ${x.url} | ${x.enabled ? "sì" : "no"}`).join("\\n");
  $("questions-editor").value = JSON.stringify(c.questions || [], null, 2);
  $("anime-editor").value = JSON.stringify(c.anime || c.recommendations || [], null, 2);
}
function collectForm() {
  const c = structuredClone(currentConfig);
  c.title = $("site-title").value.trim();
  c.description = $("site-description").value.trim();
  c.theme = c.theme || {}; c.theme.colors = c.theme.colors || {}; c.theme.fonts = c.theme.fonts || {}; c.theme.images = c.theme.images || {}; c.theme.text = c.theme.text || {};
  Object.assign(c.theme.colors, {
    background:$("color-background").value, panel:$("color-panel").value, text:$("color-text").value,
    muted:$("color-muted").value, accent:$("color-accent").value, accentSecondary:$("color-accent2").value
  });
  c.theme.fonts.heading = $("font-heading").value; c.theme.fonts.body = $("font-body").value;
  c.theme.images.profile = $("image-profile").value.trim(); c.theme.images.quiz = $("image-quiz").value.trim(); c.theme.images.resultDefault = $("image-result").value.trim();
  c.theme.text.eyebrow = $("eyebrow").value; c.theme.text.linksHeading = $("links-heading").value; c.theme.text.quizHeading = $("quiz-heading").value;
  c.links = splitLines($("links-editor").value);
  c.questions = JSON.parse($("questions-editor").value || "[]");
  const animeText = $("anime-editor").value.trim();
  if (animeText) {
    if (Array.isArray(c.anime)) c.anime = JSON.parse(animeText);
    else c.recommendations = JSON.parse(animeText);
  }
  return c;
}
async function loadConfig() {
  const {data,error} = await supabase.from("site_settings").select("config").eq("id",1).single();
  if (error) throw error;
  fillForm(data.config);
}
async function showSession(session) {
  if (!session) { loginCard.hidden=false; editor.hidden=true; return; }
  const {data,error} = await supabase.from("site_admins").select("user_id").eq("user_id",session.user.id).maybeSingle();
  if (error || !data) { await supabase.auth.signOut(); loginCard.hidden=false; say("login-message","Questo account non è autorizzato come amministratore."); return; }
  loginCard.hidden=true; editor.hidden=false; $("signed-in").textContent=`Accesso effettuato: ${session.user.email}`;
  await loadConfig();
}
if (!url || !key || url.includes("INSERISCI_") || key.includes("INSERISCI_")) {
  say("login-message","Prima configura URL e chiave pubblica in supabase-config.js.");
} else {
  supabase = createClient(url,key);
  $("login-form").addEventListener("submit", async e => {
    e.preventDefault(); say("login-message","Accesso in corso…");
    const {data,error} = await supabase.auth.signInWithPassword({email:$("email").value,password:$("password").value});
    if (error) say("login-message",error.message); else { say("login-message",""); try { await showSession(data.session); } catch(err) { say("login-message","Errore nel caricamento: "+err.message); } }
  });
  $("logout").addEventListener("click", async()=>{await supabase.auth.signOut();loginCard.hidden=false;editor.hidden=true;});
  $("reload").addEventListener("click", async()=>{try{await loadConfig();say("save-message","Impostazioni ricaricate.");}catch(e){say("save-message",e.message);}});
  $("save").addEventListener("click", async()=>{
    try {
      const config = collectForm();
      const {error} = await supabase.from("site_settings").update({config,updated_at:new Date().toISOString()}).eq("id",1);
      if (error) throw error;
      currentConfig=config; say("save-message","Modifiche salvate! Ricarica il sito pubblico per vederle.");
    } catch(e) { say("save-message","Controlla i dati: "+e.message); }
  });
  async function upload(fileInput, targetInput) {
    const file=$(fileInput).files[0]; if(!file) return;
    const ext=(file.name.split(".").pop()||"jpg").replace(/[^a-z0-9]/gi,"");
    const path=`site/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const {error}=await supabase.storage.from("site-images").upload(path,file,{upsert:false,contentType:file.type});
    if(error){say("save-message",error.message);return;}
    const {data}=supabase.storage.from("site-images").getPublicUrl(path);
    $(targetInput).value=data.publicUrl; say("save-message","Immagine caricata. Ricordati di salvare le modifiche.");
  }
  $("upload-profile").addEventListener("change",()=>upload("upload-profile","image-profile"));
  $("upload-quiz").addEventListener("change",()=>upload("upload-quiz","image-quiz"));
  $("upload-result").addEventListener("change",()=>upload("upload-result","image-result"));
  supabase.auth.getSession().then(({data})=>showSession(data.session).catch(e=>say("login-message",e.message)));
  supabase.auth.onAuthStateChange((_event,session)=>{if(!session){loginCard.hidden=false;editor.hidden=true;}});
}
