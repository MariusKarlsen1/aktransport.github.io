document.addEventListener("DOMContentLoaded", function () {
  var header = document.getElementById("site-header");
  var toggle = document.getElementById("nav-toggle");
  var form = document.getElementById("pris");
  var type = document.getElementById("type");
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
    a.addEventListener("click", function () { type.value = a.dataset.type; });
  });

  // Forespørselen sendes til portalen, som sender den videre til e-posten vår.
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (button.disabled) return;
    error.hidden = true;
    button.disabled = true;
    button.textContent = "Sender …";
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 45000);
    fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), signal: stop.signal })
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); })
      .then(function (r) {
        if (r.status === 200 && r.d.ok) {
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
