const esc = (v = "") =>
  String(v ?? "").replace(
    /[&<>"']/g,
    m => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[m])
  );

const fmt = v =>
  v ? new Date(v).toLocaleString("fr-FR") : "—";

const errFr = e => {
  let m = String(e?.message || e || "Erreur inconnue");
  let low = m.toLowerCase();

  if (low.includes("invalid login credentials"))
    return "Adresse e-mail ou mot de passe incorrect.";

  if (low.includes("email not confirmed"))
    return "Confirme d'abord ton adresse e-mail.";

  if (low.includes("user already registered"))
    return "Cette adresse e-mail est déjà inscrite.";

  if (low.includes("email rate limit"))
    return "Trop d'e-mails ont été demandés. Réessaie un peu plus tard.";

  if (low.includes("password should be"))
    return "Le mot de passe ne respecte pas les exigences de sécurité.";

  if (low.includes("database error saving new user"))
    return "Impossible de créer le compte. Vérifie que l’invitation est encore valide et n’a pas déjà été utilisée.";

  if (low.includes("fetch"))
    return "Impossible de joindre le serveur. Vérifie ta connexion Internet.";

  return m;
};

const rb = r =>
  r === "admin"
    ? "red"
    : r === "organizer"
      ? "yellow"
      : r === "trainer"
        ? "purple"
        : "green";

const countdownValue = (start, end) => {
  const now = Date.now();
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : NaN;

  let target = s;
  let prefix = "Commence dans";

  if (Number.isFinite(s) && now >= s) {
    if (Number.isFinite(e) && now < e) {
      target = e;
      prefix = "Se termine dans";
    } else {
      return "Terminé";
    }
  }

  if (!Number.isFinite(target))
    return "Date indisponible";

  let sec = Math.max(0, Math.floor((target - now) / 1000));
  let d = Math.floor(sec / 86400);

  sec %= 86400;

  let h = Math.floor(sec / 3600);

  sec %= 3600;

  let m = Math.floor(sec / 60);
  let ss = sec % 60;

  return `${prefix} ${d ? d + " j " : ""}${String(h).padStart(2, "0")} h ${String(m).padStart(2, "0")} min ${String(ss).padStart(2, "0")} s`;
};

const safeHttpUrl = v => {
  try {
    let u = new URL(String(v || ""), location.href);

    return (
      u.protocol === "http:" ||
      u.protocol === "https:"
    )
      ? u.href
      : "";
  } catch {
    return "";
  }
};

const copyText = async text => {
  try {
    await navigator.clipboard.writeText(String(text || ""));
    return true;
  } catch {
    try {
      let t = document.createElement("textarea");

      t.value = String(text || "");
      t.style.position = "fixed";
      t.style.opacity = "0";

      document.body.appendChild(t);
      t.select();

      document.execCommand("copy");
      t.remove();

      return true;
    } catch {
      return false;
    }
  }
};

const csvSafe = v => {
  let t = String(v ?? "");

  if (/^[=+\-@]/.test(t))
    t = "'" + t;

  return `"${t.replaceAll('"', '""')}"`;
};

const empty = t =>
  `<div class="empty">${esc(t)}</div>`;

const raw = html =>
  ({
    __raw: true,
    html
  });

const withTimeout = (
  promise,
  ms,
  label = "Opération"
) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              `${label} : délai dépassé (${ms}ms). Le serveur ne répond pas.`
            )
          ),
        ms
      )
    )
  ]);

const cell = x =>
  x &&
  typeof x === "object" &&
  x.__raw === true
    ? x.html
    : esc(x);

const table = (title, heads, rows) =>
  `<div class="card tablewrap mt">
    <h2>${esc(title)}</h2>
    <table>
      <thead>
        <tr>
          ${heads.map(x => `<th>${esc(x)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${
          rows.length
            ? rows
                .map(
                  r =>
                    `<tr>${r
                      .map(x => `<td>${cell(x)}</td>`)
                      .join("")}</tr>`
                )
                .join("")
            : `<tr><td colspan="${heads.length}">Aucune donnée.</td></tr>`
        }
      </tbody>
    </table>
  </div>`;

export {
  esc,
  fmt,
  errFr,
  rb,
  countdownValue,
  safeHttpUrl,
  copyText,
  csvSafe,
  empty,
  raw,
  cell,
  table,
  withTimeout
};