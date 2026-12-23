import { state } from "../core/state.js";

import {
  esc,
  fmt,
  countdownValue
} from "../core/utils.js";


const calendarTypeLabels = {
  TRAINING: "Formation",
  MEETING: "Réunion",
  WORKSHOP: "Atelier",
  OTHER: "Autre",
  CTF: "CTF"
};


const calendarTypeLabel = value =>
  calendarTypeLabels[value] ||
  value ||
  "Événement";


const bindCountdowns = root => {

  root
    .querySelectorAll("[data-countdown]")
    .forEach(node => {

      const update = () => {

        if (!document.body.contains(node)) {

          clearInterval(timer);

          return;
        }


        node.textContent =
          countdownValue(
            node.dataset.start,
            node.dataset.end || null
          );

      };


      update();


      const timer =
        setInterval(
          update,
          1000
        );

    });

};


const createDashboard = ({
  go,
  openEvent
}) => {

  const dashboard = async c => {

    const sb = state.sb;
    const me = state.me;


    if (!sb || !me) {

      throw new Error(
        "Session utilisateur non disponible."
      );

    }


    const now =
      new Date();


    const future =
      new Date(
        now.getTime() +
        90 *
        24 *
        60 *
        60 *
        1000
      );


    let [
      { data: p },
      { data: s },
      { data: a },
      { data: e },
      { data: t },
      { data: cal }
    ] = await Promise.all([

      sb
        .from("lesson_progress")
        .select("lesson_id")
        .eq(
          "user_id",
          me.id
        ),

      sb
        .from("solves")
        .select(
          "points,event_id"
        )
        .eq(
          "user_id",
          me.id
        ),

      sb
        .from("announcements")
        .select("*")
        .order(
          "pinned",
          {
            ascending: false
          }
        )
        .order(
          "created_at",
          {
            ascending: false
          }
        )
        .limit(3),

      sb
        .from("ctf_events")
        .select("*")
        .eq(
          "is_open",
          true
        )
        .limit(1),

      sb.rpc(
        "get_my_team"
      ),

      sb.rpc(
        "get_calendar_events",
        {
          p_from:
            now.toISOString(),

          p_to:
            future.toISOString()
        }
      )

    ]);


    p = p || [];
    s = s || [];
    a = a || [];
    cal = cal || [];


    const active =
      e?.[0] || null;


    /*
     * Les points d'entraînement
     * excluent les solves liés à
     * un événement CTF.
     */

    const trainingScore =
      s
        .filter(
          x => !x.event_id
        )
        .reduce(
          (total, x) =>
            total +
            Number(
              x.points || 0
            ),
          0
        );


    const totalScore =
      s.reduce(
        (total, x) =>
          total +
          Number(
            x.points || 0
          ),
        0
      );


    const solvedCount =
      s.length;


    const upcoming =
      cal
        .filter(x => {

          const end =
            x.ends_at ||
            x.starts_at;

          return (
            new Date(end)
              .getTime() >
            Date.now()
          );

        })
        .sort(
          (x, y) =>
            new Date(
              x.starts_at
            ).getTime() -
            new Date(
              y.starts_at
            ).getTime()
        )[0];


    const teamName =
      t?.team?.name ||
      "Aucune équipe";


    const teamDescription =
      t?.team?.description ||
      "";


    const nextEventCard =
      upcoming
        ? `

          <section
            class="dashboard-event-card"
          >

            <div
              class="dashboard-event-main"
            >

              <div
                class="dashboard-section-label"
              >
                ${esc(
                  calendarTypeLabel(
                    upcoming.event_type
                  )
                )}
              </div>


              <h2>
                ${esc(
                  upcoming.title
                )}
              </h2>


              ${
                upcoming.description
                  ? `
                    <p>
                      ${esc(
                        upcoming.description
                      )}
                    </p>
                  `
                  : ""
              }


              <div
                class="dashboard-event-meta"
              >

                <span>
                  ${fmt(
                    upcoming.starts_at
                  )}
                </span>

                ${
                  upcoming.location
                    ? `
                      <span>
                        ${esc(
                          upcoming.location
                        )}
                      </span>
                    `
                    : ""
                }

              </div>

            </div>


            <div
              class="dashboard-countdown"
            >

              <span
                class="dashboard-countdown-label"
              >
                PROCHAIN RENDEZ-VOUS
              </span>

              <strong
                data-countdown
                data-start="${esc(
                  upcoming.starts_at
                )}"
                data-end="${esc(
                  upcoming.ends_at || ""
                )}"
              ></strong>

            </div>


            <button
              class="btn secondary mt"
              id="dashCalendar"
            >
              Voir le calendrier
            </button>

          </section>

        `
        : `

          <section
            class="dashboard-event-card"
          >

            <div
              class="dashboard-event-main"
            >

              <div
                class="dashboard-section-label"
              >
                CALENDRIER
              </div>


              <h2>
                Aucun événement programmé
              </h2>


              <p>
                Aucun événement n'est actuellement
                prévu dans les 90 prochains jours.
              </p>

            </div>


            <button
              class="btn secondary mt"
              id="dashCalendar"
            >
              Voir le calendrier
            </button>

          </section>

        `;


    const ctfCard =
      active
        ? `

          <section
            class="dashboard-ctf-card"
          >

            <div
              class="dashboard-card-top"
            >

              <span
                class="dashboard-status-live"
              >
                OUVERT
              </span>

              <span
                class="dashboard-card-index"
              >
                CTF
              </span>

            </div>


            <h2>
              ${esc(active.title)}
            </h2>


            ${
              active.description
                ? `
                  <p>
                    ${esc(
                      active.description
                    )}
                  </p>
                `
                : `
                  <p>
                    Le CTF hebdomadaire
                    est actuellement ouvert.
                  </p>
                `
            }


            <button
              class="btn primary mt"
              data-open-event="${esc(
                active.id
              )}"
            >
              Accéder au CTF
            </button>

          </section>

        `
        : `

          <section
            class="dashboard-ctf-card
                   dashboard-ctf-closed"
          >

            <div
              class="dashboard-card-top"
            >

              <span
                class="dashboard-section-label"
              >
                CTF HEBDOMADAIRE
              </span>

              <span
                class="dashboard-card-index"
              >
                CTF
              </span>

            </div>


            <h2>
              Aucun CTF ouvert
            </h2>


            <p>
              Le prochain événement apparaîtra
              ici dès son ouverture.
            </p>


            <button
              class="btn secondary mt"
              id="dashArchives"
            >
              Voir les archives
            </button>

          </section>

        `;


    const announcements =
      a.length
        ? a
            .map(
              (x, index) => `

                <article
                  class="dashboard-announcement"
                >

                  <div
                    class="dashboard-announcement-number"
                  >
                    ${String(
                      index + 1
                    ).padStart(2, "0")}
                  </div>


                  <div
                    class="dashboard-announcement-content"
                  >

                    <div
                      class="dashboard-announcement-head"
                    >

                      ${
                        x.pinned
                          ? `
                            <span
                              class="dashboard-pinned"
                            >
                              ÉPINGLÉ
                            </span>
                          `
                          : ""
                      }


                      <span
                        class="dashboard-announcement-date"
                      >
                        ${fmt(
                          x.created_at
                        )}
                      </span>

                    </div>


                    <h3>
                      ${esc(x.title)}
                    </h3>


                    <p>
                      ${esc(x.body)}
                    </p>

                  </div>

                </article>

              `
            )
            .join("")
        : `

          <div
            class="dashboard-empty"
          >
            Aucune annonce pour le moment.
          </div>

        `;


    const teamCard =
      t?.team
        ? `

          <div
            class="dashboard-team-content"
          >

            <div
              class="dashboard-team-mark"
            >
              ${esc(
                teamName
                  .substring(0, 2)
                  .toUpperCase()
              )}
            </div>


            <div>

              <span
                class="dashboard-section-label"
              >
                ÉQUIPE
              </span>


              <h3>
                ${esc(teamName)}
              </h3>


              ${
                teamDescription
                  ? `
                    <p>
                      ${esc(
                        teamDescription
                      )}
                    </p>
                  `
                  : `
                    <p>
                      Ton équipe est prête
                      pour les prochains challenges.
                    </p>
                  `
              }

            </div>

          </div>


          <button
            class="btn secondary mt"
            id="dashTeam"
          >
            Voir mon équipe
          </button>

        `
        : `

          <div
            class="dashboard-team-content"
          >

            <div
              class="dashboard-team-mark"
            >
              —
            </div>


            <div>

              <span
                class="dashboard-section-label"
              >
                ÉQUIPE
              </span>


              <h3>
                Tu n'as pas encore d'équipe
              </h3>


              <p>
                Rejoins ou crée une équipe
                pour participer aux activités
                collectives.
              </p>

            </div>

          </div>


          <button
            class="btn secondary mt"
            id="dashTeam"
          >
            Voir les équipes
          </button>

        `;


    c.innerHTML = `

      <div class="dashboard-v2">


        <section
          class="dashboard-welcome"
        >

          <div>

            <span
              class="dashboard-kicker"
            >
              ESPACE MEMBRE · CYBSEC ENI
            </span>


            <h1>
              Bonjour,
              <span>
                @${esc(me.username)}
              </span>
            </h1>


            <p>
              Continue ton parcours
              en cybersécurité.
              Apprends, pratique et progresse
              à ton rythme.
            </p>

          </div>


          <div
            class="dashboard-profile-summary"
          >

            <span
              class="dashboard-level-label"
            >
              NIVEAU
            </span>


            <strong>
              ${esc(me.level)}
            </strong>


            <span>
              ${esc(me.xp)} XP
            </span>

          </div>

        </section>


        <section
          class="dashboard-stats"
        >

          <div class="dashboard-stat">

            <span
              class="dashboard-stat-index"
            >
              01
            </span>

            <div>

              <span
                class="dashboard-stat-label"
              >
                LEÇONS
              </span>

              <strong>
                ${p.length}
              </strong>

              <small>
                terminées
              </small>

            </div>

          </div>


          <div class="dashboard-stat">

            <span
              class="dashboard-stat-index"
            >
              02
            </span>

            <div>

              <span
                class="dashboard-stat-label"
              >
                RÉSOLUTIONS
              </span>

              <strong>
                ${solvedCount}
              </strong>

              <small>
                challenges résolus
              </small>

            </div>

          </div>


          <div class="dashboard-stat">

            <span
              class="dashboard-stat-index"
            >
              03
            </span>

            <div>

              <span
                class="dashboard-stat-label"
              >
                XP
              </span>

              <strong>
                ${esc(me.xp)}
              </strong>

              <small>
                niveau ${esc(me.level)}
              </small>

            </div>

          </div>


          <div class="dashboard-stat">

            <span
              class="dashboard-stat-index"
            >
              04
            </span>

            <div>

              <span
                class="dashboard-stat-label"
              >
                ENTRAÎNEMENT
              </span>

              <strong>
                ${trainingScore}
              </strong>

              <small>
                points
              </small>

            </div>

          </div>

        </section>


        <section
          class="dashboard-main-grid"
        >

          ${nextEventCard}

          ${ctfCard}

        </section>


        <section
          class="dashboard-lower-grid"
        >

          <section
            class="dashboard-panel"
          >

            <div
              class="dashboard-panel-header"
            >

              <div>

                <span
                  class="dashboard-section-label"
                >
                  MON PARCOURS
                </span>

                <h2>
                  Progression actuelle
                </h2>

              </div>


              <span
                class="dashboard-panel-value"
              >
                ${p.length}
                leçon${p.length > 1 ? "s" : ""}
              </span>

            </div>


            <div
              class="dashboard-progress-line"
            >

              <span
                style="width:${Math.min(
                  p.length * 5,
                  100
                )}%"
              ></span>

            </div>


            <div
              class="dashboard-progress-meta"
            >

              <span>
                ${p.length}
                leçon${p.length > 1 ? "s" : ""}
                terminée${p.length > 1 ? "s" : ""}
              </span>


              <button
                class="btn ghost"
                id="dashCourses"
              >
                Continuer les cours
              </button>

            </div>

          </section>


          <section
            class="dashboard-panel"
          >

            <div
              class="dashboard-panel-header"
            >

              <div>

                <span
                  class="dashboard-section-label"
                >
                  SCORE
                </span>

                <h2>
                  Activité CTF
                </h2>

              </div>


              <span
                class="dashboard-panel-value"
              >
                ${totalScore} pts
              </span>

            </div>


            <div
              class="dashboard-score-row"
            >

              <div>
                <strong>
                  ${solvedCount}
                </strong>

                <span>
                  résolution${solvedCount > 1 ? "s" : ""}
                </span>
              </div>


              <div>
                <strong>
                  ${trainingScore}
                </strong>

                <span>
                  pts entraînement
                </span>
              </div>


              <div>
                <strong>
                  ${esc(me.xp)}
                </strong>

                <span>
                  XP total
                </span>
              </div>

            </div>


            <button
              class="btn ghost"
              id="dashStats"
            >
              Voir mes statistiques
            </button>

          </section>

        </section>


        <section
          class="dashboard-team-panel"
        >

          ${teamCard}

        </section>


        <section
          class="dashboard-announcements"
        >

          <div
            class="dashboard-panel-header"
          >

            <div>

              <span
                class="dashboard-section-label"
              >
                ACTUALITÉS
              </span>

              <h2>
                Dernières annonces
              </h2>

            </div>


            <button
              class="btn ghost"
              id="dashAnnouncements"
            >
              Toutes les annonces
            </button>

          </div>


          <div
            class="dashboard-announcement-list"
          >
            ${announcements}
          </div>

        </section>

      </div>

    `;


    /*
     * Actions du dashboard
     */

    c
      .querySelectorAll(
        "[data-open-event]"
      )
      .forEach(button => {

        button.onclick =
          () =>
            openEvent(
              button.dataset.openEvent
            );

      });


    const dashCalendar =
      c.querySelector(
        "#dashCalendar"
      );

    if (dashCalendar) {

      dashCalendar.onclick =
        () =>
          go("calendar");

    }


    const dashArchives =
      c.querySelector(
        "#dashArchives"
      );

    if (dashArchives) {

      dashArchives.onclick =
        () =>
          go("archives");

    }


    const dashTeam =
      c.querySelector(
        "#dashTeam"
      );

    if (dashTeam) {

      dashTeam.onclick =
        () =>
          go("teams");

    }


    const dashCourses =
      c.querySelector(
        "#dashCourses"
      );

    if (dashCourses) {

      dashCourses.onclick =
        () =>
          go("courses");

    }


    const dashStats =
      c.querySelector(
        "#dashStats"
      );

    if (dashStats) {

      dashStats.onclick =
        () =>
          go("statistics");

    }


    const dashAnnouncements =
      c.querySelector(
        "#dashAnnouncements"
      );

    if (dashAnnouncements) {

      dashAnnouncements.onclick =
        () =>
          go("announcements");

    }


    bindCountdowns(c);

  };


  return {
    dashboard
  };

};


export {
  createDashboard
};