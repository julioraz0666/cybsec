import { state } from "../core/state.js";
import {
  esc,
  fmt,
  errFr,
  csvSafe,
  safeHttpUrl,
  table
} from "../core/utils.js";

import {
  inviteLink,
  showInvitationModal,
  inviteBadgeClass,
  inviteStatusLabel
} from "../components/invitations.js";


const roles = {
  member: "MEMBRE",
  trainer: "FORMATEUR",
  organizer: "ORGANISATEUR CTF",
  admin: "ADMIN"
};


const statusLabels = {
  ACTIVE: "ACTIF",
  PENDING: "EN ATTENTE",
  SUSPENDED: "SUSPENDU",
  REJECTED: "REFUSÉ"
};


const statusLabel = value =>
  statusLabels[value] ||
  value ||
  "—";


const categoryLabels = {
  Crypto: "Cryptographie",
  Web: "Web",
  Forensics: "Analyse forensique",
  Steganography: "Stéganographie",
  OSINT: "OSINT",
  Reverse: "Rétro-ingénierie",
  Pwn: "Exploitation binaire",
  Misc: "Divers"
};


const categoryLabel = value =>
  categoryLabels[value] ||
  value ||
  "—";


const createAdminPage = ({
  go,
  toast,
  refreshMe,
  refreshShell
}) => {

  /*
   * =====================================================
   * TELECHARGEMENT LOCAL
   * =====================================================
   */

  const download = (
    filename,
    content,
    type
  ) => {

    const blob =
      new Blob(
        [content],
        { type }
      );

    const url =
      URL.createObjectURL(
        blob
      );

    const link =
      document.createElement(
        "a"
      );

    link.href = url;
    link.download = filename;

    document.body.appendChild(
      link
    );

    link.click();

    link.remove();

    setTimeout(
      () =>
        URL.revokeObjectURL(
          url
        ),
      1000
    );
  };


  /*
   * =====================================================
   * EXPORT CSV
   * =====================================================
   */

  const exportCsv = (
    filename,
    columns,
    rows
  ) => {

    const content = [

      columns
        .map(csvSafe)
        .join(","),

      ...rows.map(
        row =>
          columns
            .map(
              column =>
                csvSafe(
                  row[column]
                )
            )
            .join(",")
      )

    ].join("\n");

    download(
      filename,
      content,
      "text/csv;charset=utf-8"
    );
  };


  /*
   * =====================================================
   * PAGE ADMIN
   * =====================================================
   */

  const admin =
    async container => {

      const sb =
        state.sb;

      if (!sb) {
        throw new Error(
          "Client Supabase non initialisé."
        );
      }


      const [
        dashboardResult,
        usersResult,
        invitationsResult
      ] =
        await Promise.all([

          sb.rpc(
            "get_admin_dashboard"
          ),

          sb
            .from("profiles")
            .select("*")
            .order(
              "created_at",
              {
                ascending: false
              }
            ),

          sb.rpc(
            "admin_get_invitations"
          )

        ]);


      if (
        dashboardResult.error
      ) {
        throw dashboardResult.error;
      }

      if (
        usersResult.error
      ) {
        throw usersResult.error;
      }

      if (
        invitationsResult.error
      ) {
        throw invitationsResult.error;
      }


      const dashboard =
        dashboardResult.data ||
        {};

      const users =
        usersResult.data ||
        [];

      const invitations =
        invitationsResult.data ||
        [];


      const settings =
        dashboard.settings ||
        state.appState ||
        {};


      const categories =
        dashboard.categories ||
        [];


      const auditPageSize = 10;
      let auditPage = 0;

      const audit =
        dashboard.audit ||
        [];

      const truncate = (
        value,
        max = 120
      ) => {
        const text =
          String(
            value ?? ""
          );

        return text.length > max
          ? text.slice(0, max - 1) + "…"
          : text;
      };

      const auditTotalPages =
        Math.max(
          1,
          Math.ceil(
            audit.length /
              auditPageSize
          )
        );

      const auditStart =
        Math.min(
          auditPage * auditPageSize,
          audit.length
        );

      const auditVisible =
        audit.slice(
          auditStart,
          auditStart + auditPageSize
        );

      const counts =
        dashboard.counts ||
        {};


      const maxSolves =
        Math.max(
          1,
          ...categories.map(
            item =>
              Number(
                item.solves || 0
              )
          )
        );


      const availableInvitations =
        invitations.filter(
          item =>
            item.status ===
            "AVAILABLE"
        ).length;


      container.innerHTML = `

        <!-- =========================================
             HEADER
             ========================================= -->

        <section class="hero">

          <span class="badge red">
            ADMINISTRATION
          </span>

          <h1>
            Administration
          </h1>

          <p>
            Gestion globale de la plateforme,
            des membres et de la configuration
            du club.
          </p>

        </section>


        <!-- =========================================
             STATISTIQUES
             ========================================= -->

        <div class="grid cols4">

          <div class="card">
            <span class="muted">
              UTILISATEURS
            </span>

            <strong class="stat-value">
              ${Number(
                counts.users || 0
              )}
            </strong>
          </div>


          <div class="card">
            <span class="muted">
              ACTIFS
            </span>

            <strong class="stat-value">
              ${Number(
                counts.active || 0
              )}
            </strong>
          </div>


          <div class="card">
            <span class="muted">
              RÉSOLUTIONS
            </span>

            <strong class="stat-value">
              ${Number(
                counts.solves || 0
              )}
            </strong>
          </div>


          <div class="card">
            <span class="muted">
              TENTATIVES
            </span>

            <strong class="stat-value">
              ${Number(
                counts.attempts || 0
              )}
            </strong>
          </div>

        </div>


        <!-- =========================================
             CATEGORIES + ACCES
             ========================================= -->

        <div class="grid cols2 mt">

          <div class="card">

            <span class="muted">
              ACTIVITÉ
            </span>

            <h2>
              Catégories
            </h2>

            ${
              categories.length
                ? categories
                    .map(
                      item => {

                        const solves =
                          Number(
                            item.solves ||
                            0
                          );

                        const width =
                          Math.max(
                            0,
                            Math.min(
                              100,
                              solves *
                              100 /
                              maxSolves
                            )
                          );

                        return `
                          <div
                            class="bar-row"
                          >

                            <span>
                              ${esc(
                                categoryLabel(
                                  item.category
                                )
                              )}
                            </span>

                            <div
                              class="bar"
                            >
                              <span
                                style="width:${width}%"
                              ></span>
                            </div>

                            <strong>
                              ${solves}
                            </strong>

                          </div>
                        `;
                      }
                    )
                    .join("")
                : `
                    <div class="empty">
                      Aucune donnée.
                    </div>
                  `
            }

          </div>


          <form
            id="accessForm"
            class="card form"
          >

            <span class="muted">
              ACCÈS
            </span>

            <h2>
              Accès à la plateforme
            </h2>

            <p class="muted">
              Les inscriptions utilisent
              les invitations individuelles
              à usage unique.
            </p>


            <label>

              <input
                class="inlinecheck"
                name="registrations"
                type="checkbox"
                ${
                  settings.registrations_open
                    ? "checked"
                    : ""
                }
              >

              Autoriser les nouvelles
              inscriptions

            </label>


            <label>

              <input
                class="inlinecheck"
                name="maintenance"
                type="checkbox"
                ${
                  settings.maintenance
                    ? "checked"
                    : ""
                }
              >

              Mode maintenance

            </label>


            <button
              class="btn secondary"
              type="submit"
            >
              Enregistrer
            </button>


            <div
              class="actions"
            >

              <button
                type="button"
                class="btn ghost"
                id="exportUsers"
              >
                Exporter les membres
              </button>


              <button
                type="button"
                class="btn ghost"
                id="backupData"
              >
                Sauvegarde JSON
              </button>

            </div>

          </form>

        </div>


        <!-- =========================================
             INVITATIONS
             ========================================= -->

        <div class="card mt">

          <div class="between">

            <div>

              <span class="muted">
                ACCÈS MEMBRES
              </span>

              <h2>
                Invitations à usage unique
              </h2>

              <p class="muted">
                Chaque invitation peut être
                utilisée une seule fois.
              </p>

            </div>


            <span class="badge green">
              ${availableInvitations}
              disponible(s)
            </span>

          </div>


          <form
            id="invitationForm"
            class="form mt"
          >

            <div class="grid cols2">

              <div>

                <label>
                  Validité
                </label>

                <select
                  name="valid_days"
                >

                  <option value="1">
                    1 jour
                  </option>

                  <option value="3">
                    3 jours
                  </option>

                  <option
                    value="7"
                    selected
                  >
                    7 jours
                  </option>

                  <option value="14">
                    14 jours
                  </option>

                  <option value="30">
                    30 jours
                  </option>

                </select>

              </div>


              <div class="notice">

                <strong>
                  Usage unique
                </strong>

                <p>
                  La première création de
                  compte consomme définitivement
                  l'invitation.
                </p>

              </div>

            </div>


            <button
              class="btn primary"
              type="submit"
            >
              Créer un QR d'invitation
            </button>

          </form>


          <div
            class="tablewrap mt"
          >

            <table>

              <thead>

                <tr>
                  <th>Code</th>
                  <th>Créée le</th>
                  <th>Statut</th>
                  <th>Expiration</th>
                  <th>Utilisée le</th>
                  <th>Actions</th>
                </tr>

              </thead>

              <tbody>

                ${
                  invitations.length
                    ? invitations
                        .map(
                          invitation => `
                            <tr>

                              <td>
                                <code>
                                  ${esc(
                                    invitation.code ||
                                    ""
                                  )}
                                </code>
                              </td>

                              <td>
                                ${esc(
                                  fmt(
                                    invitation.created_at
                                  )
                                )}
                              </td>

                              <td>

                                <span
                                  class="badge ${inviteBadgeClass(
                                    invitation.status
                                  )}"
                                >
                                  ${esc(
                                    inviteStatusLabel(
                                      invitation.status
                                    )
                                  )}
                                </span>

                              </td>

                              <td>
                                ${esc(
                                  fmt(
                                    invitation.expires_at
                                  )
                                )}
                              </td>

                              <td>
                                ${
                                  invitation.used_at
                                    ? esc(
                                        fmt(
                                          invitation.used_at
                                        )
                                      )
                                    : "—"
                                }
                              </td>

                              <td>

                                <div
                                  class="actions"
                                >

                                  ${
                                    invitation.status ===
                                    "AVAILABLE"
                                      ? `
                                        <button
                                          class="btn ghost"
                                          data-inv-qr="${esc(
                                            invitation.id
                                          )}"
                                        >
                                          QR
                                        </button>

                                        <button
                                          class="btn ghost"
                                          data-inv-link="${esc(
                                            invitation.id
                                          )}"
                                        >
                                          Lien
                                        </button>

                                        <button
                                          class="btn danger"
                                          data-inv-revoke="${esc(
                                            invitation.id
                                          )}"
                                        >
                                          Révoquer
                                        </button>
                                      `
                                      : `
                                        <button
                                          class="btn ghost"
                                          data-inv-details="${esc(
                                            invitation.id
                                          )}"
                                        >
                                          Détails
                                        </button>
                                      `
                                  }

                                </div>

                              </td>

                            </tr>
                          `
                        )
                        .join("")
                    : `
                        <tr>
                          <td colspan="6">
                            Aucune invitation créée.
                          </td>
                        </tr>
                      `
                }

              </tbody>

            </table>

          </div>

        </div>


        <!-- =========================================
             IDENTITE DU CLUB
             ========================================= -->

        <form
          id="brandingForm"
          class="card form mt"
        >

          <span class="muted">
            IDENTITÉ
          </span>

          <h2>
            Identité et réglages du club
          </h2>


          <label>
            Nom du club

            <input
              name="club_name"
              maxlength="80"
              value="${esc(
                settings.club_name ||
                state.appState.club_name ||
                ""
              )}"
              required
            >

          </label>


          <label>
            Sous-titre

            <input
              name="tagline"
              maxlength="120"
              value="${esc(
                settings.club_tagline ||
                state.appState.club_tagline ||
                ""
              )}"
            >

          </label>


          <label>
            Description

            <textarea
              name="description"
              maxlength="300"
              rows="4"
            >${esc(
              settings.club_description ||
              state.appState.club_description ||
              ""
            )}</textarea>

          </label>


          <label>
            URL publique des invitations

            <input
              name="invitation_base_url"
              type="url"
              maxlength="300"
              value="${esc(
                settings.invitation_base_url ||
                state.appState.invitation_base_url ||
                ""
              )}"
              required
            >

          </label>


          <label>
            Format des flags

            <input
              name="flag_format"
              maxlength="64"
              value="${esc(
                settings.flag_format ||
                state.appState.flag_format ||
                "CYBERCLUB{...}"
              )}"
              required
            >

          </label>


          <small class="muted">
            Exemple :
            CYBERCLUB{...}
          </small>


          <label>
            Logo
            <small class="muted">
              JPG, PNG ou WEBP — 5 Mo maximum
            </small>
          </label>

          <input
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          >


          <button
            class="btn primary"
            type="submit"
          >
            Enregistrer les réglages
          </button>

        </form>


        <!-- =========================================
             IA
             ========================================= -->

        <form
          id="aiForm"
          class="card form mt"
        >

          <span class="muted">
            INTELLIGENCE ARTIFICIELLE
          </span>

          <h2>
            Assistant IA
          </h2>


          <label>

            <input
              class="inlinecheck"
              name="enabled"
              type="checkbox"
              ${
                settings.ai_enabled
                  ? "checked"
                  : ""
              }
            >

            Activer l'assistant IA

          </label>


          <label>
            Comportement pendant un CTF ouvert

            <select
              name="ctf_mode"
            >

              <option
                value="disabled"
                ${
                  settings.ai_ctf_mode ===
                  "disabled"
                    ? "selected"
                    : ""
                }
              >
                Désactivé
              </option>

              <option
                value="general_only"
                ${
                  !settings.ai_ctf_mode ||
                  settings.ai_ctf_mode ===
                  "general_only"
                    ? "selected"
                    : ""
                }
              >
                Questions générales uniquement
              </option>

              <option
                value="hints"
                ${
                  settings.ai_ctf_mode ===
                  "hints"
                    ? "selected"
                    : ""
                }
              >
                Indices pédagogiques autorisés
              </option>

            </select>

          </label>


          <small class="muted">
            La clé API IA doit rester dans
            les secrets Supabase et ne doit
            jamais être placée dans le navigateur.
          </small>


          <button
            class="btn secondary"
            type="submit"
          >
            Enregistrer les réglages IA
          </button>

        </form>


        <!-- =========================================
             ANNONCE
             ========================================= -->

        <form
          id="announcementForm"
          class="card form mt"
        >

          <span class="muted">
            COMMUNICATION
          </span>

          <h2>
            Nouvelle annonce
          </h2>


          <label>
            Titre

            <input
              name="title"
              maxlength="150"
              required
            >

          </label>


          <label>
            Contenu

            <textarea
              name="body"
              maxlength="5000"
              rows="6"
              required
            ></textarea>

          </label>


          <label>

            <input
              class="inlinecheck"
              name="pinned"
              type="checkbox"
            >

            Épingler l'annonce

          </label>


          <button
            class="btn primary"
            type="submit"
          >
            Publier
          </button>

        </form>


        <!-- =========================================
             MEMBRES
             ========================================= -->

        <div
          class="card tablewrap mt"
        >

          <span class="muted">
            UTILISATEURS
          </span>

          <h2>
            Membres
          </h2>


          <table>

            <thead>

              <tr>
                <th>Membre</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>

            </thead>


            <tbody>

              ${
                users.length
                  ? users
                      .map(
                        user => `

                          <tr>

                            <td>

                              ${esc(
                                user.name ||
                                user.display_name ||
                                "—"
                              )}

                              <br>

                              <small>
                                ${esc(
                                  user.email ||
                                  ""
                                )}
                              </small>

                              <br>

                              <small
                                class="muted"
                              >
                                @${esc(
                                  user.username ||
                                  ""
                                )}
                              </small>

                            </td>


                            <td>

                              <select
                                data-role="${esc(
                                  user.id
                                )}"
                                ${
                                  state.me?.id ===
                                  user.id
                                    ? "disabled"
                                    : ""
                                }
                              >

                                ${Object.entries(
                                  roles
                                )
                                  .map(
                                    ([value,label]) =>
                                      `
                                        <option
                                          value="${esc(
                                            value
                                          )}"
                                          ${
                                            user.role ===
                                            value
                                              ? "selected"
                                              : ""
                                          }
                                        >
                                          ${esc(
                                            label
                                          )}
                                        </option>
                                      `
                                  )
                                  .join("")}

                              </select>

                            </td>


                            <td>
                              ${esc(
                                statusLabel(
                                  user.status
                                )
                              )}
                            </td>


                            <td>

                              ${
                                state.me?.id ===
                                user.id
                                  ? "—"
                                  : `
                                    <select
                                      data-status="${esc(
                                        user.id
                                      )}"
                                    >

                                      <option value="">
                                        Choisir...
                                      </option>

                                      ${Object.entries(
                                        statusLabels
                                      )
                                        .map(
                                          ([value,label]) =>
                                            `
                                              <option
                                                value="${esc(
                                                  value
                                                )}"
                                              >
                                                ${esc(
                                                  label
                                                )}
                                              </option>
                                            `
                                        )
                                        .join("")}

                                    </select>
                                  `
                              }

                            </td>

                          </tr>

                        `
                      )
                      .join("")
                  : `
                      <tr>
                        <td colspan="4">
                          Aucun membre.
                        </td>
                      </tr>
                    `
              }

            </tbody>

          </table>

        </div>


        <!-- =========================================
             JOURNAL
             ========================================= -->

        <div class="card tablewrap mt">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <h2>
              Journal d'activité
            </h2>

            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button
                class="btn secondary"
                data-audit-page="prev"
                ${auditPage === 0 ? "disabled" : ""}
              >
                Précédent
              </button>

              <span class="muted">
                Page ${auditPage + 1}/${auditTotalPages}
              </span>

              <button
                class="btn secondary"
                data-audit-page="next"
                ${auditPage >= auditTotalPages - 1 ? "disabled" : ""}
              >
                Suivant
              </button>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Utilisateur</th>
                <th>Action</th>
                <th>Détail</th>
              </tr>
            </thead>
            <tbody>
              ${
                auditVisible.length
                  ? auditVisible
                      .map(
                        item => `
                          <tr>
                            <td>${fmt(item.created_at)}</td>
                            <td>${esc(item.name || "Système")}</td>
                            <td>${esc(truncate(item.action, 40))}</td>
                            <td>${esc(truncate(item.details || "", 120))}</td>
                          </tr>
                        `
                      )
                      .join("")
                  : `
                      <tr>
                        <td colspan="4">Aucune activité.</td>
                      </tr>
                    `
              }
            </tbody>
          </table>
        </div>

      `;


      bindAdminEvents(
        container,
        users,
        invitations,
        settings
      );
    };


  /*
   * =====================================================
   * EVENEMENTS ADMIN
   * =====================================================
   */

  const bindAdminEvents = (
    container,
    users,
    invitations,
    settings
  ) => {

    const accessForm =
      container.querySelector(
        "#accessForm"
      );

    const invitationForm =
      container.querySelector(
        "#invitationForm"
      );

    const brandingForm =
      container.querySelector(
        "#brandingForm"
      );

    const aiForm =
      container.querySelector(
        "#aiForm"
      );

    const announcementForm =
      container.querySelector(
        "#announcementForm"
      );

    const auditPrev =
      container.querySelector(
        "[data-audit-page='prev']"
      );

    const auditNext =
      container.querySelector(
        "[data-audit-page='next']"
      );

    if (auditPrev) {
      auditPrev.onclick = async () => {
        if (auditPage > 0) {
          auditPage -= 1;
          await admin(container);
        }
      };
    }

    if (auditNext) {
      auditNext.onclick = async () => {
        if (auditPage < auditTotalPages - 1) {
          auditPage += 1;
          await admin(container);
        }
      };
    }

    if (
      !accessForm &&
      !invitationForm &&
      !brandingForm &&
      !aiForm &&
      !announcementForm &&
      !auditPrev &&
      !auditNext
    ) {
      return;
    }


    /*
     * ACCES
     */

    if (accessForm) {
      accessForm.onsubmit =
        async event => {

        event.preventDefault();

        const form =
          new FormData(
            event.target
          );

        const {
          error
        } =
          await state.sb.rpc(
            "admin_access_settings",
            {
              p_maintenance:
                form.get(
                  "maintenance"
                ) === "on",

              p_registrations:
                form.get(
                  "registrations"
                ) === "on"
            }
          );

        toast(
          error
            ? errFr(error)
            : "Paramètres d'accès enregistrés."
        );

        if (!error) {

          const result =
            await state.sb.rpc(
              "get_app_state"
            );

          if (result.data) {

            state.appState = {
              ...state.appState,
              ...result.data
            };
          }
        }
        };
    }


    /*
     * INVITATION
     */

    if (invitationForm) {
      invitationForm.onsubmit =
        async event => {

        event.preventDefault();

        const form =
          new FormData(
            event.target
          );

        const button =
          event.submitter ||
          event.target.querySelector(
            'button[type="submit"]'
          );

        if (button) {
          button.disabled = true;
          button.textContent =
            "Création…";
        }

        try {

          const {
            data,
            error
          } =
            await state.sb.rpc(
              "admin_create_invitation",
              {
                p_valid_days:
                  Number(
                    form.get(
                      "valid_days"
                    )
                  )
              }
            );

          if (error) {

            toast(
              errFr(error)
            );

            return;
          }

          toast(
            "QR d'invitation créé."
          );

          if (data) {
            showInvitationModal(
              data
            );
          }

          setTimeout(
            () =>
              admin(
                container
              ),
            150
          );

        } finally {

          if (
            button &&
            document.body.contains(
              button
            )
          ) {

            button.disabled =
              false;

            button.textContent =
              "Créer un QR d'invitation";
          }
        };
      };
    }


    /*
     * DETAILS / QR
     */

    container
      .querySelectorAll(
        "[data-inv-qr], [data-inv-details]"
      )
      .forEach(
        button => {

          button.onclick =
            () => {

              const id =
                button.dataset.invQr ||
                button.dataset.invDetails;

              const invitation =
                invitations.find(
                  item =>
                    item.id === id
                );

              if (
                invitation
              ) {

                showInvitationModal(
                  invitation
                );
              }
            };
        }
      );


    /*
     * COPIE LIEN
     */

    container
      .querySelectorAll(
        "[data-inv-link]"
      )
      .forEach(
        button => {

          button.onclick =
            async () => {

              const invitation =
                invitations.find(
                  item =>
                    item.id ===
                    button.dataset
                      .invLink
                );

              if (
                !invitation
              ) {
                return;
              }

              const link =
                inviteLink(
                  invitation.code
                );

              try {

                await navigator
                  .clipboard
                  .writeText(
                    link
                  );

                toast(
                  "Lien individuel copié."
                );

              } catch {

                toast(
                  "Impossible de copier le lien."
                );
              }
            };
        }
      );


    /*
     * REVOCATION
     */

    container
      .querySelectorAll(
        "[data-inv-revoke]"
      )
      .forEach(
        button => {

          button.onclick =
            async () => {

              if (
                !window.confirm(
                  "Révoquer définitivement cette invitation ?"
                )
              ) {
                return;
              }

              const {
                error
              } =
                await state.sb.rpc(
                  "admin_revoke_invitation",
                  {
                    p_id:
                      button.dataset
                        .invRevoke
                  }
                );

              toast(
                error
                  ? errFr(error)
                  : "Invitation révoquée."
              );

              if (!error) {

                await admin(
                  container
                );
              }
            };
        }
      );


    /*
     * IDENTITE / LOGO
     */

    if (brandingForm) {
      brandingForm.onsubmit =
        async event => {

        event.preventDefault();

        const form =
          new FormData(
            event.target
          );

        const file =
          form.get(
            "logo"
          );


        let newPath =
          settings.logo_path ||
          state.appState.logo_path ||
          null;

        const oldPath =
          newPath;


        if (
          file &&
          file.size
        ) {

          if (
            file.size >
            5 * 1024 * 1024
          ) {

            toast(
              "Logo trop grand : 5 Mo maximum."
            );

            return;
          }


          const allowed =
            [
              "image/jpeg",
              "image/png",
              "image/webp"
            ];


          if (
            !allowed.includes(
              file.type
            )
          ) {

            toast(
              "Format de logo non autorisé."
            );

            return;
          }


          const extension =
            file.type ===
            "image/png"
              ? "png"
              : file.type ===
                "image/webp"
                ? "webp"
                : "jpg";


          newPath =
            `club/logo-${Date.now()}.${extension}`;


          const upload =
            await state.sb.storage
              .from(
                "branding"
              )
              .upload(
                newPath,
                file,
                {
                  upsert:
                    false,

                  contentType:
                    file.type
                }
              );


          if (
            upload.error
          ) {

            toast(
              errFr(
                upload.error
              )
            );

            return;
          }
        }


        const invitationBaseUrl =
          String(
            form.get(
              "invitation_base_url"
            ) ||
            ""
          ).trim();


        if (
          !safeHttpUrl(
            invitationBaseUrl
          )
        ) {

          toast(
            "URL publique des invitations invalide."
          );

          return;
        }


        const {
          data,
          error
        } =
          await state.sb.rpc(
            "admin_platform_settings",
            {
              p_name:
                form.get(
                  "club_name"
                ),

              p_tagline:
                form.get(
                  "tagline"
                ),

              p_description:
                form.get(
                  "description"
                ),

              p_logo_path:
                newPath,

              p_invitation_base_url:
                invitationBaseUrl,

              p_flag_format:
                form.get(
                  "flag_format"
                )
            }
          );


        if (error) {

          if (
            newPath &&
            newPath !== oldPath
          ) {

            await state.sb.storage
              .from(
                "branding"
              )
              .remove([
                newPath
              ]);
          }

          toast(
            errFr(error)
          );

          return;
        }


        if (
          oldPath &&
          newPath !== oldPath
        ) {

          await state.sb.storage
            .from(
              "branding"
            )
            .remove([
              oldPath
            ]);
        }


        state.appState = {
          ...state.appState,
          ...(data || {})
        };


        toast(
          "Réglages du club mis à jour."
        );


        if (
          refreshShell
        ) {
          refreshShell();
        }

        await go(
          "admin"
        );
      };


    /*
     * IA
     */

    aiForm.onsubmit =
      async event => {

        event.preventDefault();

        const form =
          new FormData(
            event.target
          );

        const {
          data,
          error
        } =
          await state.sb.rpc(
            "admin_ai_settings",
            {
              p_enabled:
                form.get(
                  "enabled"
                ) === "on",

              p_ctf_mode:
                form.get(
                  "ctf_mode"
                )
            }
          );


        if (error) {

          toast(
            errFr(error)
          );

          return;
        }


        state.appState = {
          ...state.appState,
          ...(data || {})
        };


        toast(
          "Réglages IA enregistrés."
        );


        if (
          refreshShell
        ) {
          refreshShell();
        }


        await go(
          "admin"
        );
      };


    /*
     * ANNONCE
     */

    announcementForm.onsubmit =
      async event => {

        event.preventDefault();

        const form =
          new FormData(
            event.target
          );

        const {
          error
        } =
          await state.sb.rpc(
            "admin_announcement",
            {
              p_title:
                form.get(
                  "title"
                ),

              p_body:
                form.get(
                  "body"
                ),

              p_pinned:
                form.get(
                  "pinned"
                ) === "on"
            }
          );


        toast(
          error
            ? errFr(error)
            : "Annonce publiée."
        );


        if (!error) {
          event.target.reset();
        }
      };
    }


    /*
     * ROLES
     */

    container
      .querySelectorAll(
        "[data-role]"
      )
      .forEach(
        select => {

          select.onchange =
            async () => {

              const {
                error
              } =
                await state.sb.rpc(
                  "admin_set_role",
                  {
                    p_user:
                      select.dataset
                        .role,

                    p_role:
                      select.value
                  }
                );


              toast(
                error
                  ? errFr(error)
                  : "Rôle modifié."
              );


              if (
                !error &&
                refreshMe &&
                select.dataset.role ===
                  state.me?.id
              ) {

                await refreshMe();
              }
            };
        }
      );


    /*
     * STATUTS
     */

    container
      .querySelectorAll(
        "[data-status]"
      )
      .forEach(
        select => {

          select.onchange =
            async () => {

              if (
                !select.value
              ) {
                return;
              }


              const {
                error
              } =
                await state.sb.rpc(
                  "admin_set_status",
                  {
                    p_user:
                      select.dataset
                        .status,

                    p_status:
                      select.value
                  }
                );


              toast(
                error
                  ? errFr(error)
                  : "Statut modifié."
              );


              if (!error) {

                await admin(
                  container
                );
              }
            };
        }
      );


    /*
     * EXPORT CSV
     */

    container
      .querySelector(
        "#exportUsers"
      )
      .onclick =
        () => {

          exportCsv(
            "membres.csv",
            [
              "name",
              "username",
              "email",
              "role",
              "status",
              "xp",
              "level"
            ],
            users
          );
        };


    /*
     * SAUVEGARDE JSON
     */

    container
      .querySelector(
        "#backupData"
      )
      .onclick =
        async () => {

          const tables = [

            "profiles",
            "courses",
            "lessons",
            "lesson_progress",
            "quiz_results",
            "challenges",
            "challenge_files",
            "writeups",
            "seasons",
            "ctf_events",
            "ctf_event_challenges",
            "ctf_registrations",
            "solves",
            "teams",
            "team_members",
            "announcements"

          ];


          const backup = {

            exported_at:
              new Date()
                .toISOString(),

            app_settings:
              settings,

            invitations,

            tables: {}

          };


          for (
            const tableName
            of tables
          ) {

            const {
              data,
              error
            } =
              await state.sb
                .from(
                  tableName
                )
                .select("*");


            if (
              error
            ) {

              backup.tables[
                tableName
              ] = {
                error:
                  errFr(error)
              };

            } else {

              backup.tables[
                tableName
              ] =
                data || [];
            }
          }


          download(
            "cyberclub-backup.json",
            JSON.stringify(
              backup,
              null,
              2
            ),
            "application/json"
          );


          toast(
            "Sauvegarde JSON générée."
          );
        };
  };


  return {
    admin
  };
};


export {
  createAdminPage
};