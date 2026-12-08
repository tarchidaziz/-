(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.MAFTOUN_CONFIG || {};
  const hasSupabase = !!(window.supabase && config.supabaseUrl && config.supabasePublishableKey);
  const db = hasSupabase ? window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey) : null;
  let actors = [];
  let isAdmin = false;
  let currentFilter = "الكل";
  let previewUrl = "";

  const escapeHTML = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const initials = name => (name || "؟").trim().slice(0,1);
  const imageMarkup = (actor, cls="portrait") => actor.photo_url
    ? `<img class="${cls}" src="${escapeHTML(actor.photo_url)}" alt="${escapeHTML(actor.name)}" loading="lazy">`
    : `<div class="${cls} portrait-placeholder">${escapeHTML(initials(actor.name))}</div>`;

  async function loadActors() {
    setConnection("جاري الاتصال", "pending");
    if (!db) {
      actors = [];
      setConnection("إعدادات الاتصال ناقصة", "error");
      render();
      return;
    }
    const {data, error} = await db.from("maftoun_actors").select("*").order("created_at", {ascending:false});
    if (error) {
      console.error("Supabase:", error);
      actors = [];
      setConnection("تعذّر الاتصال بقاعدة البيانات", "error");
      $("actorsGrid").innerHTML = `<div class="empty"><h3>تعذّر تحميل المكتبة</h3><p>${escapeHTML(error.message)}</p></div>`;
      $("resultsCount").textContent = "";
      return;
    }
    actors = data || [];
    setConnection("متصل", "ok");
    render();
  }

  function setConnection(label, state) {
    $("connectionStatus").innerHTML = `<i class="${state}"></i>${label}`;
  }

  function render() {
    const query = $("searchInput").value.trim().toLocaleLowerCase("ar");
    const filtered = actors.filter(a => {
      const matchesText = [a.name,a.role,a.status,a.city].join(" ").toLocaleLowerCase("ar").includes(query);
      const matchesFilter = currentFilter === "الكل" || a.role === currentFilter || (currentFilter === "أخرى" && !["ممثل","ممثلة","مخرج"].includes(a.role));
      return matchesText && matchesFilter;
    });
    $("resultsCount").textContent = `${filtered.length} شخصية`;
    $("actorsGrid").innerHTML = filtered.length ? filtered.map(a => `
      <article class="card" data-id="${escapeHTML(a.id)}" tabindex="0" role="button" aria-label="عرض ${escapeHTML(a.name)}">
        ${imageMarkup(a)}
        <div class="card-content"><div class="card-topline"><span class="role">${escapeHTML(a.role || "شخصية")}</span>${isAdmin ? `<button class="icon-btn edit-btn" data-edit="${escapeHTML(a.id)}" aria-label="تعديل">✎</button>` : ""}</div>
        <h3>${escapeHTML(a.name)}</h3><span class="status">${escapeHTML(a.status || "ضمن المكتبة")}</span>
        <div class="episodes">${a.episodes ? `${escapeHTML(a.episodes)} عمل` : "اضغط لاكتشاف التفاصيل"}</div></div>
      </article>`).join("") : `<div class="empty"><div class="empty-icon">⌕</div><h3>ما لقيناش نتائج</h3><p>جرّب اسمًا آخر أو غيّر التصنيف.</p></div>`;
  }

  function openDetail(id) {
    const a = actors.find(x => String(x.id) === String(id));
    if (!a) return;
    $("detailContent").innerHTML = `
      <div class="detail-head">${imageMarkup(a,"detail-photo")}<div><span class="role">${escapeHTML(a.role || "شخصية")}</span><h2 id="detailName">${escapeHTML(a.name)}</h2><span class="status">${escapeHTML(a.status || "ضمن المكتبة")}</span></div></div>
      <div class="detail-grid">
        <div class="box"><h3>عدد الأعمال</h3><p>${escapeHTML(a.episodes || "غير محدد")}</p></div>
        <div class="box"><h3>تاريخ الميلاد</h3><p>${escapeHTML(a.birth_date || "غير محدد")}</p></div>
        <div class="box"><h3>البلد / المدينة</h3><p>${escapeHTML(a.city || "غير محدد")}</p></div>
        <div class="box"><h3>المجال</h3><p>${escapeHTML(a.role || "غير محدد")}</p></div>
        <div class="box full"><h3>نبذة</h3><p>${escapeHTML(a.bio || "لا توجد نبذة مضافة بعد.")}</p></div>
      </div>
      ${isAdmin ? `<div class="form-actions between detail-actions"><button class="danger" id="deleteActorBtn">حذف الشخصية</button><button class="primary" id="detailEditBtn">تعديل المعلومات</button></div>` : ""}`;
    $("detailModal").classList.remove("hidden");
    if (isAdmin) {
      $("detailEditBtn").onclick = () => { $("detailModal").classList.add("hidden"); openEditor(id); };
      $("deleteActorBtn").onclick = () => deleteActor(id);
    }
  }

  function openEditor(id=null) {
    const a = id ? actors.find(x => String(x.id) === String(id)) : null;
    $("actorForm").reset(); $("formError").textContent = ""; $("actorId").value = a?.id || "";
    $("actorModalTitle").textContent = a ? "تعديل الشخصية" : "إضافة شخصية";
    $("actorName").value = a?.name || ""; $("actorRole").value = a?.role || "ممثل";
    $("actorStatus").value = a?.status || ""; $("actorEpisodes").value = a?.episodes || "";
    $("actorBirth").value = a?.birth_date || ""; $("actorCity").value = a?.city || "";
    $("actorBio").value = a?.bio || ""; $("photoPreview").classList.add("hidden");
    previewUrl = a?.photo_url || "";
    $("actorModal").classList.remove("hidden");
  }

  async function saveActor(event) {
    event.preventDefault();
    const button = $("actorForm").querySelector('[type="submit"]');
    button.disabled = true; button.textContent = "جارٍ الحفظ...";
    $("formError").textContent = "";
    const id = $("actorId").value;
    const record = {name:$("actorName").value.trim(),role:$("actorRole").value,status:$("actorStatus").value.trim(),episodes:Number($("actorEpisodes").value)||0,birth_date:$("actorBirth").value.trim(),city:$("actorCity").value.trim(),bio:$("actorBio").value.trim()};
    try {
      const file = $("actorPhoto").files[0];
      if (file && db) {
        if (!file.type.startsWith("image/")) throw new Error("الملف لازم يكون صورة.");
        if (file.size > 5 * 1024 * 1024) throw new Error("حجم الصورة لازم ما يفوتش 5 ميغابايت.");
        const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`;
        const {data,error} = await db.storage.from(config.storageBucket || "actor-photos").upload(safeName,file,{upsert:false});
        if (error) throw error;
        const {data:publicData} = db.storage.from(config.storageBucket || "actor-photos").getPublicUrl(data.path);
        record.photo_url = publicData.publicUrl;
      } else if (file) throw new Error("خدمة الصور غير متصلة. تحقق من إعدادات Supabase.");
      else if (previewUrl) record.photo_url = previewUrl;

      if (db) {
        const result = id ? await db.from("maftoun_actors").update(record).eq("id",id) : await db.from("maftoun_actors").insert(record);
        if (result.error) throw result.error;
      } else {
        throw new Error("قاعدة البيانات غير متصلة؛ لم يتم حفظ أي تغيير.");
      }
      $("actorModal").classList.add("hidden"); await loadActors();
    } catch (error) {
      $("formError").textContent = error.message || "تعذّر الحفظ. تأكد من إعداد قاعدة البيانات.";
    } finally { button.disabled = false; button.textContent = "حفظ الشخصية"; }
  }

  async function deleteActor(id) {
    if (!confirm("متأكد بلي تحب تحذف هذي الشخصية؟")) return;
    if (db) {
      const {error} = await db.from("maftoun_actors").delete().eq("id",id);
      if (error) { alert(error.message); return; }
    } else {
      alert("قاعدة البيانات غير متصلة؛ لم يتم حذف أي شيء.");
      return;
    }
    $("detailModal").classList.add("hidden"); await loadActors();
  }

  async function refreshSession() {
    if (!db) return;
    const {data:{session}} = await db.auth.getSession();
    isAdmin = !!(session && session.user.email?.toLowerCase() === (config.adminEmail || "").toLowerCase());
    updateAdminUI();
    db.auth.onAuthStateChange((_event, sessionNow) => {
      isAdmin = !!(sessionNow && sessionNow.user.email?.toLowerCase() === (config.adminEmail || "").toLowerCase());
      updateAdminUI(); render();
    });
  }
  function updateAdminUI() {
    $("adminPanel").classList.toggle("hidden",!isAdmin);
    $("adminLoginBtn").classList.toggle("hidden",isAdmin);
    $("logoutBtn").classList.toggle("hidden",!isAdmin);
    render();
  }

  $("searchInput").addEventListener("input",render);
  $("filterChips").addEventListener("click",e => {
    const btn=e.target.closest("[data-filter]"); if(!btn)return;
    currentFilter=btn.dataset.filter;
    document.querySelectorAll(".chip").forEach(x=>x.classList.toggle("active",x===btn));
    render();
  });
  $("actorsGrid").addEventListener("click",e => {
    const edit=e.target.closest("[data-edit]");
    if(edit){e.stopPropagation();openEditor(edit.dataset.edit);return;}
    const card=e.target.closest("[data-id]"); if(card)openDetail(card.dataset.id);
  });
  $("actorsGrid").addEventListener("keydown",e => {if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-id]")){e.preventDefault();openDetail(e.target.dataset.id);}});
  $("addActorBtn").onclick=()=>openEditor();
  $("adminLoginBtn").onclick=()=>$("loginModal").classList.remove("hidden");
  $("logoutBtn").onclick=async()=>{if(db)await db.auth.signOut();isAdmin=false;updateAdminUI();};
  $("actorForm").addEventListener("submit",saveActor);
  $("loginForm").addEventListener("submit",async e=>{
    e.preventDefault();$("loginError").textContent="";
    if(!db){$("loginError").textContent="فعّل إعدادات Supabase أولاً.";return;}
    const email = $("loginEmail").value.trim().toLowerCase();
    const adminEmail = (config.adminEmail || "").trim().toLowerCase();
    if(!adminEmail || email !== adminEmail){
      $("loginError").textContent="هذا البريد غير مخوّل لإدارة موقع مفتون.";
      return;
    }
    const {error}=await db.auth.signInWithPassword({email,password:$("loginPassword").value});
    if(error)$("loginError").textContent=error.message;
    else $("loginModal").classList.add("hidden");
  });
  $("actorPhoto").addEventListener("change",async e=>{
    const file=e.target.files[0]; if(!file)return;
    $("photoPreview").src=URL.createObjectURL(file);$("photoPreview").classList.remove("hidden");
  });
  document.addEventListener("click",e=>{const close=e.target.closest("[data-close]");if(close)$(close.dataset.close).classList.add("hidden");if(e.target.classList.contains("modal"))e.target.classList.add("hidden");});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal").forEach(m=>m.classList.add("hidden"));});

  loadActors(); refreshSession();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();