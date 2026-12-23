import { state } from "../core/state.js";
import { esc } from "../core/utils.js";
import { brandLogo } from "../components/branding.js";

const createPublicPages = ({
  el,
  auth,
  isConfigured
}) => {

  const setup = () => {
    el.innerHTML = `
      <section class="public-shell">

        <div class="auth-card">

          <div class="brand">
            <div class="logo">CC</div>

            <div>
              <strong>CYBER CLUB</strong>
              <small>Configuration Supabase</small>
            </div>
          </div>

          <div class="warning-box mt">

            <h3>
              Renseigne le fichier config.js
            </h3>

            <p>
              Exécute
              <span class="code">
                supabase/schema.sql
              </span>,
              puis ajoute l’URL du projet
              et la clé publique.
            </p>

          </div>

          <pre class="card">window.CYBERCLUB_CONFIG = {
  supabaseUrl: "https://xxxxx.supabase.co",
  supabaseKey: "sb_publishable_xxxxx"
};</pre>

        </div>

      </section>
    `;
  };

  const landing = () => {

    document.title =
      state.appState.club_name ||
      "Cyber Club";

    const clubName =
      state.appState.club_name ||
      "CYBSEC ENI";

    const tagline =
      state.appState.club_tagline ||
      "Plateforme de cybersécurité";

    const desc =
      state.appState.club_description ===
      "Apprends. Pratique. Capture le flag."
        ? "Apprenez. Pratiquez. Progressez."
        : (
            state.appState.club_description ||
            "Apprenez. Pratiquez. Progressez."
          );

    el.innerHTML = `
      <section class="public-shell landing-v3">

        <div class="landing-v3-bg"></div>

        <div class="landing-v3-container">

          <header class="landing-v3-header">

            <div class="brand">
              ${brandLogo()}

              <div>
                <strong>
                  ${esc(clubName)}
                </strong>

                <small>
                  ${esc(tagline)}
                </small>
              </div>
            </div>

            <nav class="landing-nav">
              <span>Le club</span>
              <span>Formation</span>
              <button
                class="landing-nav-button"
                id="publicCalendarNav"
                type="button"
              >
                Calendrier
              </button>
              <span>CTF</span>
              <span>Communauté</span>
            </nav>

            <button
              class="btn landing-login"
              id="loginTop"
            >
              Espace membre
            </button>

          </header>


          <main>

            <section class="landing-v3-hero">

              <div class="landing-v3-copy">

                <div class="landing-kicker">
                  <span class="kicker-line"></span>
                  CYBERSÉCURITÉ · ENI FIANARANTSOA
                </div>

                <h1>
                  La cybersécurité
                  <span>se pratique.</span>
                </h1>

                <p class="landing-description">
                  ${esc(desc)}
                  Une plateforme dédiée à
                  l'apprentissage technique,
                  à l'entraînement et aux
                  compétitions du club.
                </p>

                <div class="landing-v3-actions">

                  <button
                    class="btn landing-primary"
                    id="loginB"
                  >
                    Accéder à la plateforme
                    <span>→</span>
                  </button>

                  ${
                    state.appState.registrations_open
                      ? `
                        <button
                          class="btn landing-secondary"
                          id="regB"
                        >
                          Rejoindre le club
                        </button>
                      `
                      : `
                        <span class="landing-closed">
                          Inscriptions temporairement fermées
                        </span>
                      `
                  }

                </div>

                <div class="landing-meta">

                  <div>
                    <strong>01</strong>
                    <span>Apprendre</span>
                  </div>

                  <div>
                    <strong>02</strong>
                    <span>Pratiquer</span>
                  </div>

                  <div>
                    <strong>03</strong>
                    <span>Compétition</span>
                  </div>

                </div>

              </div>


              <div class="landing-terminal">

                <div class="terminal-window">

                  <div class="terminal-top">

                    <div class="terminal-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>

                    <span>
                      cybsec@eni:~
                    </span>

                    <span class="terminal-status">
                      ONLINE
                    </span>

                  </div>

                  <div class="terminal-body">

                    <div class="terminal-line">
                      <span class="terminal-prompt">$</span>
                      <span>whoami</span>
                    </div>

                    <div class="terminal-output">
                      CYBSEC ENI
                    </div>

                    <div class="terminal-line">
                      <span class="terminal-prompt">$</span>
                      <span>cat club.txt</span>
                    </div>

                    <div class="terminal-output muted-output">
                      Cybersecurity Student Community
                    </div>

                    <div class="terminal-line">
                      <span class="terminal-prompt">$</span>
                      <span>ls activities/</span>
                    </div>

                    <div class="terminal-files">
                      <span>training</span>
                      <span>ctf</span>
                      <span>workshops</span>
                      <span>research</span>
                    </div>

                    <div class="terminal-line terminal-last">
                      <span class="terminal-prompt">$</span>
                      <span class="cursor"></span>
                    </div>

                  </div>

                </div>

                <div class="terminal-caption">
                  <span>ENI · Fianarantsoa</span>
                  <span>CYBSEC</span>
                </div>

              </div>

            </section>


            <section class="landing-section" id="public-calendar">

              <div class="section-heading">

                <div>
                  <span class="section-label">
                    CALENDRIER
                  </span>

                  <h2>
                    Les rendez-vous du club.
                  </h2>
                </div>

                <p>
                  Formations, ateliers, réunions et
                  compétitions à venir. Le programme
                  est ouvert à tous.
                </p>

              </div>

              <div id="public-calendar-list" class="landing-calendar-list">
                <div class="card muted-card">
                  Chargement du calendrier…
                </div>
              </div>

            </section>

            <section class="landing-section">

              <div class="section-heading">

                <div>
                  <span class="section-label">
                    LE CLUB
                  </span>

                  <h2>
                    Apprendre au-delà de la théorie.
                  </h2>
                </div>

                <p>
                  Des activités orientées pratique
                  pour développer des compétences
                  en réseau, systèmes et cybersécurité.
                </p>

              </div>


              <div class="landing-feature-grid">

                <article class="landing-feature">
                  <span class="feature-number">01</span>
                  <h3>Formation</h3>
                  <p>
                    Cours, ressources et exercices
                    pour construire progressivement
                    des bases solides.
                  </p>
                  <span class="feature-arrow">↗</span>
                </article>

                <article class="landing-feature">
                  <span class="feature-number">02</span>
                  <h3>Entraînement</h3>
                  <p>
                    Challenges techniques pour
                    appliquer les notions dans des
                    environnements contrôlés.
                  </p>
                  <span class="feature-arrow">↗</span>
                </article>

                <article class="landing-feature">
                  <span class="feature-number">03</span>
                  <h3>CTF</h3>
                  <p>
                    Compétitions et challenges autour
                    du web, de la cryptographie,
                    du forensic et plus encore.
                  </p>
                  <span class="feature-arrow">↗</span>
                </article>

                <article class="landing-feature">
                  <span class="feature-number">04</span>
                  <h3>Communauté</h3>
                  <p>
                    Travail en équipe, partage de
                    connaissances et activités
                    entre étudiants.
                  </p>
                  <span class="feature-arrow">↗</span>
                </article>

              </div>

            </section>


            <section class="landing-join">

              <div>

                <span class="section-label">
                  ACCÈS MEMBRE
                </span>

                <h2>
                  Une plateforme réservée
                  à la communauté.
                </h2>

                <p>
                  L'accès se fait sur invitation
                  afin de conserver un espace de
                  travail adapté aux membres du club.
                </p>

              </div>


              <div class="landing-join-steps">

                <div>
                  <span>01</span>
                  <strong>Invitation</strong>
                  <small>
                    Recevez votre invitation individuelle.
                  </small>
                </div>

                <div>
                  <span>02</span>
                  <strong>Inscription</strong>
                  <small>
                    Créez votre compte avec le code reçu.
                  </small>
                </div>

                <div>
                  <span>03</span>
                  <strong>Validation</strong>
                  <small>
                    Votre compte est vérifié par le club.
                  </small>
                </div>

              </div>

            </section>

          </main>


          <footer class="landing-v3-footer">

            <div>
              <strong>
                ${esc(clubName)}
              </strong>

              <span>
                École Nationale d'Informatique
                · Fianarantsoa
              </span>
            </div>

            <span>
              Plateforme de cybersécurité
            </span>

          </footer>

        </div>

      </section>
    `;

    const loadPublicCalendar = async () => {
      const target =
        document.getElementById("public-calendar-list");

      if (!target) {
        return;
      }

      if (!state.sb) {
        target.innerHTML = `
          <div class="card muted-card">
            Le calendrier public est indisponible pour le moment.
          </div>
        `;
        return;
      }

      const now = new Date();

      const from =
        new Date(
          now.getTime() -
          30 * 24 * 60 * 60 * 1000
        );

      const to =
        new Date(
          now.getTime() +
          180 * 24 * 60 * 60 * 1000
        );

      const {
        data,
        error
      } = await state.sb.rpc(
        "get_calendar_events",
        {
          p_from: from.toISOString(),
          p_to: to.toISOString()
        }
      );

      if (error) {
        target.innerHTML = `
          <div class="card muted-card">
            Impossible de charger les événements du calendrier.
          </div>
        `;
        return;
      }

      const events =
        (data || [])
          .filter(
            event =>
              new Date(
                event.ends_at ||
                event.starts_at
              ).getTime() >=
              Date.now()
          )
          .sort(
            (a, b) =>
              new Date(a.starts_at) -
              new Date(b.starts_at)
          )
          .slice(0, 4);

      if (!events.length) {
        target.innerHTML = `
          <div class="card muted-card">
            Aucun événement à venir pour le moment.
          </div>
        `;
        return;
      }

      target.innerHTML = events
        .map(event => `
          <article class="landing-calendar-item">
            <div class="landing-calendar-date">
              <strong>
                ${new Date(event.starts_at).toLocaleDateString("fr-FR", {
                  day: "2-digit",
                  month: "short"
                })}
              </strong>
              <small>
                ${new Date(event.starts_at).toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </small>
            </div>

            <div class="landing-calendar-copy">
              <span class="badge ${event.event_type === "CTF" ? "red" : "cyan"}">
                ${esc(event.event_type || "ÉVÉNEMENT")}
              </span>
              <h3>${esc(event.title || "Événement")}</h3>
              <p>${esc(event.description || "")}</p>
              ${event.location ? `<small class="muted">📍 ${esc(event.location)}</small>` : ""}
            </div>
          </article>
        `)
        .join("");
    };

    const loginB =
      document.getElementById("loginB");

    const loginTop =
      document.getElementById("loginTop");

    const regB =
      document.getElementById("regB");

    const publicCalendarNav =
      document.getElementById("publicCalendarNav");

    loginB.onclick =
      () => auth("login");

    loginTop.onclick =
      () => auth("login");

    if (regB) {
      regB.onclick =
        () => auth("register");
    }

    if (publicCalendarNav) {
      publicCalendarNav.onclick =
        () => {
          const section =
            document.getElementById("public-calendar");

          section?.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        };
    }

    loadPublicCalendar();
  };

  return {
    setup,
    landing
  };
};

export {
  createPublicPages
};