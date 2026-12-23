import { state } from "../core/state.js";
import {
  esc,
  errFr,
  empty,
  table
} from "../core/utils.js";

const categoryLabel = value =>
  ({
    web: "Web",
    crypto: "Cryptographie",
    forensics: "Forensics",
    steganography: "Stéganographie",
    reverse: "Reverse",
    pwn: "Pwn",
    osint: "OSINT",
    network: "Réseau",
    misc: "Divers"
  }[value] || value || "Autre");

const createStatisticsPage = ({
  setCyberBotContext
}) => {

  const ensureStatsStyles = () => {

    if (
      document.getElementById(
        "personalStatsStyles"
      )
    ) {
      return;
    }

    const st =
      document.createElement(
        "style"
      );

    st.id =
      "personalStatsStyles";

    st.textContent = `
      .stats-bars {
        display: grid;
        gap: 12px;
      }

      .stats-bar-row {
        display: grid;
        grid-template-columns:
          minmax(115px, 1fr)
          3fr
          auto;
        gap: 10px;
        align-items: center;
      }

      .stats-bar-track {
        height: 10px;
        border-radius: 999px;
        background:
          rgba(255,255,255,.08);
        overflow: hidden;
      }

      .stats-bar-fill {
        height: 100%;
        border-radius: 999px;
        background:
          linear-gradient(
            90deg,
            #5cc8ff,
            #7b61ff
          );
      }

      .week-chart {
        display: flex;
        align-items: flex-end;
        gap: 9px;
        height: 190px;
        padding-top: 18px;
      }

      .week-col {
        flex: 1;
        min-width: 38px;
        text-align: center;
      }

      .week-stack {
        height: 135px;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        gap: 2px;
      }

      .week-seg {
        width: 9px;
        border-radius:
          5px 5px 2px 2px;
        background: #5cc8ff;
        min-height: 2px;
      }

      .week-seg.lesson {
        background: #8c72ff;
      }

      .week-seg.quiz {
        background: #61d99b;
      }

      .week-label {
        font-size: 11px;
        color:
          var(--muted,#8fa1bd);
        margin-top: 6px;
      }

      .stats-rank {
        font-size: 34px;
        font-weight: 800;
      }

      .progress-line {
        height: 8px;
        background:
          rgba(255,255,255,.08);
        border-radius: 999px;
        overflow: hidden;
        margin-top: 7px;
      }

      .progress-line span {
        display: block;
        height: 100%;
        background:
          linear-gradient(
            90deg,
            #61d99b,
            #5cc8ff
          );
      }

      @media(max-width:700px) {

        .stats-bar-row {
          grid-template-columns: 1fr;
        }

        .week-chart {
          overflow-x: auto;
        }

        .week-col {
          min-width: 52px;
        }
      }
    `;

    document.head.appendChild(st);
  };

  const statistics =
    async container => {

      ensureStatsStyles();

      const sb = state.sb;

      if (!sb) {
        throw new Error(
          "Client Supabase non initialisé."
        );
      }

      const {
        data,
        error
      } = await sb.rpc(
        "get_my_statistics"
      );

      if (error) {

        container.innerHTML = `
          <div class="card">

            <h2>
              Statistiques indisponibles
            </h2>

            <p>
              ${esc(
                errFr(error)
              )}
            </p>

          </div>
        `;

        return;
      }

      const d =
        data || {};

      const s =
        d.summary || {};

      const cats =
        d.categories || [];

      const weeks =
        d.weekly_activity || [];

      const courses =
        d.courses || [];

      const ctfs =
        d.ctf_history || [];

      const maxCat =
        Math.max(
          1,
          ...cats.map(
            x =>
              Number(
                x.solves
              ) || 0
          )
        );

      const catHtml =
        cats
          .map(
            x => {

              const solves =
                Number(
                  x.solves
                ) || 0;

              const width =
                Math.max(
                  4,
                  solves *
                    100 /
                    maxCat
                );

              return `
                <div
                  class="stats-bar-row"
                >

                  <strong>
                    ${esc(
                      categoryLabel(
                        x.category
                      )
                    )}
                  </strong>

                  <div
                    class="stats-bar-track"
                  >

                    <div
                      class="stats-bar-fill"
                      style="
                        width:${width}%
                      "
                    ></div>

                  </div>

                  <span>
                    ${esc(
                      x.solves
                    )}
                    défis •
                    ${esc(
                      x.points
                    )}
                    pts
                  </span>

                </div>
              `;
            }
          )
          .join("")
        ||
        empty(
          "Aucun défi résolu pour le moment."
        );

      const maxWeek =
        Math.max(
          1,
          ...weeks.map(
            x =>
              (Number(
                x.solves
              ) || 0) +
              (Number(
                x.lessons
              ) || 0) +
              (Number(
                x.quizzes
              ) || 0)
          )
        );

      const weekHtml =
        weeks
          .map(x => {

            const solves =
              Number(
                x.solves
              ) || 0;

            const lessons =
              Number(
                x.lessons
              ) || 0;

            const quizzes =
              Number(
                x.quizzes
              ) || 0;

            const total =
              solves +
              lessons +
              quizzes;

            const h =
              Math.max(
                2,
                Math.round(
                  total *
                    120 /
                    maxWeek
                )
              );

            const date =
              new Date(
                x.week_start
              );

            const label =
              date.toLocaleDateString(
                "fr-FR",
                {
                  day: "2-digit",
                  month: "2-digit"
                }
              );

            const divisor =
              Math.max(
                1,
                total
              );

            return `
              <div
                class="week-col"
              >

                <div
                  class="week-stack"
                  title="${esc(
                    `${solves} défis, ${lessons} leçons, ${quizzes} quiz`
                  )}"
                >

                  <div
                    class="week-seg"
                    style="
                      height:${Math.max(
                        2,
                        h *
                          solves /
                          divisor
                      )}px
                    "
                  ></div>

                  <div
                    class="week-seg lesson"
                    style="
                      height:${Math.max(
                        2,
                        h *
                          lessons /
                          divisor
                      )}px
                    "
                  ></div>

                  <div
                    class="week-seg quiz"
                    style="
                      height:${Math.max(
                        2,
                        h *
                          quizzes /
                          divisor
                      )}px
                    "
                  ></div>

                </div>

                <div
                  class="week-label"
                >
                  ${esc(label)}
                </div>

              </div>
            `;
          })
          .join("");

      const courseHtml =
        courses
          .map(
            x => {

              const progress =
                Math.max(
                  0,
                  Math.min(
                    100,
                    Number(
                      x.progress
                    ) || 0
                  )
                );

              return `
                <div
                  class="lesson"
                >

                  <div
                    class="between"
                  >

                    <strong>
                      ${esc(
                        x.title
                      )}
                    </strong>

                    <span>
                      ${esc(
                        x.completed
                      )}
                      /
                      ${esc(
                        x.total
                      )}
                      •
                      ${esc(
                        x.progress
                      )}%
                    </span>

                  </div>

                  <div
                    class="progress-line"
                  >

                    <span
                      style="
                        width:${progress}%
                      "
                    ></span>

                  </div>

                </div>
              `;
            }
          )
          .join("")
        ||
        empty(
          "Aucun cours publié."
        );

      const best =
        cats[0];

      const stat =
        (icon, label, value) => `
          <div class="card">

            <span class="muted">
              ${esc(label)}
            </span>

            <div
              class="stat"
            >
              ${esc(value)}
            </div>

          </div>
        `;

      container.innerHTML = `

        <section class="hero">

          <span class="badge cyan">
            Progression personnelle
          </span>

          <h1>
            Mes statistiques
          </h1>

          <p>
            Une vue privée de ta progression
            pédagogique et de tes performances CTF.
          </p>

        </section>

        <div class="grid cols4">

          ${stat(
            "XP",
            "XP",
            s.xp || 0
          )}

          ${stat(
            "Niveau",
            "Niveau",
            s.level || 1
          )}

          ${stat(
            "Défis résolus",
            "Défis résolus",
            s.solves || 0
          )}

          ${stat(
            "Badges",
            "Badges",
            s.badges || 0
          )}

        </div>

        <div class="grid cols4 mt">

          ${stat(
            "Leçons",
            "Leçons",
            `${s.lessons_completed || 0}/${s.lessons_total || 0}`
          )}

          ${stat(
            "Quiz réussis",
            "Quiz réussis",
            `${s.quizzes_passed || 0}/${s.quizzes_attempted || 0}`
          )}

          ${stat(
            "Premiers sangs",
            "Premiers sangs",
            s.first_bloods || 0
          )}

          ${stat(
            "Victoires CTF",
            "Victoires CTF",
            s.ctf_wins || 0
          )}

        </div>

        <div class="grid cols3 mt">

          <div class="card">

            <span class="muted">
              Rang entraînement
            </span>

            <div
              class="stats-rank"
            >
              #${esc(
                s.training_rank ||
                "—"
              )}
            </div>

            <small>
              ${esc(
                s.training_score ||
                0
              )}
              points d'entraînement
            </small>

          </div>

          <div class="card">

            <span class="muted">
              Rang XP global
            </span>

            <div
              class="stats-rank"
            >
              #${esc(
                s.xp_rank ||
                "—"
              )}
            </div>

            <small>
              ${esc(
                s.xp || 0
              )}
              XP
            </small>

          </div>

          <div class="card">

            <span class="muted">
              Meilleure catégorie
            </span>

            <div class="stat">

              ${
                best
                  ? esc(
                      categoryLabel(
                        best.category
                      )
                    )
                  : "—"
              }

            </div>

            <small>

              ${
                best
                  ? `${esc(
                      best.solves
                    )} résolutions • ${esc(
                      best.points
                    )} pts`
                  : "Commence un défi pour obtenir une spécialité."
              }

            </small>

          </div>

        </div>

        <div class="grid cols2 mt">

          <div class="card">

            <h2>
              Répartition par catégorie
            </h2>

            <div
              class="stats-bars mt"
            >
              ${catHtml}
            </div>

          </div>

          <div class="card">

            <h2>
              Activité — 8 dernières semaines
            </h2>

            <div
              class="week-chart"
            >
              ${weekHtml}
            </div>

            <div class="actions">

              <span class="badge cyan">
                Défis
              </span>

              <span class="badge purple">
                Leçons
              </span>

              <span class="badge green">
                Quiz
              </span>

            </div>

          </div>

        </div>

        <div class="grid cols2 mt">

          <div class="card">

            <h2>
              Progression dans les cours
            </h2>

            ${courseHtml}

          </div>

          <div>

            ${table(
              "Historique CTF",
              [
                "CTF",
                "Rang",
                "Résolutions",
                "Score"
              ],
              ctfs.map(
                x => [
                  x.title,
                  `#${x.rank}/${x.participants}`,
                  x.solves,
                  x.score
                ]
              )
            )}

          </div>

        </div>
      `;

      if (
        typeof setCyberBotContext ===
        "function"
      ) {

        setCyberBotContext({
          page: "statistics",

          statistics: {
            summary: s,
            categories:
              cats.slice(
                0,
                8
              )
          }
        });
      }
    };

  return {
    statistics
  };
};

export {
  createStatisticsPage
};