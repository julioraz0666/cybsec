/*
=====================================================
FILET DE SÉCURITÉ AU DÉMARRAGE
=====================================================

Ce script n'est PAS un module (contrairement à app.js).
Il s'exécute donc même si app.js (ou l'un des ~25
fichiers qu'il importe) échoue silencieusement à charger
ou lève une erreur pendant son évaluation — un cas que
les try/catch internes à app.js ne peuvent pas intercepter,
puisqu'ils font partie du code qui n'a jamais pu s'exécuter.

Deux filets :
1. Toute erreur JS non interceptée ou promesse rejetée
   non gérée est affichée directement à l'écran.
2. Si après 12 secondes l'application n'a toujours rien
   affiché d'autre que l'écran de chargement initial,
   un message de diagnostic apparaît.
*/

(function () {

  var shown = false;

  function renderError(title, details) {

    if (shown) {
      return;
    }

    shown = true;

    var el = document.getElementById("app");

    if (!el) {
      return;
    }

    var safe = function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
        return (
          {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
          }[m]
        );
      });
    };

    el.innerHTML =
      '<div class="boot" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:30px;">' +
      '<div class="card" style="max-width:720px;width:100%;">' +
      '<span class="badge red">ERREUR DÉTECTÉE (filet de sécurité)</span>' +
      "<h1>Impossible de démarrer CYBSEC</h1>" +
      "<p>" + safe(title) + "</p>" +
      (details
        ? '<pre style="white-space:pre-wrap;word-break:break-word;font-size:12px;line-height:1.5;opacity:.8;">' +
          safe(details) +
          "</pre>"
        : "") +
      '<button class="btn primary" onclick="location.reload()">Recharger</button>' +
      "</div></div>";
  }

  var filesToCheck = [
    "./js/app.js",
    "./js/core/config.js",
    "./js/core/state.js",
    "./js/core/supabase.js",
    "./js/core/utils.js",
    "./js/core/navigation.js",
    "./js/core/router.js",
    "./js/pages/public.js",
    "./js/auth/auth.js",
    "./js/auth/screens.js",
    "./js/auth/session.js",
    "./js/components/layout.js",
    "./js/components/branding.js",
    "./js/components/invitations.js",
    "./js/ai/assistant.js",
    "./js/pages/dashboard.js",
    "./js/pages/courses.js",
    "./js/pages/training.js",
    "./js/pages/teams.js",
    "./js/pages/ctf.js",
    "./js/pages/archives.js",
    "./js/pages/calendar.js",
    "./js/pages/leaderboard.js",
    "./js/pages/writeups.js",
    "./js/pages/announcements.js",
    "./js/pages/statistics.js",
    "./js/pages/profile.js",
    "./js/pages/notifications.js",
    "./js/admin/trainer.js",
    "./js/admin/organizer.js",
    "./js/admin/admin.js"
  ];

  Promise.all(
    filesToCheck.map(function (path) {

      return fetch(path)
        .then(function (res) {
          return {
            path: path,
            ok: res.ok,
            status: res.status
          };
        })
        .catch(function (err) {
          return {
            path: path,
            ok: false,
            status: "réseau (" + err.message + ")"
          };
        });

    })
  ).then(function (results) {

    var failed = results.filter(function (r) {
      return !r.ok;
    });

    if (failed.length) {

      console.error(
        "[CYBSEC][boot-guard] Fichiers introuvables ou en échec :",
        failed
      );

      renderError(
        failed.length +
          " fichier(s) essentiel(s) n'ont pas pu être chargés.",
        failed
          .map(function (f) {
            return f.path + "  →  " + f.status;
          })
          .join("\n") +
          "\n\nVérifie que ces fichiers existent bien à cet emplacement " +
          "exact (attention aux majuscules/minuscules) par rapport à index.html."
      );

    } else {

      console.log(
        "[CYBSEC][boot-guard] Vérification préalable : tous les fichiers JS répondent (200/304)."
      );

    }

  });


  window.addEventListener(
    "error",
    function (event) {

      /*
       * Erreur de CHARGEMENT DE RESSOURCE
       * (script/style introuvable, bloqué, etc.) :
       * ce type d'événement ne possède pas
       * event.message/.error, mais event.target
       * pointe vers l'élément en échec.
       */
      var target = event.target;

      if (
        target &&
        target !== window &&
        (target.tagName === "SCRIPT" ||
          target.tagName === "LINK")
      ) {

        var url =
          target.src ||
          target.href ||
          "(URL inconnue)";

        console.error(
          "[CYBSEC][boot-guard] Échec de chargement d'une ressource :",
          url,
          target
        );

        renderError(
          "Un fichier essentiel n'a pas pu être chargé.",
          "Fichier concerné : " + url +
          "\n\nOuvre l'onglet Réseau (F12) et cherche cette URL : " +
          "regarde son code (404 = fichier introuvable/mauvais chemin, " +
          "(blocked) = bloqué par une extension ou la politique de sécurité)."
        );

        return;
      }

      console.error(
        "[CYBSEC][boot-guard] Erreur globale interceptée :",
        event.error || event.message,
        event
      );

      renderError(
        "Une erreur JavaScript a interrompu le chargement.",
        (event.filename ? "Fichier : " + event.filename + "\n" : "") +
          (event.lineno ? "Ligne : " + event.lineno + "\n" : "") +
          "Message : " + (event.message || (event.error && event.error.message) || "inconnu") +
          (event.error && event.error.stack ? "\n\nStack :\n" + event.error.stack : "")
      );

    },
    true
  );

  window.addEventListener("unhandledrejection", function (event) {

    var reason = event.reason;

    console.error(
      "[CYBSEC][boot-guard] Promesse rejetée non gérée :",
      reason
    );

    renderError(
      "Une opération asynchrone a échoué sans être gérée.",
      "Message : " +
        (reason && reason.message ? reason.message : String(reason)) +
        (reason && reason.stack ? "\n\nStack :\n" + reason.stack : "")
    );

  });

  setTimeout(function () {

    if (shown) {
      return;
    }

    var el = document.getElementById("app");

    var stillOnInitialBoot =
      el &&
      el.querySelector(".boot") &&
      !el.querySelector(".layout") &&
      !el.querySelector(".public-shell") &&
      !el.querySelector(".auth-card");

    if (stillOnInitialBoot) {

      console.error(
        "[CYBSEC][boot-guard] Après 12 secondes, aucune interface n'a été affichée et aucune erreur n'a été détectée. " +
        "app.js n'a probablement même pas commencé à s'exécuter (erreur de chargement de module, chemin de fichier incorrect, ou config.js manquant)."
      );

      renderError(
        "Le chargement n'a jamais démarré (aucune erreur détectée après 12s).",
        "Causes possibles :\n" +
        "- js/app.js (ou un de ses modules) n'a pas pu être chargé : vérifie l'onglet Réseau pour une requête en échec (404) vers un fichier .js.\n" +
        "- config.js n'est pas chargé avant app.js, ou window.CYBERCLUB_CONFIG est vide.\n" +
        "- Une extension navigateur (bloqueur de script/pub) bloque un des scripts.\n\n" +
        "Ouvre la Console (F12) : si aucune ligne [CYBSEC] n'apparaît du tout, le problème est bien au chargement des fichiers, pas dans la logique de l'application."
      );

    }

  }, 12000);

})();
