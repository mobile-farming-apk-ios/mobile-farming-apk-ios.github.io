// 1) Supabase bilgilerini buraya yaz
const SB_URL = "https://yumludwvslqybpdmuesu.supabase.co";
const SB_KEY = "sb_publishable_LfrSB92s5T4poybRGB26Kg_BsbQAMUU"; // secret / service_role anahtarını ASLA yazma

(() => {
  const hazir = SB_URL.startsWith("https://");
  const db = hazir ? supabase.createClient(SB_URL, SB_KEY) : null;
  let kullanici = null;
  const el = id => document.getElementById(id);
  const bildir = m => { if (el("udurum")) el("udurum").textContent = m; };
  // Üyelerin yazdıkları sayfada kod olarak çalışmasın
  const temiz = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  async function modlariGetir() {
    const { data, error } = await db.from("modlar").select().order("tarih", { ascending: true });
    if (error) return console.error(error);
    for (let i = modlar.length - 1; i >= 0; i--) if (modlar[i].uye) modlar.splice(i, 1);
    data.forEach(m => modlar.push({
      uye: true,
      ad: temiz(m.baslik),
      surum: parseInt(m.surum.replace("FS ", ""), 10) || 0,
      tur: m.tur,
      bilgi: temiz(m.aciklama) + (m.onayli ? "" : " (onay bekliyor)"),
      link: temiz(db.storage.from("modlar").getPublicUrl(m.yol, { download: true }).data.publicUrl)
    }));
    goster();
  }

  function pencereAc() {
    if (pencere.open) pencere.close();
    if (!hazir) return ac("Üyelik", "<p>Kurulum eksik: uye.js içine Supabase bilgilerini yazın.</p>");
    if (!kullanici) {
      ac("Giriş / Kayıt", `<input id="eposta" type="email" placeholder="E-posta">
        <input id="sifre" type="password" placeholder="Şifre (en az 6 karakter)">
        <button id="gir">Giriş yap</button><button id="kayit">Kayıt ol</button><p id="udurum"></p>`);
      const bilgi = () => ({ email: el("eposta").value.trim(), password: el("sifre").value });
      el("gir").onclick = async () => {
        const { error } = await db.auth.signInWithPassword(bilgi());
        if (error) bildir("Giriş olmadı: " + error.message); else pencere.close();
      };
      el("kayit").onclick = async () => {
        const { data, error } = await db.auth.signUp({ ...bilgi(), options: { emailRedirectTo: location.href.split("#")[0] } });
        bildir(error ? "Kayıt olmadı: " + error.message : data.session ? "Kayıt tamam." : "E-postanıza gelen onay bağlantısına dokunun.");
      };
      return;
    }
    const secenek = a => a.map(x => `<option>${x}</option>`).join("");
    ac("Mod yükle", `<input id="madi" placeholder="Mod adı" maxlength="80">
      <select id="msurum">${secenek([11,14,16,18,19,20,22,23,25,26].map(n => "FS " + n))}</select>
      <select id="mtur">${secenek(["Traktör","Römork","Biçerdöver","Ekipman","Harita","Diğer"])}</select>
      <input id="mbilgi" placeholder="Kısa açıklama" maxlength="500">
      <input id="mdosya" type="file" accept=".zip">
      <button id="yukle">Modu yükle</button><button id="cik">Çıkış yap</button><p id="udurum"></p>`);
    el("cik").onclick = async () => { await db.auth.signOut(); pencere.close(); };
    el("yukle").onclick = async () => {
      const f = el("mdosya").files[0], baslik = el("madi").value.trim(), dugme = el("yukle");
      if (!baslik || !f) return bildir("Mod adı ve dosya gerekli.");
      if (!f.name.toLowerCase().endsWith(".zip")) return bildir("Sadece .zip yüklenebilir.");
      if (f.size > 50 * 1024 * 1024) return bildir("Dosya 50 MB'tan büyük olamaz.");
      dugme.disabled = true;
      bildir("Yükleniyor...");
      const yol = kullanici.id + "/" + Date.now() + ".zip";
      const satir = { baslik, surum: el("msurum").value, tur: el("mtur").value, aciklama: el("mbilgi").value, yol };
      let { error } = await db.storage.from("modlar").upload(yol, f);
      if (!error) {
        ({ error } = await db.from("modlar").insert(satir));
        if (error) await db.storage.from("modlar").remove([yol]);
      }
      dugme.disabled = false;
      bildir(error ? "Yüklenemedi: " + error.message : "Yüklendi, yönetici onayı bekliyor.");
      if (!error) modlariGetir();
    };
  }

  document.querySelector('nav [data-n="profil"]').onclick = pencereAc;
  if (db) db.auth.onAuthStateChange((_, oturum) => {
    kullanici = oturum?.user ?? null;
    el("giris").textContent = kullanici ? "Mod Yükle" : "Giriş Yap";
    setTimeout(modlariGetir);
  });
})();
