document.addEventListener("DOMContentLoaded", function () {
  var header = document.getElementById("site-header");
  var toggle = document.getElementById("nav-toggle");
  var form = document.getElementById("pris");

  var sent = document.getElementById("sendt");
  var error = document.getElementById("feil");
  var button = document.getElementById("send");

  function menu(open) {
    header.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Lukk" : "Meny";
  }
  toggle.addEventListener("click", function () { menu(!header.classList.contains("open")); });
  document.querySelectorAll(".main-nav a").forEach(function (a) {
    a.addEventListener("click", function () { menu(false); });
  });

  // Trykk på en tjeneste velger den i prisskjemaet.
  document.querySelectorAll("[data-type]").forEach(function (a) {
    a.addEventListener("click", function () {
      reset();
      form.elements.type.value = a.dataset.type;
      if (matchMedia("(min-width: 641px)").matches) form.elements.fra.focus({ preventScroll: true });
    });
  });

  // Etter en sendt forespørsel skal «Få pris» vise et skjema igjen, ikke kvitteringen.
  function reset() {
    if (!form.hidden) return;
    sent.hidden = true;
    form.hidden = false;
  }
  document.querySelectorAll('a[href="#pris"]').forEach(function (a) { a.addEventListener("click", reset); });
  document.getElementById("ny").addEventListener("click", function () {
    reset();
    form.elements.fra.focus();
  });

  // Snarveiene nederst på mobil er i veien mens skjemaet fylles ut.
  if ("IntersectionObserver" in window) {
    var visible = {};
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (x) { visible[x.target.id] = x.isIntersecting; });
      document.getElementById("snarveier").classList.toggle("away", !!(visible.pris || visible.sendt));
    }, { rootMargin: "0px 0px -35% 0px" });
    watch.observe(form);
    watch.observe(sent);
  }

  // Feil vises på norsk rett under feltet det gjelder.
  form.noValidate = true;
  var missing = { fra: "Skriv hvor godset skal hentes.", til: "Skriv hvor godset skal leveres.", gods: "Skriv kort hva som skal fraktes.", navn: "Skriv navnet ditt eller firmaet.", kontakt: "Skriv telefonnummer eller e-post." };
  function check(name) {
    var field = form.elements[name], value = field.value.trim(), text = value ? "" : missing[name];
    if (name === "kontakt" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.replace(/\D/g, "").length < 8) text = "Sjekk nummeret eller e-postadressen.";
    var note = document.getElementById(name + "-feil");
    if (!text) {
      if (note) note.remove();
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
      return true;
    }
    if (!note) {
      note = document.createElement("p");
      note.id = name + "-feil";
      note.className = "field-error";
      field.after(note);
    }
    note.textContent = text;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", note.id);
    return false;
  }
  Object.keys(missing).forEach(function (name) {
    form.elements[name].addEventListener("input", function () { if (this.hasAttribute("aria-invalid")) check(name); });
  });

  // Forespørselen sendes til portalen, som sender den videre til e-posten vår.
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (button.disabled) return;
    error.hidden = true;
    var wrong = Object.keys(missing).filter(function (name) { return !check(name); });
    if (wrong.length) { form.elements[wrong[0]].focus(); return; }
    button.disabled = true;
    button.textContent = "Sender …";
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 45000);
    fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), signal: stop.signal })
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); })
      .then(function (r) {
        if (r.status === 200 && r.d.ok) {
          var f = form.elements;
          document.getElementById("kvittering").textContent = "Vi svarer med en pris på " + f.fra.value.trim() + " – " + f.til.value.trim() + " til " + f.kontakt.value.trim() + ".";
          f.gods.value = f.fra.value = f.til.value = f.naar.value = "";
          form.hidden = true;
          sent.hidden = false;
          sent.focus();
        } else {
          fail(r.status === 400 ? r.d.feil : "");
        }
      })
      .catch(function () { fail(""); })
      .finally(function () {
        clearTimeout(timer);
        button.disabled = false;
        button.textContent = "Send forespørsel";
      });
  });

  // Uten melding gikk ikke sendingen. Da kan kunden ringe, eller sende samme tekst fra sin egen e-post.
  function fail(message) {
    error.textContent = message || "Forespørselen ble ikke sendt. Ring 902 34 393, eller ";
    if (!message) {
      var f = form.elements;
      var text = ["Gjelder: " + f.type.value, "Hentes: " + f.fra.value, "Leveres: " + f.til.value, "Når: " + f.naar.value, "Gods: " + f.gods.value, "Navn: " + f.navn.value, "Kontakt: " + f.kontakt.value].join("\r\n");
      var a = document.createElement("a");
      a.href = "mailto:post@aktransport.no?subject=" + encodeURIComponent("Prisforespørsel") + "&body=" + encodeURIComponent(text);
      a.textContent = "send den som vanlig e-post";
      error.append(a, ".");
    }
    error.hidden = false;
  }

  document.getElementById("year").textContent = "© " + new Date().getFullYear();
});
