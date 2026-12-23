import { state } from "../core/state.js";
import {
  esc,
  errFr,
  empty
} from "../core/utils.js";

const createWriteupsPage = ({
  toast
}) => {

  const writeups = async container => {

    const sb = state.sb;

    if (!sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    const {
      data,
      error
    } = await sb
      .from("writeups")
      .select(`
        *,
        challenges (
          title,
          category,
          difficulty
        )
      `)
      .eq(
        "published",
        true
      );

    if (error) {
      throw error;
    }

    const rows =
      data || [];

    container.innerHTML = `

      <section class="hero">

        <h1>
          Write-ups
        </h1>

        <p>
          Consulte les solutions et
          analyses publiées après les
          compétitions et entraînements.
        </p>

      </section>

      <div class="grid cols2">

        ${
          rows.length
            ? rows
                .map(
                  item => `
                    <article
                      class="card"
                    >

                      <div class="actions">

                        ${
                          item.challenges
                            ?.category
                            ? `
                              <span class="badge">
                                ${esc(
                                  item
                                    .challenges
                                    .category
                                )}
                              </span>
                            `
                            : ""
                        }

                        ${
                          item
                            .challenges
                            ?.difficulty
                            ? `
                              <span class="badge purple">
                                ${esc(
                                  item
                                    .challenges
                                    .difficulty
                                )}
                              </span>
                            `
                            : ""
                        }

                      </div>

                      <h2>
                        ${esc(
                          item.title ||
                          item.challenges
                            ?.title ||
                          "Write-up"
                        )}
                      </h2>

                      ${
                        item.challenges
                          ?.title
                          ? `
                            <p class="muted">
                              Défi :
                              ${esc(
                                item
                                  .challenges
                                  .title
                              )}
                            </p>
                          `
                          : ""
                      }

                      <p>
                        ${esc(
                          item.excerpt ||
                          item.summary ||
                          ""
                        )}
                      </p>

                      <button
                        class="btn primary"
                        data-writeup="${
                          item.id
                        }"
                      >
                        Lire le write-up
                      </button>

                    </article>
                  `
                )
                .join("")
            : `
              <div class="card">
                ${empty(
                  "Aucun write-up publié pour le moment."
                )}
              </div>
            `
        }

      </div>

    `;

    container
      .querySelectorAll(
        "[data-writeup]"
      )
      .forEach(button => {

        button.onclick =
          () =>
            openWriteup(
              button.dataset
                .writeup
            );
      });
  };

  const openWriteup = async id => {

    const sb = state.sb;

    if (!sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    const {
      data,
      error
    } = await sb
      .from("writeups")
      .select(`
        *,
        challenges (
          title,
          category,
          difficulty
        )
      `)
      .eq(
        "id",
        id
      )
      .eq(
        "published",
        true
      )
      .single();

    if (
      error ||
      !data
    ) {

      toast(
        "Write-up indisponible ou encore verrouillé."
      );

      return;
    }

    const modal =
      document.createElement(
        "div"
      );

    modal.className =
      "modalbg";

    modal.innerHTML = `

      <div class="modal">

        <div class="modal-head">

          <div>

            ${
              data.challenges
                ?.category
                ? `
                  <span class="badge">
                    ${esc(
                      data
                        .challenges
                        .category
                    )}
                  </span>
                `
                : ""
            }

            <h2>
              ${esc(
                data.title ||
                data.challenges
                  ?.title ||
                "Write-up"
              )}
            </h2>

          </div>

          <button
            id="closeWriteup"
            class="btn ghost"
            type="button"
          >
            Fermer
          </button>

        </div>

        ${
          data.challenges
            ?.title
            ? `
              <p class="muted">
                Défi :
                ${esc(
                  data
                    .challenges
                    .title
                )}
              </p>
            `
            : ""
        }

        <div
          class="panel mt"
        >

          <p>
            ${esc(
              data.content ||
              ""
            )}
          </p>

        </div>

      </div>

    `;

    document.body.appendChild(
      modal
    );

    const close =
      () =>
        modal.remove();

    modal
      .querySelector(
        "#closeWriteup"
      )
      .onclick =
      close;

    modal.onclick =
      event => {

        if (
          event.target ===
          modal
        ) {
          close();
        }
      };
  };

  return {
    writeups,
    openWriteup
  };
};

export {
  createWriteupsPage
};