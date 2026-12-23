import { state } from "../core/state.js";
import {
  esc,
  errFr
} from "../core/utils.js";

const createProfilePage = ({
  toast,
  refreshMe
}) => {

  const profile = async container => {

    const sb = state.sb;
    const me = state.me;

    if (!sb || !me?.id) {
      throw new Error(
        "Session utilisateur non initialisée."
      );
    }

    const {
      data,
      error
    } = await sb
      .from("profiles")
      .select("*")
      .eq("id", me.id)
      .single();

    if (error && error.code !== "PGRST116") {
      throw error;
    }

    const row =
      data || me;

    const displayName =
      String(
        row.name ||
        me.name ||
        me.user_metadata?.name ||
        ""
      ).trim();

    const username =
      String(
        row.username ||
        me.username ||
        me.user_metadata?.username ||
        ""
      ).trim();

    const bio = "";

    container.innerHTML = `

      <section class="hero">

        <span class="badge cyan">
          Compte
        </span>

        <h1>
          Mon profil
        </h1>

        <p>
          Gère tes informations personnelles
          et les éléments visibles par les membres
          du Cyber Club.
        </p>

      </section>

      <div class="grid cols2">

        <div class="card">

          <div
            style="
              display:flex;
              align-items:center;
              gap:16px;
              margin-bottom:22px;
            "
          >

            <div
              class="logo"
              style="
                width:72px;
                height:72px;
                display:flex;
                align-items:center;
                justify-content:center;
              "
            >
              ${esc(
                (
                  displayName ||
                  username ||
                  "U"
                )
                  .charAt(0)
                  .toUpperCase()
              )}
            </div>

            <div>

              <h2>
                ${esc(
                  displayName ||
                  "Utilisateur"
                )}
              </h2>

              ${
                username
                  ? `
                    <span class="muted">
                      @${esc(username)}
                    </span>
                  `
                  : ""
              }

            </div>

          </div>

          <form id="profileForm">

            <label>
              Nom affiché

              <input
                id="profileDisplayName"
                name="name"
                value="${esc(
                  displayName
                )}"
                maxlength="120"
                autocomplete="name"
              >

            </label>

            <label>
              Nom d'utilisateur

              <input
                id="profileUsername"
                name="username"
                value="${esc(
                  username
                )}"
                maxlength="50"
                autocomplete="username"
              >

            </label>

            <div class="actions">

              <button
                type="submit"
                class="btn primary"
              >
                Enregistrer
              </button>

            </div>

          </form>

        </div>

        <div class="card">

          <h2>
            Informations du compte
          </h2>

          <div class="list mt">

            <div class="between">

              <span class="muted">
                Adresse e-mail
              </span>

              <strong>
                ${esc(
                  me.email ||
                  "—"
                )}
              </strong>

            </div>

            <div class="between">

              <span class="muted">
                Rôle
              </span>

              <span class="badge">
                ${esc(
                  me.role ||
                  "member"
                )}
              </span>

            </div>

            <div class="between">

              <span class="muted">
                Statut
              </span>

              <span class="badge green">
                ${esc(
                  me.status ||
                  "ACTIVE"
                )}
              </span>

            </div>

          </div>

          <hr>

          <div class="notice mt">
            Les liens publics ne sont pas encore pris en charge par le schéma actuel de la base.
          </div>

        </div>

      </div>
    `;

    const profileForm =
      document.getElementById(
        "profileForm"
      );

    profileForm.onsubmit =
      async event => {

        event.preventDefault();

        const displayNameInput =
          document.getElementById(
            "profileDisplayName"
          );

        const usernameInput =
          document.getElementById(
            "profileUsername"
          );

        const payload = {
          name:
            displayNameInput.value.trim() || null,
          username:
            usernameInput.value.trim() || null
        };

        const {
          error
        } = await sb
          .from("profiles")
          .update(payload)
          .eq("id", me.id);

        if (error) {

          toast(
            errFr(error)
          );

          return;
        }

        await refreshMe?.();

        toast(
          "Profil mis à jour."
        );

        await profile(
          container
        );
      };
  };

  return {
    profile
  };
};

export {
  createProfilePage
};