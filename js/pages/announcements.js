import { state } from "../core/state.js";
import {
  esc,
  fmt,
  empty
} from "../core/utils.js";

const createAnnouncementsPage = () => {

  const announcements = async container => {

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
      );

    if (error) {
      throw error;
    }

    const rows =
      data || [];

    container.innerHTML = `

      <section class="hero">

        <h1>
          Annonces
        </h1>

        <p>
          Les dernières informations
          du Cyber Club.
        </p>

      </section>

      ${
        rows.length
          ? `
            <div class="grid cols2">

              ${rows
                .map(
                  item => `
                    <article
                      class="card"
                    >

                      <div
                        class="between"
                      >

                        <div>

                          ${
                            item.pinned
                              ? `
                                <span
                                  class="badge red"
                                >
                                  ÉPINGLÉE
                                </span>
                              `
                              : ""
                          }

                          <h2>
                            ${esc(
                              item.title
                            )}
                          </h2>

                        </div>

                      </div>

                      <p>
                        ${esc(
                          item.body ||
                          ""
                        )}
                      </p>

                      <small
                        class="muted"
                      >
                        ${fmt(
                          item.created_at
                        )}
                      </small>

                    </article>
                  `
                )
                .join("")}

            </div>
          `
          : `
            <div class="card">
              ${empty(
                "Aucune annonce pour le moment."
              )}
            </div>
          `
      }

    `;
  };

  return {
    announcements
  };
};

export {
  createAnnouncementsPage
};