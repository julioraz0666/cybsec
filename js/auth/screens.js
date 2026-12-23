import { state } from "../core/state.js";
import {
  esc,
  fmt,
  errFr
} from "../core/utils.js";

import {
  currentInvite,
  inviteFromUrl,
  inviteLink,
  inviteReasonLabel
} from "../components/invitations.js";

import {
  brandLogo
} from "../components/branding.js";


const createAuthScreens = ({
  el,
  toast,
  landing,
  boot,
  appBaseUrl
}) => {

  const getSupabase = () => {

    if (!state.sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    return state.sb;
  };


  const auth = async mode => {

    const sb = getSupabase();

    el.innerHTML = `
      <section class="public-shell">

        <div class="auth-card">

          <div class="brand">
            ${brandLogo()}

            <div>
              <strong>
                ${esc(
                  state.appState.club_name ||
                  "Cyber Club"
                )}
              </strong>

              <small>
                Espace réservé aux membres
              </small>
            </div>
          </div>


          <div class="tabs">

            <button
              id="tl"
              class="tab ${
                mode === "login"
                  ? "active"
                  : ""
              }"
            >
              Connexion
            </button>

            <button
              id="tr"
              class="tab ${
                mode === "register"
                  ? "active"
                  : ""
              }"
            >
              Inscription
            </button>

          </div>


          <div id="ab"></div>


          <button
            class="btn ghost wide mt"
            id="homeB"
          >
            ← Retour à l'accueil
          </button>

        </div>

      </section>
    `;


    const tl =
      document.getElementById("tl");

    const tr =
      document.getElementById("tr");

    const ab =
      document.getElementById("ab");

    const homeB =
      document.getElementById("homeB");


    tl.onclick =
      () => auth("login");

    tr.onclick =
      () => auth("register");

    homeB.onclick =
      landing;


    if (mode === "login") {

      ab.innerHTML = `
        <form
          id="lf"
          class="form"
        >

          <label>
            Adresse e-mail
          </label>

          <input
            name="email"
            type="email"
            autocomplete="email"
            maxlength="254"
            required
          >

          <label>
            Mot de passe
          </label>

          <input
            name="password"
            type="password"
            autocomplete="current-password"
            required
          >

          <button
            class="btn primary"
          >
            Se connecter
          </button>

          <button
            type="button"
            class="btn ghost"
            id="forgotB"
          >
            Mot de passe oublié ?
          </button>

        </form>
      `;


      const lf =
        document.getElementById("lf");

      const forgotB =
        document.getElementById("forgotB");


      lf.onsubmit =
        async event => {

          event.preventDefault();

          const btn =
            event.submitter ||
            event.target.querySelector(
              'button[type="submit"]'
            );

          const form =
            new FormData(event.target);


          if (btn) {
            btn.disabled = true;
            btn.textContent =
              "Connexion…";
          }


          try {

            const {
              data,
              error
            } =
              await sb.auth.signInWithPassword({
                email:
                  form.get("email")
                    .trim(),

                password:
                  form.get("password")
              });


            if (error) {
              toast(
                "Erreur : " +
                errFr(error)
              );

              return;
            }


            state.sess =
              data.session;


            if (!state.sess) {

              toast(
                "Session de connexion introuvable."
              );

              return;
            }


            await boot();

          } catch (error) {

            console.error(
              "Erreur de connexion",
              error
            );

            toast(
              "Erreur : " +
              errFr(error)
            );

          } finally {

            if (
              btn &&
              document.body.contains(btn)
            ) {

              btn.disabled = false;

              btn.textContent =
                "Se connecter";
            }

          }

        };


      forgotB.onclick =
        () => forgotPassword();

      return;
    }


    let inv =
      currentInvite();


    const manualGate =
      (message = "") => {

        ab.innerHTML = `
          <div class="invite-gate">

            <div class="invite-icon">
              ▦
            </div>

            <h2>
              Inscription sur invitation individuelle
            </h2>

            ${
              message
                ? `
                  <div class="warning-box">
                    <strong>
                      ${esc(message)}
                    </strong>
                  </div>
                `
                : ""
            }

            <p>
              Chaque futur membre reçoit
              son propre QR code à usage unique.
              Scanne le QR envoyé par
              l'administrateur pour ouvrir
              directement ton inscription.
            </p>

            <div class="notice">

              <strong>
                Sécurité
              </strong>

              <p>
                Chaque QR est unique,
                expire automatiquement
                et devient définitivement
                inutilisable dès qu’un compte
                est créé avec lui.
              </p>

            </div>


            <button
              class="btn secondary wide"
              id="manualInvite"
            >
              Saisir le code de secours
            </button>


            <div
              id="manualBox"
              class="form mt"
              hidden
            >

              <label>
                Code d'invitation individuel
              </label>

              <input
                id="manualCode"
                maxlength="5"
                minlength="5"
                pattern="[A-Za-z2-9]{5}"
                autocomplete="off"
                placeholder="ABCDE"
                style="text-transform:uppercase"
                required
              >

              <button
                class="btn primary"
                id="useManual"
                type="button"
              >
                Utiliser ce code
              </button>

            </div>

          </div>
        `;


        const manualInvite =
          document.getElementById(
            "manualInvite"
          );

        const manualBox =
          document.getElementById(
            "manualBox"
          );

        const manualCode =
          document.getElementById(
            "manualCode"
          );

        const useManual =
          document.getElementById(
            "useManual"
          );


        manualInvite.onclick =
          () => {

            manualBox.hidden =
              !manualBox.hidden;

            if (!manualBox.hidden) {
              manualCode.focus();
            }

          };


        useManual.onclick =
          () => {

            const code =
              manualCode.value
                .trim()
                .toUpperCase();


            if (
              !/^[A-Z2-9]{5}$/.test(code)
            ) {

              toast(
                "Le code doit contenir exactement 5 caractères."
              );

              return;
            }


            sessionStorage.setItem(
              "invite",
              code
            );

            history.replaceState(
              {},
              "",
              inviteLink(
                code,
                appBaseUrl
              )
            );

            auth("register");

          };


        manualCode.oninput =
          () => {

            manualCode.value =
              manualCode.value
                .toUpperCase()
                .replace(
                  /[^A-Z2-9]/g,
                  ""
                )
                .slice(0, 5);

          };

      };


    if (!inv) {

      manualGate();

      return;
    }


    ab.innerHTML = `
      <div
        class="boot"
        style="min-height:180px"
      >
        Vérification de l’invitation…
      </div>
    `;


    const {
      data: check,
      error: checkError
    } =
      await sb.rpc(
        "check_invitation",
        {
          p_invite: inv
        }
      );


    if (
      checkError ||
      !check?.valid
    ) {

      manualGate(
        checkError
          ? errFr(checkError)
          : inviteReasonLabel(
              check?.reason
            )
      );

      return;
    }


    sessionStorage.setItem(
      "invite",
      inv
    );


    ab.innerHTML = `
      <div class="invite-ok">

        <span>
          OK
        </span>

        <div>
          <strong>
            Invitation valide
          </strong>

          <small>
            Usage unique · expire le
            ${esc(fmt(check.expires_at))}
          </small>
        </div>

      </div>


      <form
        id="rf"
        class="form mt"
      >

        <input
          name="invite"
          type="hidden"
          value="${esc(inv)}"
        >


        <label>
          Code d'invitation transmis par le QR
        </label>

        <input
          value="${esc(inv)}"
          readonly
          aria-readonly="true"
          style="
            text-transform:uppercase;
            font-weight:700;
            letter-spacing:.18em
          "
        >

        <small class="muted">
          Le code a été rempli automatiquement
          par le QR. Tu n'as rien à saisir.
        </small>


        <div class="two">

          <div>

            <label>
              Nom complet
            </label>

            <input
              name="name"
              maxlength="80"
              required
            >

          </div>


          <div>

            <label>
              Pseudo
            </label>

            <input
              name="username"
              minlength="3"
              maxlength="30"
              pattern="[A-Za-z0-9_.-]+"
              required
            >

          </div>

        </div>


        <label>
          Adresse e-mail
        </label>

        <input
          name="email"
          type="email"
          maxlength="254"
          autocomplete="email"
          required
        >


        <small class="muted">
          Cette adresse servira à confirmer
          ton compte et à te connecter.
        </small>


        <div class="two">

          <div>

            <label>
              Université / établissement
            </label>

            <input
              name="university"
              maxlength="100"
              required
            >

          </div>


          <div>

            <label>
              Niveau d'étude
            </label>

            <input
              name="study_level"
              maxlength="50"
              placeholder="Ex. L2"
              required
            >

          </div>

        </div>


        <div class="two">

          <div>

            <label>
              Mot de passe
            </label>

            <input
              name="password"
              type="password"
              minlength="12"
              autocomplete="new-password"
              placeholder="12 caractères minimum"
              required
            >

          </div>


          <div>

            <label>
              Confirmation
            </label>

            <input
              name="password2"
              type="password"
              minlength="12"
              autocomplete="new-password"
              placeholder="Retaper le mot de passe"
              required
            >

          </div>

        </div>


        <small class="muted">
          Utilise une phrase de passe unique
          d'au moins 12 caractères.
        </small>


        <button
          class="btn primary"
        >
          Terminer mon inscription
        </button>

      </form>
    `;


    document.getElementById(
      "rf"
    ).onsubmit = register;

  };


  const forgotPassword =
    () => {

      const sb =
        getSupabase();


      el.innerHTML = `
        <section class="public-shell">

          <div class="auth-card">

            <div class="brand">
              ${brandLogo()}

              <div>
                <strong>
                  ${esc(
                    state.appState.club_name ||
                    "Cyber Club"
                  )}
                </strong>

                <small>
                  Réinitialisation sécurisée
                </small>
              </div>
            </div>


            <div id="ab">

              <form
                id="fp"
                class="form"
              >

                <h3>
                  Réinitialiser le mot de passe
                </h3>

                <p class="muted">
                  Entre l'adresse e-mail de ton
                  compte. Un lien sécurisé te sera
                  envoyé.
                </p>

                <input
                  name="email"
                  type="email"
                  maxlength="254"
                  autocomplete="email"
                  required
                >

                <button
                  class="btn primary"
                >
                  Envoyer le lien
                </button>

                <button
                  type="button"
                  class="btn ghost"
                  id="backLogin"
                >
                  Retour
                </button>

              </form>

            </div>

          </div>

        </section>
      `;


      const fp =
        document.getElementById("fp");

      const backLogin =
        document.getElementById(
          "backLogin"
        );


      backLogin.onclick =
        () => auth("login");


      fp.onsubmit =
        async event => {

          event.preventDefault();

          const email =
            new FormData(event.target)
              .get("email")
              .trim();


          const {
            error
          } =
            await sb.auth.resetPasswordForEmail(
              email,
              {
                redirectTo:
                  appBaseUrl()
              }
            );


          if (error) {

            toast(
              "Erreur : " +
              errFr(error)
            );

            return;
          }


          fp.innerHTML = `
            <div class="notice">

              <h3>
                E-mail envoyé
              </h3>

              <p>
                Si ce compte existe,
                un lien de réinitialisation
                a été envoyé à cette adresse.
              </p>

            </div>
          `;

        };

    };


  const recoveryScreen =
    () => {

      const sb =
        getSupabase();


      el.innerHTML = `
        <section class="public-shell">

          <div class="auth-card">

            <div class="brand">
              ${brandLogo()}

              <div>
                <strong>
                  ${esc(
                    state.appState.club_name ||
                    "Cyber Club"
                  )}
                </strong>

                <small>
                  Réinitialisation sécurisée
                </small>
              </div>
            </div>


            <form
              id="recoveryForm"
              class="form mt"
            >

              <h2>
                Nouveau mot de passe
              </h2>

              <input
                name="p"
                type="password"
                minlength="12"
                autocomplete="new-password"
                placeholder="12 caractères minimum"
                required
              >

              <input
                name="p2"
                type="password"
                minlength="12"
                autocomplete="new-password"
                placeholder="Confirmer"
                required
              >

              <button
                class="btn primary"
              >
                Enregistrer
              </button>

            </form>

          </div>

        </section>
      `;


      const form =
        document.getElementById(
          "recoveryForm"
        );


      form.onsubmit =
        async event => {

          event.preventDefault();

          const data =
            new FormData(event.target);

          const password =
            data.get("p");


          if (
            password !== data.get("p2")
          ) {

            toast(
              "Confirmation différente."
            );

            return;
          }


          const {
            error
          } =
            await sb.auth.updateUser({
              password
            });


          if (error) {

            toast(
              "Erreur : " +
              errFr(error)
            );

            return;
          }


          toast(
            "Mot de passe modifié."
          );


          await sb.auth.signOut();

          history.replaceState(
            {},
            "",
            appBaseUrl()
          );


          auth("login");

        };

    };


  const register =
    async event => {

      event.preventDefault();

      const sb =
        getSupabase();

      const form =
        new FormData(event.target);

      const password =
        form.get("password");

      const invite =
        form
          .get("invite")
          .trim()
          .toUpperCase();

      const btn =
        event.submitter ||
        event.target.querySelector(
          'button[type="submit"]'
        );


      if (
        password !==
        form.get("password2")
      ) {

        toast(
          "Mots de passe différents."
        );

        return;
      }


      if (
        String(password).length < 12
      ) {

        toast(
          "Utilise au moins 12 caractères."
        );

        return;
      }


      if (btn) {

        btn.disabled = true;
        btn.textContent =
          "Vérification…";

      }


      try {

        const {
          data: check,
          error: checkError
        } =
          await sb.rpc(
            "check_invitation",
            {
              p_invite: invite
            }
          );


        if (checkError) {

          toast(
            "Erreur : " +
            errFr(checkError)
          );

          return;
        }


        if (!check?.valid) {

          toast(
            inviteReasonLabel(
              check?.reason
            )
          );

          return;
        }


        sessionStorage.setItem(
          "invite",
          invite
        );


        if (btn) {
          btn.textContent =
            "Création du compte…";
        }


        const {
          data,
          error
        } =
          await sb.auth.signUp({

            email:
              form.get("email")
                .trim()
                .toLowerCase(),

            password,

            options: {

              emailRedirectTo:
                inviteLink(
                  invite,
                  appBaseUrl
                ),

              data: {

                name:
                  form
                    .get("name")
                    .trim(),

                username:
                  form
                    .get("username")
                    .trim(),

                university:
                  form
                    .get("university")
                    .trim(),

                study_level:
                  form
                    .get("study_level")
                    .trim(),

                invite

              }

            }

          });


        if (error) {

          toast(
            "Erreur : " +
            errFr(error)
          );

          return;
        }


        sessionStorage.removeItem(
          "invite"
        );


        history.replaceState(
          {},
          "",
          appBaseUrl()
        );


        if (data.session) {

          state.sess =
            data.session;

          await boot();

        } else {

          const container =
            document.getElementById("ab");

          if (container) {

            container.innerHTML = `
              <div class="notice">

                <h3>
                  Inscription terminée
                </h3>

                <p>
                  Un e-mail de confirmation
                  vient de t’être envoyé.
                </p>

                <p>
                  Confirme ton adresse e-mail,
                  puis patiente pendant la
                  validation de ton compte.
                </p>

              </div>
            `;

          }

        }

      } catch (error) {

        console.error(
          "Erreur inscription",
          error
        );

        toast(
          "Erreur : " +
          errFr(error)
        );

      } finally {

        if (
          btn &&
          document.body.contains(btn)
        ) {

          btn.disabled = false;

          btn.textContent =
            "Terminer mon inscription";

        }

      }

    };


  const applyInvite =
    async () => {

      const sb =
        getSupabase();

      const invite =
        currentInvite();


      if (!invite) {
        return false;
      }


      const {
        error
      } =
        await sb.rpc(
          "apply_membership",
          {
            p_invite: invite
          }
        );


      if (error) {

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


  return {
    auth,
    forgotPassword,
    recoveryScreen,
    register,
    applyInvite
  };

};


export {
  createAuthScreens
};