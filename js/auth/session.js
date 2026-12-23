import { state } from "../core/state.js";

import {
  esc,
  errFr,
  rb,
  withTimeout
} from "../core/utils.js";

import {
  currentInvite,
  inviteFromUrl
} from "../components/invitations.js";

import {
  brandLogo
} from "../components/branding.js";


const createSessionController = ({
  el,
  toast,
  shell,
  go,
  appBaseUrl,
  routeLabels,
  roles,
  statusLabel
}) => {

  const getSupabase = () => {

    if (!state.sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    return state.sb;
  };


  /*
   * Empêche deux exécutions de boot()
   * de tourner en parallèle (ce qui doublait
   * les requêtes réseau et pouvait bloquer
   * l'affichage sur "Chargement…").
   */
  let isBooting = false;


  /*
   * Écran affiché lorsqu'une erreur empêche
   * l'initialisation de la plateforme.
   */
  const bootErrorScreen = (
    message,
    details = ""
  ) => {

    el.innerHTML = `
      <section class="public-shell">

        <div class="auth-card">

          <div class="warning-box">

            <h2>
              Erreur d'initialisation
            </h2>

            <p>
              ${esc(message)}
            </p>

            ${
              details
                ? `
                  <pre
                    class="mt"
                    style="
                      white-space: pre-wrap;
                      word-break: break-word;
                      font-size: 12px;
                      line-height: 1.5;
                      opacity: .8;
                    "
                  >${esc(details)}</pre>
                `
                : ""
            }

          </div>


          <div class="actions mt">

            <button
              class="btn primary"
              id="retry-boot"
              type="button"
            >
              Réessayer
            </button>

            <button
              class="btn ghost"
              id="logout-boot"
              type="button"
            >
              Déconnexion
            </button>

          </div>

        </div>

      </section>
    `;


    const retry =
      document.getElementById(
        "retry-boot"
      );


    if (retry) {

      retry.onclick = () => {
        boot();
      };

    }


    const logout =
      document.getElementById(
        "logout-boot"
      );


    if (logout) {

      logout.onclick = async () => {

        try {

          const sb =
            getSupabase();

          await sb.auth.signOut();

        } catch (error) {

          console.error(
            "[CYBSEC] Erreur déconnexion:",
            error
          );

        }

      };

    }

  };


  /*
   * Application d'une invitation.
   */
  const applyInvite = async () => {

    const sb =
      getSupabase();


    const invite =
      currentInvite();


    if (!invite) {
      return false;
    }


    const {
      error
    } = await withTimeout(
      sb.rpc(
        "apply_membership",
        {
          p_invite: invite
        }
      ),
      10000,
      "Application de l'invitation"
    );


    if (error) {

      console.error(
        "[CYBSEC] Erreur apply_membership:",
        error
      );


      toast(
        "Erreur : " +
        errFr(error)
      );


      return false;
    }


    sessionStorage.removeItem(
      "invite"
    );


    if (inviteFromUrl()) {

      history.replaceState(
        {},
        "",
        appBaseUrl()
      );

    }


    return true;
  };


  /*
   * Écran de maintenance.
   */
  const maintenanceScreen = () => {

    const sb =
      getSupabase();


    el.innerHTML = `
      <section class="public-shell">

        <div class="auth-card">

          <div class="warning-box">

            <h2>
              Maintenance
            </h2>

            <p>
              La plateforme est temporairement
              fermée par l'administrateur.
            </p>

          </div>


          <button
            class="btn ghost wide mt"
            id="lo"
            type="button"
          >
            Déconnexion
          </button>

        </div>

      </section>
    `;


    const logout =
      document.getElementById("lo");


    if (logout) {

      logout.onclick = () => {
        sb.auth.signOut();
      };

    }

  };


  /*
   * Écran d'invitation.
   */
  const inviteScreen = () => {

    const sb =
      getSupabase();


    el.innerHTML = `
      <section class="public-shell">

        <div class="auth-card">

          <div class="warning-box">

            <h2>
              Invitation requise
            </h2>

            <p>
              Ton compte n'a pas encore reçu
              d'invitation valide.
              Rouvre le lien obtenu en scannant
              le QR code ou saisis le code
              manuellement ci-dessous.
            </p>

          </div>


          <form
            id="iv"
            class="form mt"
          >

            <label>
              Code d'invitation
            </label>

            <input
              name="code"
              maxlength="128"
              required
            >

            <button
              class="btn primary"
              type="submit"
            >
              Valider l'invitation
            </button>

          </form>


          <button
            class="btn ghost wide mt"
            id="lo"
            type="button"
          >
            Déconnexion
          </button>

        </div>

      </section>
    `;


    const form =
      document.getElementById("iv");


    if (form) {

      form.onsubmit = async event => {

        event.preventDefault();


        const code =
          new FormData(
            event.target
          ).get("code");


        const {
          error
        } = await sb.rpc(
          "apply_membership",
          {
            p_invite: code
          }
        );


        if (error) {

          console.error(
            "[CYBSEC] Erreur invitation:",
            error
          );


          toast(
            "Erreur : " +
            errFr(error)
          );


          return;
        }


        await boot();

      };

    }


    const logout =
      document.getElementById("lo");


    if (logout) {

      logout.onclick = () => {
        sb.auth.signOut();
      };

    }

  };


  /*
   * Écran d'attente lorsque le compte
   * n'est pas encore actif.
   */
  const waiting = () => {

    const sb =
      getSupabase();


    const pending =
      state.me?.status === "PENDING";


    el.innerHTML = `
      <section class="public-shell">

        <div class="auth-card">

          <div class="warning-box">

            <h2>
              ${
                pending
                  ? "Inscription terminée"
                  : `Compte ${
                      esc(
                        statusLabel(
                          state.me?.status
                        )
                      )
                    }`
              }
            </h2>


            <p>
              ${
                pending
                  ? "Ton adresse e-mail est validée. Patiente maintenant pendant que l'administrateur accepte ton compte."
                  : "Ton accès n'est pas actif."
              }
            </p>

          </div>


          <div class="actions mt">

            <button
              class="btn secondary"
              id="rfsh"
              type="button"
            >
              Actualiser
            </button>

            <button
              class="btn ghost"
              id="lo"
              type="button"
            >
              Déconnexion
            </button>

          </div>

        </div>

      </section>
    `;


    const refresh =
      document.getElementById("rfsh");


    if (refresh) {

      refresh.onclick = () => {
        boot();
      };

    }


    const logout =
      document.getElementById("lo");


    if (logout) {

      logout.onclick = () => {
        sb.auth.signOut();
      };

    }

  };


  /*
   * Actualisation du profil courant.
   */
  const refreshMe = async () => {

    const sb =
      getSupabase();


    if (!state.me?.id) {
      return;
    }


    try {

      const {
        data,
        error
      } = await sb
        .from("profiles")
        .select("*")
        .eq(
          "id",
          state.me.id
        )
        .single();


      if (error) {

        console.error(
          "[CYBSEC] Erreur refreshMe:",
          error
        );


        toast(
          "Impossible de charger le profil : " +
          errFr(error)
        );


        return;
      }


      if (data) {
        state.me = data;
      }

    } catch (error) {

      console.error(
        "[CYBSEC] Exception refreshMe:",
        error
      );


      toast(
        "Erreur lors du chargement du profil."
      );

    }

  };


  /*
   * Initialisation de la session.
   */
  const boot = async () => {

    console.log(
      "[CYBSEC] boot() : démarrage."
    );

    if (isBooting) {

      console.log(
        "[CYBSEC] boot() : déjà en cours, appel ignoré."
      );

      return;
    }

    isBooting = true;

    try {

      const sb =
        getSupabase();


      /*
       * Aucune session disponible.
       */
      if (!state.sess) {

        bootErrorScreen(
          "Aucune session utilisateur disponible.",
          "state.sess est null."
        );

        return;
      }


      /*
       * Chargement du profil.
       */
      console.log(
        "[CYBSEC] boot() : chargement du profil…"
      );

      const {
        data,
        error
      } = await withTimeout(
        sb
          .from("profiles")
          .select("*")
          .eq(
            "id",
            state.sess.user.id
          )
          .single(),
        10000,
        "Chargement du profil"
      );

      console.log(
        "[CYBSEC] boot() : profil reçu.",
        { data, error }
      );


      /*
       * Erreur Supabase.
       */
      if (error) {

        console.error(
          "[CYBSEC] Erreur chargement profil:",
          error
        );


        bootErrorScreen(
          "Impossible de charger ton profil.",
          [
            `Code : ${error.code || "inconnu"}`,
            `Message : ${error.message || "inconnu"}`,
            `Details : ${error.details || "aucun"}`,
            `Hint : ${error.hint || "aucun"}`
          ].join("\n")
        );


        return;
      }


      /*
       * Aucun profil retourné.
       */
      if (!data) {

        bootErrorScreen(
          "Aucun profil trouvé.",
          `Aucun profil ne correspond à l'utilisateur ${state.sess.user.id}.`
        );

        return;
      }


      state.me =
        data;


      /*
       * L'invitation est normalement consommée
       * par le trigger lors de la création
       * du compte.
       *
       * On tente apply_membership uniquement
       * si le profil n'est pas encore vérifié
       * et qu'une invitation est disponible.
       */
      if (
        !state.me.invite_verified &&
        currentInvite()
      ) {

        const applied =
          await applyInvite();


        if (applied) {

          const result =
            await withTimeout(
              sb
                .from("profiles")
                .select("*")
                .eq(
                  "id",
                  state.sess.user.id
                )
                .single(),
              10000,
              "Rechargement du profil"
            );


          if (
            !result.error &&
            result.data
          ) {

            state.me =
              result.data;

          }

        }

      } else if (
        state.me.invite_verified
      ) {

        sessionStorage.removeItem(
          "invite"
        );


        if (inviteFromUrl()) {

          history.replaceState(
            {},
            "",
            appBaseUrl()
          );

        }

      }


      /*
       * Mise à jour de la dernière
       * activité du membre.
       *
       * Cette opération ne doit pas
       * bloquer l'ouverture de la plateforme.
       */
      try {

        const {
          error: lastSeenError
        } = await withTimeout(
          sb.rpc(
            "touch_last_seen"
          ),
          10000,
          "Mise à jour de l'activité"
        );


        if (lastSeenError) {

          console.warn(
            "[CYBSEC] touch_last_seen:",
            lastSeenError
          );

        }

      } catch (error) {

        console.warn(
          "[CYBSEC] Exception touch_last_seen:",
          error
        );

      }


      /*
       * Mode maintenance :
       * seul l'administrateur peut continuer.
       */
      if (
        state.appState.maintenance &&
        state.me.role !== "admin"
      ) {

        maintenanceScreen();

        return;
      }


      /*
       * Compte sans invitation validée.
       */
      if (
        !state.me.invite_verified
      ) {

        inviteScreen();

        return;
      }


      /*
       * Compte non actif.
       */
      if (
        state.me.status !== "ACTIVE"
      ) {

        waiting();

        return;
      }


      /*
       * Tout est valide :
       * affichage de l'application.
       */
      console.log(
        "[CYBSEC] boot() : affichage de l'application (shell + go)."
      );

      shell();


      await go(
        state.page
      );

    } catch (error) {

      /*
       * Capture globale de toute erreur
       * pendant le boot.
       */
      console.error(
        "[CYBSEC] Erreur boot:",
        error
      );


      bootErrorScreen(
        "Une erreur inattendue a empêché le démarrage de la plateforme.",
        [
          `Nom : ${error?.name || "Error"}`,
          `Message : ${error?.message || "Erreur inconnue"}`,
          error?.stack
            ? `\nStack :\n${error.stack}`
            : ""
        ].join("\n")
      );

    } finally {

      isBooting = false;

    }

  };


  return {
    boot,
    applyInvite,
    maintenanceScreen,
    inviteScreen,
    waiting,
    refreshMe
  };

};


export {
  createSessionController
};