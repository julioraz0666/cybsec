import { state } from "../core/state.js";
import {
  esc,
  errFr,
  fmt,
  empty
} from "../core/utils.js";

const createCtfPage = ({
  go,
  toast,
  challengeList,
  bindChallenges
}) => {

  const ctf = async container => {
    const sb = state.sb;
    const me = state.me;

    if (!sb || !me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    const [
      { data: events, error: eventsError },
      { data: registrations, error: registrationsError }
    ] = await Promise.all([
      sb
        .from("ctf_events")
        .select("*,seasons(title)")
        .order("starts_at", {
          ascending: false
        }),

      sb
        .from("ctf_registrations")
        .select("event_id")
        .eq("user_id", me.id)
    ]);

    if (eventsError) {
      throw eventsError;
    }

    if (registrationsError) {
      throw registrationsError;
    }

    state.cache.events =
      events || [];

    const registered =
      new Set(
        (registrations || [])
          .map(x => x.event_id)
      );

    container.innerHTML = `
      <section class="hero">

        <h1>
          CTF hebdomadaires
        </h1>

        <p>
          Participe aux compétitions
          de cybersécurité et résous les défis.
        </p>

      </section>

      <div class="grid cols2">

        ${
          (events || [])
            .map(event => {

              const ended =
                Date.now() >
                new Date(
                  event.ends_at
                ).getTime();

              const canRegister =
                !registered.has(
                  event.id
                ) && !ended;

              return `
                <div class="card">

                  <div class="between">

                    <h2>
                      ${esc(
                        event.title
                      )}
                    </h2>

                    <span
                      class="badge ${
                        event.is_open
                          ? "green"
                          : "red"
                      }"
                    >
                      ${
                        event.is_open
                          ? "OUVERT"
                          : ended
                            ? "TERMINÉ"
                            : "FERMÉ"
                      }
                    </span>

                  </div>

                  <p>
                    ${esc(
                      event.description || ""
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
                    •
                    ${esc(
                      event.seasons?.title ||
                      "Sans saison"
                    )}
                  </small>

                  <div class="actions mt">

                    ${
                      registered.has(
                        event.id
                      )
                        ? `
                          <span class="badge cyan">
                            Inscrit
                          </span>
                        `
                        : canRegister
                          ? `
                            <button
                              class="btn primary"
                              data-reg="${esc(
                                event.id
                              )}"
                            >
                              S'inscrire
                            </button>
                          `
                          : ""
                    }

                    <button
                      class="btn secondary"
                      data-event="${esc(
                        event.id
                      )}"
                    >
                      Voir
                    </button>

                  </div>

                </div>
              `;
            })
            .join("")
        }

      </div>

      ${
        !(events || []).length
          ? `
            <div class="card mt">
              ${empty(
                "Aucun CTF disponible."
              )}
            </div>
          `
          : ""
      }
    `;

    /*
     * Inscription à un CTF.
     */
    container
      .querySelectorAll(
        "[data-reg]"
      )
      .forEach(button => {

        button.onclick =
          async () => {

            button.disabled =
              true;

            const {
              error
            } = await sb.rpc(
              "register_ctf",
              {
                p_event:
                  button.dataset.reg
              }
            );

            if (error) {

              toast(
                errFr(error)
              );

              button.disabled =
                false;

              return;
            }

            toast(
              "Inscription au CTF confirmée."
            );

            await ctf(
              container
            );
          };
      });

    /*
     * Ouverture d'un événement.
     */
    container
      .querySelectorAll(
        "[data-event]"
      )
      .forEach(button => {

        button.onclick =
          () =>
            openEvent(
              button.dataset.event
            );
      });
  };

  /*
   * Affichage d'un CTF.
   */
  const openEvent = async id => {

    const sb = state.sb;
    const me = state.me;

    if (!sb || !me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    let event =
      state.cache.events.find(
        item => item.id === id
      );

    if (!event) {

      const {
        data,
        error
      } = await sb
        .from("ctf_events")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        throw error;
      }

      event = data;
    }

    const container =
      document.getElementById(
        "content"
      );

    if (!event) {

      container.innerHTML =
        empty(
          "CTF introuvable."
        );

      return;
    }

    const now =
      Date.now();

    const start =
      new Date(
        event.starts_at
      ).getTime();

    const end =
      new Date(
        event.ends_at
      ).getTime();

    const live =
      Boolean(event.is_open) &&
      now >= start &&
      now <= end;

    /*
     * Les administrateurs, formateurs
     * et organisateurs concernés peuvent
     * prévisualiser le CTF avant son ouverture.
     */
    const canPreview =
      me?.role === "admin" ||
      me?.role === "trainer" ||
      (
        me?.role === "organizer" &&
        event.created_by === me.id
      );

    /*
     * CTF non encore ouvert ou terminé.
     */
    if (!live && !canPreview) {

      const ended =
        Number.isFinite(end) &&
        now > end;

      const title =
        ended
          ? "Cette compétition est terminée"
          : "La compétition n’est pas encore ouverte";

      const message =
        ended
          ? "Les défis ne sont plus accessibles depuis la page de compétition. Consulte les Archives CTF lorsqu’elles sont disponibles."
          : "Les défis seront révélés uniquement lorsque l’organisateur ouvrira officiellement le CTF et que l’heure de début sera atteinte.";

      container.innerHTML = `
        <button
          class="btn ghost"
          id="back"
        >
          ← CTF
        </button>

        <section class="hero mt">

          <span
            class="badge ${
              ended
                ? "red"
                : "yellow"
            }"
          >
            ${
              ended
                ? "TERMINÉ"
                : "EN ATTENTE"
            }
          </span>

          <h1>
            ${esc(
              event.title
            )}
          </h1>

          <p>
            ${esc(
              event.description || ""
            )}
          </p>

        </section>

        <div class="card">

          <h2>
            ${title}
          </h2>

          <p>
            ${message}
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

        </div>
      `;

      container
        .querySelector(
          "#back"
        )
        .onclick =
          () =>
            go("ctf");

      return;
    }

    /*
     * Récupération des challenges
     * associés au CTF.
     */
    const challenges =
      await challengeList(
        id
      );

    const preview =
      !live &&
      canPreview;

    container.innerHTML = `
      <button
        class="btn ghost"
        id="back"
      >
        ← CTF
      </button>

      <section class="hero mt">

        <div class="between">

          <div>

            <h1>
              ${esc(
                event.title
              )}
            </h1>

            <p>
              ${esc(
                event.description || ""
              )}
            </p>

          </div>

          ${
            preview
              ? `
                <span class="badge yellow">
                  APERÇU ORGANISATION
                </span>
              `
              : `
                <span class="badge green">
                  OUVERT
                </span>
              `
          }

        </div>

      </section>

      ${
        preview
          ? `
            <div class="notice">

              <strong>
                Aperçu privé
              </strong>

              <p>
                Ces défis sont visibles pour toi
                parce que tu gères ou supervises
                le CTF. Les membres ne les verront
                qu’après l’ouverture officielle.
              </p>

            </div>
          `
          : ""
      }

      <div class="filterbar">

        <input
          id="search"
          placeholder="Rechercher"
        >

        <select id="cat">

          <option value="">
            Toutes les catégories
          </option>

          <option value="Crypto">
            Cryptographie
          </option>

          <option value="Web">
            Web
          </option>

          <option value="Forensics">
            Analyse forensique
          </option>

          <option value="Steganography">
            Stéganographie
          </option>

          <option value="OSINT">
            OSINT
          </option>

          <option value="Reverse">
            Rétro-ingénierie
          </option>

          <option value="Pwn">
            Exploitation binaire
          </option>

          <option value="Misc">
            Divers
          </option>

        </select>

        <select id="dif">

          <option value="">
            Toutes les difficultés
          </option>

          <option value="Easy">
            Facile
          </option>

          <option value="Medium">
            Moyen
          </option>

          <option value="Hard">
            Difficile
          </option>

        </select>

      </div>

      <div class="grid cols3">

        ${
          challenges.length
            ? challenges
                .map(
                  challenge => `
                    <div
                      class="card challenge-card"
                      data-card
                      data-title="${esc(
                        challenge.title
                          .toLowerCase()
                      )}"
                      data-cat="${esc(
                        challenge.category
                      )}"
                      data-dif="${esc(
                        challenge.difficulty
                      )}"
                    >

                      <span class="badge">
                        ${esc(
                          challenge.category
                        )}
                      </span>

                      <h3>
                        ${
                          challenge.solved
                            ? "Résolu — "
                            : ""
                        }

                        ${esc(
                          challenge.title
                        )}
                      </h3>

                      <p>
                        ${esc(
                          challenge.description
                        )}
                      </p>

                      <button
                        class="btn primary"
                        data-ch="${esc(
                          challenge.id
                        )}"
                      >
                        Ouvrir
                      </button>

                    </div>
                  `
                )
                .join("")
            : empty(
                "Aucun défi dans ce CTF."
              )
        }

      </div>
    `;

    container
      .querySelector(
        "#back"
      )
      .onclick =
        () =>
          go("ctf");

    /*
     * On réutilise le système de challenges
     * du module training.js.
     */
    bindChallenges(
      container,
      id
    );
  };

  return {
    ctf,
    openEvent
  };
};

export {
  createCtfPage
};