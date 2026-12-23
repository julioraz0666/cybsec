import { state } from "../core/state.js";
import {
  esc,
  errFr,
  fmt,
  empty,
  table
} from "../core/utils.js";

const createArchivesPage = ({
  toast
}) => {

  const archives = async container => {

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
      "get_ctf_archives"
    );

    if (error) {
      throw error;
    }

    const rows =
      data || [];

    container.innerHTML = `
      <section class="hero">

        <h1>
          Archives CTF
        </h1>

        <p>
          Retrouve les compétitions terminées,
          leur classement final, les défis
          et les premières résolutions.
        </p>

      </section>

      <div class="grid cols2">

        ${
          rows.length
            ? rows
                .map(
                  row => `
                    <div class="card">

                      <div class="between">

                        <div>

                          <span class="badge red">
                            TERMINÉ
                          </span>

                          <h2>
                            ${esc(
                              row.title
                            )}
                          </h2>

                        </div>

                        <span class="badge">
                          ${esc(
                            row.season_title ||
                            "Sans saison"
                          )}
                        </span>

                      </div>

                      <p>
                        ${esc(
                          row.description ||
                          ""
                        )}
                      </p>

                      <small class="muted">
                        ${fmt(
                          row.starts_at
                        )}
                        →
                        ${fmt(
                          row.ends_at
                        )}
                      </small>

                      <div
                        class="grid cols4 mt"
                      >

                        <div>
                          <strong>
                            ${row.challenge_count}
                          </strong>
                          <small class="muted">
                            Défis
                          </small>
                        </div>

                        <div>
                          <strong>
                            ${row.participant_count}
                          </strong>
                          <small class="muted">
                            Participants
                          </small>
                        </div>

                        <div>
                          <strong>
                            ${row.solve_count}
                          </strong>
                          <small class="muted">
                            Résolutions
                          </small>
                        </div>

                        <div>
                          <strong>
                            ${
                              row.leaderboard_visible &&
                              row.winner_username
                                ? "@" +
                                  esc(
                                    row.winner_username
                                  )
                                : "—"
                            }
                          </strong>
                          <small class="muted">
                            Vainqueur
                          </small>
                        </div>

                      </div>

                      ${
                        !row.leaderboard_visible
                          ? `
                            <div class="notice mt">

                              <strong>
                                Classement masqué
                              </strong>

                              <p>
                                Le Formateur ou
                                l’Admin a retiré
                                ce classement de
                                l’affichage public.
                              </p>

                            </div>
                          `
                          : ""
                      }

                      <button
                        class="btn primary mt"
                        data-archive="${esc(
                          row.event_id
                        )}"
                      >
                        Voir l’archive
                      </button>

                    </div>
                  `
                )
                .join("")
            : `
              <div class="card">
                ${empty(
                  "Aucun CTF archivé pour le moment."
                )}
              </div>
            `
        }

      </div>
    `;

    container
      .querySelectorAll(
        "[data-archive]"
      )
      .forEach(button => {

        button.onclick =
          () =>
            openArchive(
              button.dataset.archive
            );
      });
  };

  const openArchive = async id => {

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
      "get_ctf_archive",
      {
        p_event: id
      }
    );

    if (error) {

      toast(
        errFr(error)
      );

      return;
    }

    const container =
      document.getElementById(
        "content"
      );

    const event =
      data?.event || {};

    const stats =
      data?.stats || {};

    const leaderboard =
      data?.leaderboard || [];

    const challenges =
      data?.challenges || [];

    const top =
      leaderboard.slice(
        0,
        3
      );

    /*
     * Podium.
     */
    const podium =
      top.length
        ? `
          <div class="grid cols3 mt">

            ${top
              .map(
                (item, index) => `
                  <div class="card">

                    <span
                      class="badge ${
                        index === 0
                          ? "yellow"
                          : index === 1
                            ? "cyan"
                            : "purple"
                      }"
                    >
                      ${
                        index === 0
                          ? "1er"
                          : index === 1
                            ? "2e"
                            : "3e"
                      }
                    </span>

                    <h2>
                      @${esc(
                        item.username
                      )}
                    </h2>

                    <p>
                      <strong>
                        ${esc(
                          item.score
                        )}
                        pts
                      </strong>

                      •

                      ${esc(
                        item.solves
                      )}
                      défi(s)
                    </p>

                  </div>
                `
              )
              .join("")}

          </div>
        `
        : "";

    /*
     * Classement.
     */
    const ranking =
      event.leaderboard_visible
        ? table(
            "Classement final",
            [
              "#",
              "Pseudo",
              "Résolus",
              "Score",
              "XP"
            ],
            leaderboard.map(
              item => [
                item.rank,
                "@" +
                  item.username,
                item.solves,
                item.score,
                item.xp
              ]
            )
          )
        : `
          <div class="card mt">

            <h2>
              Classement final
            </h2>

            <p>
              Ce classement a été masqué
              manuellement par le Formateur
              ou l’Admin.
            </p>

          </div>
        `;

    /*
     * Défis archivés.
     */
    const challengeRows =
      challenges.map(
        challenge => [
          challenge.title,
          challenge.category,
          challenge.difficulty,
          challenge.base_points,
          challenge.solve_count
        ]
      );

    const challengeTable =
      challengeRows.length
        ? table(
            "Défis",
            [
              "Défi",
              "Catégorie",
              "Difficulté",
              "Points",
              "Résolutions"
            ],
            challengeRows
          )
        : `
          <div class="card mt">
            ${empty(
              "Aucun défi archivé."
            )}
          </div>
        `;

    /*
     * Statistiques générales.
     */
    const statsHtml = `
      <div class="grid cols4 mt">

        <div class="card">

          <strong>
            ${stats.challenge_count ?? 0}
          </strong>

          <small class="muted">
            Défis
          </small>

        </div>

        <div class="card">

          <strong>
            ${stats.participant_count ?? 0}
          </strong>

          <small class="muted">
            Participants
          </small>

        </div>

        <div class="card">

          <strong>
            ${stats.solve_count ?? 0}
          </strong>

          <small class="muted">
            Résolutions
          </small>

        </div>

        <div class="card">

          <strong>
            ${stats.total_points ?? 0}
          </strong>

          <small class="muted">
            Points distribués
          </small>

        </div>

      </div>
    `;

    container.innerHTML = `
      <button
        class="btn ghost"
        id="backArchives"
      >
        ← Archives
      </button>

      <section class="hero mt">

        <span class="badge red">
          TERMINÉ
        </span>

        <h1>
          ${esc(
            event.title ||
            "Archive CTF"
          )}
        </h1>

        <p>
          ${esc(
            event.description ||
            ""
          )}
        </p>

        <small class="muted">
          ${fmt(
            event.starts_at
          )}
          →
          ${fmt(
            event.ends_at
          )}
        </small>

      </section>

      ${statsHtml}

      ${podium}

      ${ranking}

      ${challengeTable}
    `;

    const back =
      container.querySelector(
        "#backArchives"
      );

    if (back) {
      back.onclick =
        () =>
          archives(
            container
          );
    }
  };

  return {
    archives,
    openArchive
  };
};

export {
  createArchivesPage
};