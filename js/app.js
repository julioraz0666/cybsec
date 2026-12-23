import { state } from "./core/state.js";
import { cfg } from "./core/config.js";

import {
  createSupabase
} from "./core/supabase.js";

import {
  esc,
  errFr,
  withTimeout
} from "./core/utils.js";

import {
  routeLabels
} from "./core/navigation.js";

import {
  createRouter
} from "./core/router.js";

import {
  createPublicPages
} from "./pages/public.js";

import {
  createAuthScreens
} from "./auth/screens.js";

import {
  createSessionController
} from "./auth/session.js";

import {
  createLayout
} from "./components/layout.js";

import {
  createAssistant
} from "./ai/assistant.js";

import {
  createDashboard
} from "./pages/dashboard.js";

import {
  createCoursesPage
} from "./pages/courses.js";

import {
  createTrainingPage
} from "./pages/training.js";

import {
  createTeamsPage
} from "./pages/teams.js";

import {
  createCtfPage
} from "./pages/ctf.js";

import {
  createArchivesPage
} from "./pages/archives.js";

import {
  createCalendarPage
} from "./pages/calendar.js";

import {
  createLeaderboardPage
} from "./pages/leaderboard.js";

import {
  createWriteupsPage
} from "./pages/writeups.js";

import {
  createAnnouncementsPage
} from "./pages/announcements.js";

import {
  createStatisticsPage
} from "./pages/statistics.js";

import {
  createProfilePage
} from "./pages/profile.js";

import {
  createTrainerPage
} from "./admin/trainer.js";

import {
  createOrganizerPage
} from "./admin/organizer.js";

import {
  createAdminPage
} from "./admin/admin.js";


/*
=====================================================
ÉLÉMENTS PRINCIPAUX
=====================================================
*/

const el =
  document.getElementById("app");

const toastEl =
  document.getElementById("toast");


/*
=====================================================
TOAST
=====================================================
*/

const toast = message => {

  if (!toastEl) {
    console.log(message);
    return;
  }

  toastEl.textContent =
    String(message || "");

  toastEl.classList.add("show");

  clearTimeout(
    toastEl._timer
  );

  toastEl._timer =
    setTimeout(() => {

      toastEl.classList.remove(
        "show"
      );

    }, 3200);
};


/*
=====================================================
CONFIGURATION
=====================================================
*/

const isConfigured = () =>
  Boolean(
    cfg.supabaseUrl &&
    cfg.supabaseKey
  );


const appBaseUrl = () =>
  window.location.origin +
  window.location.pathname
    .replace(
      /\/[^/]*$/,
      "/"
    );


/*
=====================================================
RÔLES
=====================================================
*/

const roles = {
  admin: "Administrateur",
  organizer: "Organisateur",
  trainer: "Formateur",
  member: "Membre"
};


/*
=====================================================
STATUTS
=====================================================
*/

const statusLabel = status => {

  const labels = {
    ACTIVE: "Actif",
    PENDING: "En attente",
    SUSPENDED: "Suspendu",
    BANNED: "Banni"
  };

  return (
    labels[status] ||
    status ||
    "Inconnu"
  );
};


/*
=====================================================
VARIABLES PRINCIPALES
=====================================================
*/

let router = null;

let layout = null;

let publicPages = null;

let authScreens = null;

let sessionController = null;

let assistant = null;


/*
=====================================================
NAVIGATION
=====================================================
*/

const go = async route => {

  if (!router) {

    console.warn(
      "Router non initialisé:",
      route
    );

    return;
  }

  return router.go(route);
};


/*
=====================================================
CONTEXTE CYBERBOT
=====================================================
*/

const setCyberBotContext =
  context => {

    state.cyberBotContext = {
      ...state.cyberBotContext,
      ...context
    };

    if (
      assistant &&
      typeof assistant.setCyberBotContext ===
        "function"
    ) {

      assistant.setCyberBotContext(
        context
      );
    }
  };


/*
=====================================================
OPEN COURSE
=====================================================
*/

const openCourse =
  async courseId => {

    if (!courseId) {
      return;
    }

    state.cyberBotContext = {
      ...state.cyberBotContext,
      courseId
    };

    await go("courses");
  };


/*
=====================================================
AUTH
=====================================================
*/

const auth = mode => {

  if (!authScreens) {

    console.error(
      "Écrans d'authentification non initialisés."
    );

    return;
  }

  return authScreens.auth(mode);
};


/*
=====================================================
PAGES PUBLIQUES
=====================================================
*/

const setup = () => {

  if (publicPages) {
    return publicPages.setup();
  }
};


const landing = () => {

  if (publicPages) {
    return publicPages.landing();
  }
};


/*
=====================================================
SESSION
=====================================================
*/

const refreshMe = async () => {

  if (
    sessionController &&
    typeof sessionController.refreshMe ===
      "function"
  ) {

    return sessionController.refreshMe();
  }
};


/*
=====================================================
ASSISTANT IA
=====================================================
*/

const showAiModal = () => {

  if (
    assistant &&
    typeof assistant.open ===
      "function"
  ) {

    assistant.open();

  } else {

    toast(
      "Assistant IA indisponible."
    );
  }
};


/*
=====================================================
CRÉATION DES PAGES
=====================================================
*/

const createPages = () => {


  /*
  ---------------------------------------------------
  DASHBOARD
  ---------------------------------------------------
  */

  const dashboardPage =
    createDashboard({
      go
    });


  /*
  ---------------------------------------------------
  COURSES
  ---------------------------------------------------
  */

  const coursesPage =
    createCoursesPage({

      go,

      toast,

      refreshMe,

      showAiModal

    });


  /*
  ---------------------------------------------------
  TRAINING
  ---------------------------------------------------
  */

  const trainingPage =
    createTrainingPage({

      go,

      toast,

      refreshMe,

      showAiModal

    });


  /*
  ---------------------------------------------------
  CTF
  ---------------------------------------------------
  */

  const ctfPage =
    createCtfPage({

      go,

      toast,

      challengeList:
        trainingPage.challengeList,

      bindChallenges:
        trainingPage.bindChallenges

    });


  /*
  ---------------------------------------------------
  CALENDAR
  ---------------------------------------------------
  */

  const calendarPage =
    createCalendarPage({

      toast,

      openEvent:
        ctfPage.openEvent

    });


  /*
  ---------------------------------------------------
  TEAMS
  ---------------------------------------------------
  */

  const teamsPage =
    createTeamsPage({
      toast
    });


  /*
  ---------------------------------------------------
  ARCHIVES
  ---------------------------------------------------
  */

  const archivesPage =
    createArchivesPage({
      toast
    });


  /*
  ---------------------------------------------------
  LEADERBOARD
  ---------------------------------------------------
  */

  const leaderboardPage =
    createLeaderboardPage({
      toast
    });


  /*
  ---------------------------------------------------
  WRITEUPS
  ---------------------------------------------------
  */

  const writeupsPage =
    createWriteupsPage({
      toast
    });


  /*
  ---------------------------------------------------
  ANNOUNCEMENTS
  ---------------------------------------------------
  */

  const announcementsPage =
    createAnnouncementsPage();


  /*
  ---------------------------------------------------
  STATISTICS
  ---------------------------------------------------
  */

  const statisticsPage =
    createStatisticsPage({
      setCyberBotContext
    });


  /*
  ---------------------------------------------------
  PROFILE
  ---------------------------------------------------
  */

  const profilePage =
    createProfilePage({

      toast,

      refreshMe

    });


  /*
  ---------------------------------------------------
  TRAINER
  ---------------------------------------------------
  */

  const trainerPage =
    createTrainerPage({

      go,

      toast

    });


  /*
  ---------------------------------------------------
  ORGANIZER
  ---------------------------------------------------
  */

  const organizerPage =
    createOrganizerPage({

      go,

      toast

    });


  /*
  ---------------------------------------------------
  ADMIN
  ---------------------------------------------------
  */

  const adminPage =
    createAdminPage({

      go,

      toast,

      refreshMe,

      refreshShell:
        () => {

          if (
            layout &&
            typeof layout.render ===
              "function"
          ) {

            layout.render();
          }
        }

    });


  /*
  ---------------------------------------------------
  ASSISTANT IA
  ---------------------------------------------------
  */

  assistant =
    createAssistant({

      go,

      openCourse,

      toast

    });


  /*
  ---------------------------------------------------
  ROUTER
  ---------------------------------------------------
  */

  router =
    createRouter({

      setCyberBotContext,

      routeLabels,

      pages: {

        dashboard:
          dashboardPage.dashboard,

        courses:
          coursesPage.courses,

        training:
          trainingPage.training,

        teams:
          teamsPage.teams,

        ctf:
          ctfPage.ctf,

        archives:
          archivesPage.archives,

        calendar:
          calendarPage.calendar,

        leaderboard:
          leaderboardPage.leaderboard,

        writeups:
          writeupsPage.writeups,

        announcements:
          announcementsPage.announcements,

        statistics:
          statisticsPage.statistics,

        profile:
          profilePage.profile,

        assistant:
          assistant.assistant,

        trainer:
          trainerPage.trainer,

        organizer:
          organizerPage.organizer,

        admin:
          adminPage.admin

      }

    });


  /*
  ---------------------------------------------------
  NOTIFICATIONS
  ---------------------------------------------------
  */

  router.setPages({

    notifications:
      async container => {

        container.innerHTML = `

          <section class="hero">

            <span class="badge red">
              NOTIFICATIONS
            </span>

            <h1>
              Notifications
            </h1>

            <p>
              Centre de notifications de la
              plateforme.
            </p>

          </section>


          <div class="card">

            <h2>
              Notifications
            </h2>

            <p class="muted">
              Le module de notifications sera
              connecté au système temps réel
              Supabase.
            </p>

          </div>

        `;
      },


    /*
    -------------------------------------------------
    SUPERVISION
    -------------------------------------------------
    */

    supervision:
      async container => {

        container.innerHTML = `

          <section class="hero">

            <span class="badge purple">
              SUPERVISION
            </span>

            <h1>
              Suivi des membres
            </h1>

            <p>
              Suivi des activités et de la
              progression des membres.
            </p>

          </section>


          <div class="card">

            <p class="muted">
              Cette interface est réservée
              aux responsables autorisés.
            </p>

          </div>

        `;
      },


    /*
    -------------------------------------------------
    CTF LIVE
    -------------------------------------------------
    */

    live:
      async container => {

        container.innerHTML = `

          <section class="hero">

            <span class="badge red">
              CTF LIVE
            </span>

            <h1>
              CTF en direct
            </h1>

            <p>
              Interface de supervision d'une
              compétition en cours.
            </p>

          </section>


          <div class="card">

            <p class="muted">
              Sélectionne un CTF depuis la
              section compétition.
            </p>


            <button
              class="btn primary"
              data-live-go
            >
              Ouvrir les CTF
            </button>

          </div>

        `;


        container
          .querySelector(
            "[data-live-go]"
          )
          ?.addEventListener(
            "click",
            () => go("ctf")
          );

      }

  });
};


/*
=====================================================
LAYOUT
=====================================================
*/

const createApplicationLayout =
  () => {

    layout =
      createLayout({

        el,

        toast,

        mountCyberBot:
          () =>
            assistant?.mountCyberBot?.(),

        refreshUnreadCount:
          async () => {

            /*
             * Le système de notifications
             * sera branché ici.
             */

          },

        setCyberBotContext,

        routeLabels,

        roles,

        go

      });

    return layout;
  };


/*
=====================================================
SESSION CONTROLLER
=====================================================
*/

const createApplicationSession =
  () => {

    sessionController =
      createSessionController({

        el,

        toast,

        shell:
          () =>
            layout?.shell?.(),

        go,

        appBaseUrl,

        routeLabels,

        roles,

        statusLabel

      });

    return sessionController;
  };


/*
=====================================================
AUTH SCREENS
=====================================================
*/

const createApplicationAuth =
  () => {

    authScreens =
      createAuthScreens({

        el,

        toast,

        landing,

        boot:
          () =>
            sessionController?.boot(),

        appBaseUrl

      });

    return authScreens;
  };


/*
=====================================================
INITIALISATION
=====================================================
*/

const initialize =
  async () => {

    try {


      /*
      ------------------------------------------------
      VÉRIFICATION DU DOM
      ------------------------------------------------
      */

      if (!el) {

        throw new Error(
          "Élément #app introuvable."
        );

      }


      /*
      ------------------------------------------------
      PAGES PUBLIQUES
      ------------------------------------------------
      */

      publicPages =
        createPublicPages({

          el,

          auth,

          isConfigured

        });


      /*
      ------------------------------------------------
      CONFIGURATION SUPABASE
      ------------------------------------------------
      */

      if (!isConfigured()) {

        setup();

        return;
      }


      /*
      ------------------------------------------------
      CLIENT SUPABASE
      ------------------------------------------------
      */

      console.log(
        "[CYBSEC] Étape 1/4 : création du client Supabase…"
      );

      const sb =
        createSupabase();

      console.log(
        "[CYBSEC] Étape 1/4 : OK."
      );


      /*
      ------------------------------------------------
      SESSION COURANTE
      ------------------------------------------------
      */

      console.log(
        "[CYBSEC] Étape 2/4 : vérification de la session…"
      );

      const {
        data,
        error
      } =
        await withTimeout(
          sb.auth.getSession(),
          10000,
          "Vérification de la session"
        );

      console.log(
        "[CYBSEC] Étape 2/4 : OK.",
        { hasSession: Boolean(data?.session) }
      );


      if (error) {

        console.error(
          "Erreur récupération session:",
          error
        );

        landing();

        return;
      }


      state.sess =
        data.session;


      /*
       * Ignore le tout premier événement
       * "SIGNED_IN" émis par Supabase juste
       * après l'abonnement ci-dessous lorsqu'une
       * session existe déjà : sans ce garde-fou,
       * boot() est déclenché deux fois en parallèle
       * (une fois ici via l'appel explicite, une
       * fois via cet événement redondant), ce qui
       * double toutes les requêtes réseau et peut
       * bloquer l'affichage final.
       */
      let ignoreInitialSignedIn =
        Boolean(state.sess);


      /*
      ------------------------------------------------
      AUTH
      ------------------------------------------------
      */

      createApplicationAuth();


      /*
      ------------------------------------------------
      SESSION CONTROLLER
      ------------------------------------------------
      */

      createApplicationSession();


      /*
      ------------------------------------------------
      ASSISTANT + PAGES
      ------------------------------------------------
      */

      createPages();


      /*
      ------------------------------------------------
      LAYOUT
      ------------------------------------------------
      */

      createApplicationLayout();


      /*
      ------------------------------------------------
      AUTH STATE CHANGE
      ------------------------------------------------
      */

      sb.auth.onAuthStateChange(
        (
          event,
          session
        ) => {

          state.sess =
            session;


          /*
          PASSWORD RECOVERY
          */

          if (
            event ===
            "PASSWORD_RECOVERY"
          ) {

            setTimeout(
              () => {

                authScreens
                  ?.recoveryScreen
                  ?.();

              },
              0
            );

            return;
          }


          /*
          SIGNED OUT
          */

          if (
            event ===
            "SIGNED_OUT"
          ) {

            state.me =
              null;

            assistant
              ?.removeCyberBot
              ?.();


            setTimeout(
              () =>
                landing(),
              0
            );

            return;
          }


          /*
          SIGNED IN
          */

          if (
            event ===
            "SIGNED_IN"
          ) {

            if (
              ignoreInitialSignedIn
            ) {

              ignoreInitialSignedIn =
                false;

              return;
            }

            setTimeout(
              () =>
                sessionController
                  ?.boot(),
              0
            );

          }

        }
      );


      /*
      ------------------------------------------------
      DÉMARRAGE
      ------------------------------------------------
      */

      console.log(
        "[CYBSEC] Étape 3/4 : écrans et layout créés."
      );

      if (state.sess) {

        console.log(
          "[CYBSEC] Étape 4/4 : lancement de boot()…"
        );

        await sessionController.boot();

        console.log(
          "[CYBSEC] Étape 4/4 : boot() terminé."
        );

      } else {

        /*
         * Vérification d'une invitation
         */

        const hasInvite =
          window.location.search.includes(
            "invite="
          ) ||
          window.location.hash.includes(
            "invite="
          );


        if (hasInvite) {

          auth("register");

        } else {

          landing();

        }

      }


    } catch (error) {

      console.error(
        "Erreur initialisation CYBSEC:",
        error
      );


      /*
      ------------------------------------------------
      ÉCRAN D'ERREUR
      ------------------------------------------------
      */

      if (el) {

        el.innerHTML = `

          <div
            class="boot"
            style="
              min-height:100vh;
              display:flex;
              align-items:center;
              justify-content:center;
              padding:30px;
            "
          >

            <div
              class="card"
              style="
                max-width:720px;
                width:100%;
              "
            >

              <span class="badge red">
                ERREUR INITIALISATION
              </span>


              <h1>
                Impossible de démarrer CYBSEC
              </h1>


              <p>
                ${esc(
                  errFr(error)
                )}
              </p>


              <button
                class="btn primary"
                onclick="location.reload()"
              >
                Recharger
              </button>

            </div>

          </div>

        `;

      }

    }

  };


/*
=====================================================
DÉMARRAGE DE L'APPLICATION
=====================================================
*/

initialize();