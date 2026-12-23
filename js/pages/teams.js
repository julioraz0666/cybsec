import { state } from "../core/state.js";
import {
  esc,
  errFr,
  empty,
  copyText
} from "../core/utils.js";

const createTeamsPage = ({
  toast
}) => {

  const teams = async container => {

    const sb = state.sb;
    const me = state.me;

    if (!sb || !me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    const [
      {
        data: mine,
        error: mineError
      },
      {
        data: all
      }
    ] = await Promise.all([
      sb.rpc("get_my_team"),
      sb.rpc("list_teams")
    ]);

    if (mineError) {
      throw mineError;
    }

    /*
     * L'utilisateur appartient déjà à une équipe.
     */
    if (mine) {

      const isCaptain =
        Boolean(
          mine.is_captain ||
          mine.team?.captain_id === me.id
        );

      container.innerHTML = `
        <section class="hero">

          <div class="between">

            <div>

              <h1>
                ${esc(
                  mine.team.name
                )}
              </h1>

              <p>
                ${esc(
                  mine.team.description || ""
                )}
              </p>

            </div>

            ${
              isCaptain
                ? `
                  <span class="badge purple">
                    CAPITAINE
                  </span>
                `
                : ""
            }

          </div>

          <div class="team-code-box mt">

            <div>

              <small class="muted">
                Code d’invitation de l’équipe
              </small>

              <code>
                ${esc(
                  mine.team.join_code
                )}
              </code>

            </div>

            <button
              class="btn primary"
              id="copyTeamCode"
            >
              Copier le code
            </button>

          </div>

        </section>

        <div class="card">

          <div class="between">

            <h2>
              Membres
            </h2>

            <span class="badge">
              ${(mine.members || []).length}
              membre(s)
            </span>

          </div>

          ${
            (mine.members || [])
              .map(
                member => `
                  <div class="lesson between">

                    <span>

                      <strong>
                        @${esc(
                          member.username
                        )}
                      </strong>

                      ${
                        member.is_captain
                          ? `
                            <span class="badge purple">
                              Capitaine
                            </span>
                          `
                          : ""
                      }

                      <br>

                      <small class="muted">
                        ${esc(
                          member.name
                        )}
                      </small>

                    </span>

                    <span class="actions">

                      <span>
                        ${member.xp} XP
                        •
                        Niv. ${member.level}
                      </span>

                      ${
                        isCaptain &&
                        !member.is_captain
                          ? `
                            <button
                              class="btn danger"
                              data-remove-member="${esc(
                                member.id
                              )}"
                            >
                              Retirer
                            </button>
                          `
                          : ""
                      }

                    </span>

                  </div>
                `
              )
              .join("")
          }

        </div>

        ${
          isCaptain
            ? `
              <div class="card mt">

                <h2>
                  Ajouter un membre
                </h2>

                <p class="muted">
                  Recherche un membre actif par
                  pseudo ou nom. Il doit ne faire
                  partie d’aucune autre équipe.
                </p>

                <form
                  id="memberSearch"
                  class="form"
                >

                  <div class="two">

                    <input
                      name="q"
                      maxlength="60"
                      placeholder="Pseudo ou nom"
                    >

                    <button
                      class="btn secondary"
                    >
                      Rechercher
                    </button>

                  </div>

                </form>

                <div
                  id="teamCandidates"
                  class="mt"
                ></div>

              </div>
            `
            : ""
        }

        <button
          class="btn danger mt"
          id="leave"
        >
          Quitter l’équipe
        </button>
      `;

      /*
       * Copier le code de l'équipe.
       */
      const copyButton =
        container.querySelector(
          "#copyTeamCode"
        );

      if (copyButton) {

        copyButton.onclick =
          async () => {

            const copied =
              await copyText(
                mine.team.join_code
              );

            toast(
              copied
                ? "Code d’équipe copié"
                : "Impossible de copier le code"
            );
          };
      }

      /*
       * Quitter l'équipe.
       */
      const leaveButton =
        container.querySelector(
          "#leave"
        );

      leaveButton.onclick =
        async () => {

          const message =
            isCaptain
              ? "Quitter/supprimer l’équipe ? Si d’autres membres sont présents, le capitaine ne peut pas quitter."
              : "Quitter cette équipe ?";

          if (!confirm(message)) {
            return;
          }

          const {
            error
          } = await sb.rpc(
            "leave_team"
          );

          if (error) {

            toast(
              errFr(error)
            );

          } else {

            await teams(
              container
            );
          }
        };

      /*
       * Fonctions réservées au capitaine.
       */
      if (isCaptain) {

        const box =
          container.querySelector(
            "#teamCandidates"
          );

        const renderCandidates =
          async (query = "") => {

            box.innerHTML = `
              <div class="muted">
                Recherche…
              </div>
            `;

            const {
              data,
              error
            } = await sb.rpc(
              "list_team_candidates",
              {
                p_query: query
              }
            );

            if (error) {

              box.innerHTML = `
                <div class="notice">
                  ${esc(
                    errFr(error)
                  )}
                </div>
              `;

              return;
            }

            const candidates =
              data || [];

            box.innerHTML =
              candidates.length
                ? candidates
                    .map(
                      candidate => `
                        <div
                          class="lesson between"
                        >

                          <span>

                            <strong>
                              @${esc(
                                candidate.username
                              )}
                            </strong>

                            <br>

                            <small class="muted">
                              ${esc(
                                candidate.name
                              )}
                              •
                              ${candidate.xp} XP
                              •
                              Niv.
                              ${candidate.level}
                            </small>

                          </span>

                          <button
                            class="btn primary"
                            data-add-member="${esc(
                              candidate.id
                            )}"
                          >
                            Ajouter
                          </button>

                        </div>
                      `
                    )
                    .join("")
                : empty(
                    "Aucun membre disponible."
                  );

            box
              .querySelectorAll(
                "[data-add-member]"
              )
              .forEach(button => {

                button.onclick =
                  async () => {

                    button.disabled =
                      true;

                    const {
                      error
                    } = await sb.rpc(
                      "captain_add_team_member",
                      {
                        p_user:
                          button.dataset
                            .addMember
                      }
                    );

                    toast(
                      error
                        ? errFr(error)
                        : "Membre ajouté à l’équipe"
                    );

                    if (!error) {

                      await teams(
                        container
                      );

                    } else {

                      button.disabled =
                        false;
                    }
                  };
              });
          };

        await renderCandidates("");

        const memberSearch =
          container.querySelector(
            "#memberSearch"
          );

        memberSearch.onsubmit =
          event => {

            event.preventDefault();

            const formData =
              new FormData(
                event.target
              );

            renderCandidates(
              formData.get("q") || ""
            );
          };

        /*
         * Retirer un membre.
         */
        container
          .querySelectorAll(
            "[data-remove-member]"
          )
          .forEach(button => {

            button.onclick =
              async () => {

                if (
                  !confirm(
                    "Retirer ce membre de l’équipe ?"
                  )
                ) {
                  return;
                }

                const {
                  error
                } = await sb.rpc(
                  "captain_remove_team_member",
                  {
                    p_user:
                      button.dataset
                        .removeMember
                  }
                );

                toast(
                  error
                    ? errFr(error)
                    : "Membre retiré"
                );

                if (!error) {
                  await teams(
                    container
                  );
                }
              };
          });
      }

      return;
    }

    /*
     * L'utilisateur n'a pas encore d'équipe.
     */
    container.innerHTML = `
      <section class="hero">

        <h1>
          Équipes
        </h1>

        <p>
          Crée ou rejoins une équipe
          pour participer aux activités
          collectives.
        </p>

      </section>

      <div class="grid cols2">

        <form
          id="ct"
          class="card form"
        >

          <h2>
            Créer
          </h2>

          <input
            name="name"
            minlength="2"
            maxlength="60"
            required
            placeholder="Nom équipe"
          >

          <textarea
            name="description"
            maxlength="500"
            placeholder="Description"
          ></textarea>

          <button
            class="btn primary"
          >
            Créer
          </button>

        </form>

        <form
          id="jt"
          class="card form"
        >

          <h2>
            Rejoindre
          </h2>

          <input
            name="code"
            maxlength="32"
            autocomplete="off"
            required
            placeholder="Code équipe"
          >

          <button
            class="btn secondary"
          >
            Rejoindre
          </button>

        </form>

      </div>

      <div class="card mt">

        ${
          (all || []).length
            ? (all || [])
                .map(
                  team => `
                    <div class="lesson">

                      <strong>
                        ${esc(
                          team.name
                        )}
                      </strong>

                      <p>
                        ${esc(
                          team.description || ""
                        )}
                      </p>

                    </div>
                  `
                )
                .join("")
            : empty(
                "Aucune équipe."
              )
        }

      </div>
    `;

    /*
     * Création d'une équipe.
     */
    const createForm =
      container.querySelector(
        "#ct"
      );

    createForm.onsubmit =
      async event => {

        event.preventDefault();

        const formData =
          new FormData(
            event.target
          );

        const {
          error
        } = await sb.rpc(
          "create_team",
          {
            p_name:
              formData.get("name"),

            p_description:
              formData.get(
                "description"
              )
          }
        );

        if (error) {

          toast(
            errFr(error)
          );

        } else {

          toast(
            "Équipe créée"
          );

          await teams(
            container
          );
        }
      };

    /*
     * Rejoindre une équipe.
     */
    const joinForm =
      container.querySelector(
        "#jt"
      );

    joinForm.onsubmit =
      async event => {

        event.preventDefault();

        const formData =
          new FormData(
            event.target
          );

        const {
          error
        } = await sb.rpc(
          "join_team",
          {
            p_code:
              formData.get(
                "code"
              )
          }
        );

        if (error) {

          toast(
            errFr(error)
          );

        } else {

          await teams(
            container
          );
        }
      };
  };

  return {
    teams
  };
};

export {
  createTeamsPage
};