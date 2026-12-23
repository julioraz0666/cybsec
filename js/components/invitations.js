import { state } from "../core/state.js";
import {
  fmt,
  safeHttpUrl
} from "../core/utils.js";

const normalizeInvite = value =>
  String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

const inviteFromUrl = () => {
  const q = new URLSearchParams(location.search);

  let value =
    q.get("invite") ||
    q.get("code") ||
    q.get("member_code") ||
    "";

  if (!value && location.hash) {
    const hash =
      location.hash.replace(/^#/, "");

    if (hash.includes("=")) {
      const hp =
        new URLSearchParams(hash);

      value =
        hp.get("invite") ||
        hp.get("code") ||
        hp.get("member_code") ||
        "";
    }
  }

  return normalizeInvite(value);
};

const currentInvite = () => {
  const fromUrl = inviteFromUrl();

  if (fromUrl) {
    sessionStorage.setItem(
      "invite",
      fromUrl
    );

    return fromUrl;
  }

  return normalizeInvite(
    sessionStorage.getItem("invite") || ""
  );
};

const invitationBaseUrl = appBaseUrl => {
  const url = safeHttpUrl(
    state.appState.invitation_base_url || ""
  );

  if (!url) {
    return appBaseUrl();
  }

  return url.endsWith("/")
    ? url
    : url + "/";
};

const inviteLink = (
  code,
  appBaseUrl
) => {
  try {
    const url = new URL(
      invitationBaseUrl(appBaseUrl)
    );

    url.searchParams.set(
      "invite",
      String(code || "")
        .trim()
        .toUpperCase()
    );

    return url.toString();

  } catch {
    return `${appBaseUrl()}?invite=${encodeURIComponent(
      String(code || "")
        .trim()
        .toUpperCase()
    )}`;
  }
};

const inviteReasonLabels = {
  INVALID: "Invitation invalide.",
  USED: "Cette invitation a déjà été utilisée.",
  EXPIRED: "Cette invitation a expiré.",
  REVOKED: "Cette invitation a été révoquée.",
  REGISTRATIONS_CLOSED:
    "Les inscriptions sont actuellement fermées.",
  RATE_LIMITED:
    "Trop de vérifications. Réessaie dans une minute."
};

const inviteReasonLabel = value =>
  inviteReasonLabels[value] ||
  "Invitation indisponible.";

const inviteStatusLabels = {
  AVAILABLE: "Disponible",
  USED: "Utilisée",
  EXPIRED: "Expirée",
  REVOKED: "Révoquée"
};

const inviteStatusLabel = value =>
  inviteStatusLabels[value] ||
  value ||
  "—";

const inviteBadgeClass = value =>
  value === "AVAILABLE"
    ? "green"
    : value === "USED"
      ? "cyan"
      : value === "EXPIRED"
        ? "yellow"
        : "red";

const renderInviteQR = (
  node,
  code,
  appBaseUrl
) => {
  if (!node) return;

  node.innerHTML = "";

  if (!code) return;

  const link =
    inviteLink(code, appBaseUrl);

  const intro =
    document.createElement("p");

  intro.className = "muted";

  intro.textContent =
    "Scanne ce QR code : il ouvre directement la page d’inscription avec le code de 5 caractères.";

  node.appendChild(intro);

  if (window.QRCode) {
    const box =
      document.createElement("div");

    box.className = "qrbox";

    node.appendChild(box);

    new QRCode(box, {
      text: link,
      width: 210,
      height: 210,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel:
        QRCode.CorrectLevel.M
    });
  }

  const p =
    document.createElement("p");

  p.className =
    "muted smallbreak";

  const a =
    document.createElement("a");

  a.href = link;
  a.target = "_blank";
  a.rel =
    "noopener noreferrer";
  a.textContent = link;

  p.appendChild(a);
  node.appendChild(p);
};

const downloadInviteQR = node => {
  const canvas =
    node?.querySelector("canvas");

  const img =
    node?.querySelector("img");

  const href =
    canvas?.toDataURL("image/png") ||
    img?.src;

  if (!href) {
    return;
  }

  const a =
    document.createElement("a");

  a.href = href;
  a.download =
    "invitation-cyber-club.png";

  a.click();
};

const showInvitationModal = (
  inv,
  appBaseUrl,
  toast
) => {
  const dialog =
    document.createElement("div");

  dialog.className = "modalbg";

  dialog.innerHTML = `
    <div class="modal">

      <div class="modal-head">
        <div>
          <h2>Invitation à usage unique</h2>

          <p class="muted">
            QR code valable pour une seule création de compte
          </p>
        </div>

        <button id="invClose">
          ×
        </button>
      </div>

      <div class="notice mt">
        <strong>Une seule utilisation</strong>

        <p>
          Partage ce QR code avec un seul futur membre.
          Dès qu’un compte est créé avec cette invitation,
          le QR et son code deviennent définitivement
          inutilisables.
        </p>

        <p>
          Expiration :
          <strong>
            ${fmt(inv.expires_at)}
          </strong>
        </p>
      </div>

      <div
        id="uniqueInviteQR"
        class="center-qr"
      ></div>

      <div class="card mt">

        <small class="muted">
          Code de secours
        </small>

        <div class="invite-code-line">
          <code>
            ${String(inv.code || "")}
          </code>
        </div>

      </div>

      <div class="actions mt">

        <a
          class="btn primary"
          id="invOpenLink"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ouvrir le lien
        </a>

        <button
          class="btn secondary"
          id="invCopyLink"
        >
          Copier le lien
        </button>

        <button
          class="btn ghost"
          id="invCopyCode"
        >
          Copier le code
        </button>

        <button
          class="btn ghost"
          id="invDownload"
        >
          Télécharger le QR
        </button>

      </div>

    </div>
  `;

  document.body.appendChild(dialog);

  const qr =
    dialog.querySelector(
      "#uniqueInviteQR"
    );

  renderInviteQR(
    qr,
    inv.code,
    appBaseUrl
  );

  const link =
    inviteLink(
      inv.code,
      appBaseUrl
    );

  dialog.querySelector(
    "#invOpenLink"
  ).href = link;

  dialog.querySelector(
    "#invClose"
  ).onclick = () =>
    dialog.remove();

  dialog.onclick = event => {
    if (event.target === dialog) {
      dialog.remove();
    }
  };

  dialog.querySelector(
    "#invCopyLink"
  ).onclick = async () => {
    try {
      await navigator.clipboard.writeText(
        link
      );

      toast(
        "Lien d’invitation copié"
      );

    } catch {
      toast(
        "Impossible de copier le lien."
      );
    }
  };

  dialog.querySelector(
    "#invCopyCode"
  ).onclick = async () => {
    try {
      await navigator.clipboard.writeText(
        String(inv.code || "")
      );

      toast(
        "Code d’invitation copié"
      );

    } catch {
      toast(
        "Impossible de copier le code."
      );
    }
  };

  dialog.querySelector(
    "#invDownload"
  ).onclick = () =>
    downloadInviteQR(qr);
};

export {
  normalizeInvite,
  inviteFromUrl,
  currentInvite,
  invitationBaseUrl,
  inviteLink,
  inviteReasonLabel,
  inviteStatusLabel,
  inviteBadgeClass,
  renderInviteQR,
  downloadInviteQR,
  showInvitationModal
};