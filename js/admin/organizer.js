import { state } from "../core/state.js";
import {
  esc,
  errFr,
  safeHttpUrl,
  empty
} from "../core/utils.js";

const categoryLabels = {
  Crypto: "Cryptographie",
  Web: "Web",
  Forensics: "Forensics",
  Steganography: "Stéganographie",
  OSINT: "OSINT",
  Reverse: "Reverse",
  Pwn: "Pwn",
  Misc: "Divers"
};

const difficultyLabels = {
  Easy: "Facile",
  Medium: "Moyen",
  Hard: "Difficile"
};

const categoryLabel = value =>
  categoryLabels[value] ||
  value ||
  "Autre";

const difficultyLabel = value =>
  difficultyLabels[value] ||
  value ||
  "Inconnu";


const createOrganizerPage = ({
  go,
  toast
}) => {

  /* =====================================================
     CHARGEMENT
     ===================================================== */

  const loadData = async () => {

    const sb = state.sb;

    if (!sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    const [
      seasonsResult,
      eventsResult,
      challengesResult,
      linksResult
    ] = await Promise.all([

      sb
        .from("seasons")
        .select("*")
        .order(
          "starts_at",
          {
            ascending: false
          }
        ),

      sb
        .from("ctf_events")
        .select(
          "*,seasons(title)"
        )
        .order(
          "starts_at",
          {
            ascending: false
          }
        ),

      sb
        .from("challenges")
        .select("*")
        .eq(
          "published",
          true
        )
        .order("category")
        .order("title"),

      sb
        .from("ctf_event_challenges")
        .select(
          "event_id,challenge_id"
        )

    ]);

    if (seasonsResult.error)
      throw seasonsResult.error;

    if (eventsResult.error)
      throw eventsResult.error;

    if (challengesResult.error)
      throw challengesResult.error;

    if (linksResult.error)
      throw linksResult.error;

    state.cache.seasons =
      seasonsResult.data || [];

    state.cache.challenges =
      challengesResult.data || [];

    return {
      seasons:
        seasonsResult.data || [],

      events:
        eventsResult.data || [],

      challenges:
        challengesResult.data || [],

      links:
        linksResult.data || []
    };
  };


  /* =====================================================
     PAGE ORGANISATION
     ===================================================== */

  const organizer =
    async container => {

      const {
        seasons,
        events,
        challenges,
        links
      } =
        await loadData();

      const counts = {};

      links.forEach(
        link => {

          counts[
            link.event_id
          ] =
            (
              counts[
                link.event_id
              ] || 0
            ) + 1;

        }
      );

      container.innerHTML = `

        <section class="hero">

          <span class="badge red">
            COMPÉTITION
          </span>

          <h1>
            Organisation CTF
          </h1>

          <p>
            Crée les saisons, les compétitions
            et configure leurs défis.
          </p>

        </section>


        <!-- ==========================================
             SAISONS
             ========================================== -->

        <div class="grid cols2">

          <form
            id="seasonForm"
            class="card form"
          >

            <span class="muted">
              SAISON
            </span>

            <h2>
              Nouvelle saison
            </h2>

            <label>
              Nom de la saison

              <input
                name="title"
                maxlength="120"
                required
                placeholder="Ex. Saison 2026"
              >

            </label>

            <div class="two">

              <label>
                Début

                <input
                  name="start"
                  type="datetime-local"
                  required
                >

              </label>

              <label>
                Fin

                <input
                  name="end"
                  type="datetime-local"
                  required
                >

              </label>

            </div>

            <button
              class="btn secondary"
              type="submit"
            >
              Créer la saison
            </button>

          </form>


          <div class="card">

            <span class="muted">
              SAISONS
            </span>

            <h2>
              Saisons existantes
            </h2>

            ${
              seasons.length
                ? seasons
                    .map(
                      season => `

                        <div
                          class="lesson between"
                        >

                          <div>

                            <strong>
                              ${esc(
                                season.title
                              )}
                            </strong>

                          </div>

                          ${
                            season.is_active
                              ? `
                                <span
                                  class="badge green"
                                >
                                  ACTIVE
                                </span>
                              `
                              : `
                                <button
                                  class="btn primary"
                                  data-season="${esc(
                                    season.id
                                  )}"
                                >
                                  Activer
                                </button>
                              `
                          }

                        </div>

                      `
                    )
                    .join("")
                : empty(
                    "Aucune saison."
                  )
            }

          </div>

        </div>


        <!-- ==========================================
             CREATION CTF
             ========================================== -->

        <div
          class="grid cols2 mt"
        >

          <form
            id="eventForm"
            class="card form"
          >

            <span class="muted">
              COMPÉTITION
            </span>

            <h2>
              Nouveau CTF
            </h2>

            <label>
              Titre

              <input
                name="title"
                maxlength="120"
                required
                placeholder="Weekly CTF #1"
              >

            </label>

            <label>
              Description

              <textarea
                name="description"
                maxlength="5000"
                rows="4"
                placeholder="Description de la compétition"
              ></textarea>

            </label>

            <label>
              Saison

              <select name="season">

                <option value="">
                  Sans saison
                </option>

                ${
                  seasons
                    .map(
                      season => `
                        <option
                          value="${esc(
                            season.id
                          )}"
                          ${
                            season.is_active
                              ? "selected"
                              : ""
                          }
                        >
                          ${esc(
                            season.title
                          )}
                        </option>
                      `
                    )
                    .join("")
                }

              </select>

            </label>

            <div class="two">

              <label>
                Début

                <input
                  name="start"
                  type="datetime-local"
                  required
                >

              </label>

              <label>
                Fin

                <input
                  name="end"
                  type="datetime-local"
                  required
                >

              </label>

            </div>

            <label>

              <input
                class="inlinecheck"
                name="team"
                type="checkbox"
              >

              Mode par équipe

            </label>

            <div class="notice">

              <strong>
                Configuration des défis
              </strong>

              <p>
                Après la création du CTF,
                utilise « Gérer les défis »
                pour ajouter ou créer ses challenges.
              </p>

            </div>

            <button
              class="btn primary"
              type="submit"
            >
              Créer le CTF
            </button>

          </form>


          <!-- ======================================
               CTF EXISTANTS
               ====================================== -->

          <div class="card">

            <span class="muted">
              COMPÉTITIONS
            </span>

            <h2>
              CTF existants
            </h2>

            ${
              events.length
                ? events
                    .map(
                      event => `

                        <div
                          class="lesson"
                        >

                          <div
                            class="between"
                          >

                            <div>

                              <strong>
                                ${esc(
                                  event.title
                                )}
                              </strong>

                              <br>

                              <small
                                class="muted"
                              >
                                ${esc(
                                  event.seasons?.title ||
                                  "Sans saison"
                                )}

                                ·

                                ${
                                  counts[
                                    event.id
                                  ] || 0
                                }

                                défi(s)
                              </small>

                            </div>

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
                                  : "FERMÉ"
                              }
                            </span>

                          </div>


                          <div
                            class="actions mt"
                          >

                            <button
                              class="btn secondary"
                              data-manage="${esc(
                                event.id
                              )}"
                            >
                              Gérer les défis
                            </button>

                            <button
                              class="btn ${
                                event.is_open
                                  ? "danger"
                                  : "success"
                              }"
                              data-toggle="${esc(
                                event.id
                              )}"
                              data-open="${
                                event.is_open
                                  ? "false"
                                  : "true"
                              }"
                            >
                              ${
                                event.is_open
                                  ? "Fermer"
                                  : "Ouvrir"
                              }
                            </button>

                          </div>

                        </div>

                      `
                    )
                    .join("")
                : empty(
                    "Aucun CTF créé."
                  )
            }

          </div>

        </div>
      `;


      bindOrganizerEvents(
        container,
        seasons,
        events,
        challenges,
        links
      );
    };


  /* =====================================================
     EVENEMENTS
     ===================================================== */

  const bindOrganizerEvents =
    (
      container,
      seasons,
      events,
      challenges,
      links
    ) => {

      if (
        !container ||
        typeof container.querySelector !==
          "function"
      ) {
        return;
      }

      const seasonForm =
        container.querySelector(
          "#seasonForm"
        );

      const eventForm =
        container.querySelector(
          "#eventForm"
        );

      if (!seasonForm && !eventForm) {
        return;
      }

      if (seasonForm) {
        seasonForm.onsubmit =
          async event => {

            event.preventDefault();

            const form =
              new FormData(
                event.target
              );

            const {
              error
            } =
              await state.sb.rpc(
                "create_season",
                {
                  p_title:
                    form.get(
                      "title"
                    ),

                  p_start:
                    new Date(
                      form.get(
                        "start"
                      )
                    ).toISOString(),

                  p_end:
                    new Date(
                      form.get(
                        "end"
                      )
                    ).toISOString()
                }
              );

            toast(
              error
                ? errFr(error)
                : "Saison créée."
            );

            if (!error) {
              await organizer(
                container
              );
            }
          };
      }

      container
        .querySelectorAll(
          "[data-season]"
        )
        .forEach(
          button => {

            button.onclick =
              async () => {

                const {
                  error
                } =
                  await state.sb.rpc(
                    "activate_season",
                    {
                      p_id:
                        button.dataset
                          .season
                    }
                  );

                toast(
                  error
                    ? errFr(error)
                    : "Saison activée."
                );

                if (!error) {
                  await organizer(
                    container
                  );
                }
              };
          }
        );

      if (eventForm) {
        eventForm.onsubmit =
          async event => {

            event.preventDefault();

            const form =
              new FormData(
                event.target
              );

            const {
              data: eventId,
              error
            } =
              await state.sb.rpc(
                "create_ctf",
                {
                  p_title:
                    form.get(
                      "title"
                    ),

                  p_description:
                    form.get(
                      "description"
                    ),

                  p_start:
                    new Date(
                      form.get(
                        "start"
                      )
                    ).toISOString(),

                  p_end:
                    new Date(
                      form.get(
                        "end"
                      )
                    ).toISOString(),

                  p_team:
                    form.get(
                      "team"
                    ) === "on",

                  p_season:
                    form.get(
                      "season"
                    ) ||
                    null,

                  p_challenges:
                    []
                }
              );

            toast(
              error
                ? errFr(error)
                : "CTF créé. Ajoute maintenant ses défis."
            );

            if (!error) {
              await organizer(
                container
              );

              setTimeout(
                () => {
                  const manageButton =
                    container.querySelector(
                      `[data-manage="${eventId}"]`
                    );

                  manageButton?.click();
                },
                50
              );
            }
          };
      }

      container
        .querySelectorAll(
          "[data-toggle]"
        )
        .forEach(
          button => {

            button.onclick =
              async () => {

                const {
                  error
                } =
                  await state.sb.rpc(
                    "set_ctf_state",
                    {
                      p_event:
                        button.dataset
                          .toggle,

                      p_open:
                        button.dataset
                          .open ===
                        "true"
                    }
                  );

                toast(
                  error
                    ? errFr(error)
                    : "État du CTF modifié."
                );

                if (!error) {
                  await organizer(
                    container
                  );
                }
              };
          }
        );

      container
        .querySelectorAll(
          "[data-manage]"
        )
        .forEach(
          button => {

            button.onclick =
              () =>
                manageEventChallenges(
                  button.dataset
                    .manage,

                  events,
                  challenges,
                  links,
                  container
                );
          }
        );
    };


  /* =====================================================
     GESTION DES DEFIS DU CTF
     ===================================================== */

  const manageEventChallenges =
    (
      eventId,
      events,
      challenges,
      links,
      parent
    ) => {

      const event =
        events.find(
          item =>
            item.id ===
            eventId
        );

      const selected =
        new Set(
          links
            .filter(
              link =>
                link.event_id ===
                eventId
            )
            .map(
              link =>
                link.challenge_id
            )
        );

      const modal =
        document.createElement(
          "div"
        );

      modal.className =
        "modalbg";


      modal.innerHTML = `

        <div class="modal">

          <div
            class="modal-head"
          >

            <div>

              <span class="muted">
                CONFIGURATION CTF
              </span>

              <h2>
                Défis —
                ${esc(
                  event?.title ||
                  "CTF"
                )}
              </h2>

              <p class="muted">
                Réutilise un défi existant
                ou crée un challenge réservé
                à cette compétition.
              </p>

            </div>

            <button
              id="closeChallenges"
              type="button"
            >
              Fermer
            </button>

          </div>


          <div
            class="actions"
          >

            <button
              class="btn primary"
              id="createEventChallenge"
              type="button"
            >
              Créer un défi pour ce CTF
            </button>

          </div>


          <hr class="sep">


          <h3>
            Réutiliser des défis existants
          </h3>


          <input
            id="challengeSearch"
            placeholder="Rechercher un défi..."
          >


          <div
            class="actions mt"
          >

            <button
              class="btn ghost"
              id="selectAllChallenges"
              type="button"
            >
              Tout sélectionner
            </button>

            <button
              class="btn ghost"
              id="clearChallenges"
              type="button"
            >
              Tout retirer
            </button>

          </div>


          <form
            id="challengeSelectionForm"
            class="form mt"
          >

            <div
              class="panel challenge-picker"
            >

              ${
                challenges.length
                  ? challenges
                      .map(
                        challenge => `

                          <label
                            data-challenge-picker
                            data-search="${esc(
                              (
                                challenge.title +
                                " " +
                                challenge.category
                              )
                                .toLowerCase()
                            )}"
                          >

                            <input
                              class="inlinecheck"
                              type="checkbox"
                              name="challenge"
                              value="${esc(
                                challenge.id
                              )}"
                              ${
                                selected.has(
                                  challenge.id
                                )
                                  ? "checked"
                                  : ""
                              }
                            >

                            ${esc(
                              challenge.title
                            )}

                            <small>
                              (
                              ${esc(
                                categoryLabel(
                                  challenge.category
                                )
                              )}

                              ·

                              ${esc(
                                difficultyLabel(
                                  challenge.difficulty
                                )
                              )}

                              ·

                              ${
                                challenge.training_enabled
                                  ? "Entraînement"
                                  : "CTF uniquement"
                              }

                              )
                            </small>

                          </label>

                        `
                      )
                      .join("")
                  : empty(
                      "Aucun défi existant."
                    )
              }

            </div>


            <button
              class="btn secondary"
              type="submit"
            >
              Enregistrer la sélection
            </button>

          </form>

        </div>
      `;


      document.body.appendChild(
        modal
      );


      modal
        .querySelector(
          "#closeChallenges"
        )
        .onclick =
          () =>
            modal.remove();


      modal
        .querySelector(
          "#createEventChallenge"
        )
        .onclick =
          () =>
            createEventChallenge(
              eventId,
              modal,
              parent
            );


      const search =
        modal.querySelector(
          "#challengeSearch"
        );


      search.oninput =
        () => {

          const value =
            search.value
              .toLowerCase()
              .trim();

          modal
            .querySelectorAll(
              "[data-challenge-picker]"
            )
            .forEach(
              item => {

                item.style.display =
                  item.dataset
                    .search
                    .includes(
                      value
                    )
                    ? ""
                    : "none";
              }
            );
        };


      modal
        .querySelector(
          "#selectAllChallenges"
        )
        .onclick =
          () => {

            modal
              .querySelectorAll(
                'input[name="challenge"]'
              )
              .forEach(
                checkbox =>
                  checkbox.checked =
                    true
              );
          };


      modal
        .querySelector(
          "#clearChallenges"
        )
        .onclick =
          () => {

            modal
              .querySelectorAll(
                'input[name="challenge"]'
              )
              .forEach(
                checkbox =>
                  checkbox.checked =
                    false
              );
          };


      modal
        .querySelector(
          "#challengeSelectionForm"
        )
        .onsubmit =
          async event => {

            event.preventDefault();

            const form =
              new FormData(
                event.target
              );

            const challengeIds =
              form.getAll(
                "challenge"
              );


            const {
              data,
              error
            } =
              await state.sb.rpc(
                "set_ctf_challenges",
                {
                  p_event:
                    eventId,

                  p_challenges:
                    challengeIds
                }
              );


            toast(
              error
                ? errFr(error)
                : `${data} défi(s) enregistrés.`
            );


            if (!error) {

              modal.remove();

              await organizer(
                parent
              );
            }
          };
    };


  /* =====================================================
     CREER UN DEFI POUR UN CTF
     ===================================================== */

  const createEventChallenge =
    (
      eventId,
      manageModal,
      parent
    ) => {

      const modal =
        document.createElement(
          "div"
        );

      modal.className =
        "modalbg";


      modal.innerHTML = `

        <div class="modal">

          <div
            class="modal-head"
          >

            <div>

              <span class="muted">
                NOUVEAU CHALLENGE
              </span>

              <h2>
                Défi de compétition
              </h2>

              <p class="muted">
                Ce défi sera automatiquement
                lié à ce CTF et restera
                réservé à cette compétition.
              </p>

            </div>

            <button
              id="closeEventChallenge"
              type="button"
            >
              Fermer
            </button>

          </div>


          <form
            id="eventChallengeForm"
            class="form"
          >

            <label>
              Titre

              <input
                name="title"
                maxlength="120"
                required
                placeholder="Titre du défi"
              >

            </label>


            <div class="two">

              <label>
                Catégorie

                <select name="category">

                  ${Object.entries(
                    categoryLabels
                  )
                    .map(
                      ([value, label]) =>
                        `
                          <option
                            value="${esc(
                              value
                            )}"
                          >
                            ${esc(
                              label
                            )}
                          </option>
                        `
                    )
                    .join("")}

                </select>

              </label>


              <label>
                Difficulté

                <select name="difficulty">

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

              </label>

            </div>


            <div class="two">

              <label>
                Points

                <input
                  name="base"
                  type="number"
                  min="1"
                  max="10000"
                  value="100"
                >

              </label>

              <label>
                Points minimum

                <input
                  name="min"
                  type="number"
                  min="1"
                  max="10000"
                  value="50"
                >

              </label>

            </div>


            <label>
              Description

              <textarea
                name="description"
                maxlength="10000"
                rows="6"
                required
                placeholder="Description du défi"
              ></textarea>

            </label>


            <label>
              Flag

              <input
                name="flag"
                maxlength="512"
                autocomplete="off"
                required
                placeholder="${esc(
                  state.appState.flag_format ||
                  "CYBERCLUB{...}"
                )}"
              >

            </label>


            <small class="muted">
              Format :
              ${esc(
                state.appState.flag_format ||
                "CYBERCLUB{...}"
              )}
            </small>


            <label>
              Indice

              <input
                name="hint"
                maxlength="2000"
                placeholder="Indice facultatif"
              >

            </label>


            <label>
              Laboratoire

              <input
                name="lab"
                type="url"
                placeholder="https://..."
              >

            </label>


            <label>

              <input
                class="inlinecheck"
                name="dynamic"
                type="checkbox"
              >

              Points dynamiques

            </label>


            <label>
              Fichier du défi
              <small class="muted">
                50 Mo maximum
              </small>
            </label>


            <input
              name="file"
              type="file"
            >


            <button
              class="btn primary"
              type="submit"
            >
              Créer et ajouter au CTF
            </button>

          </form>

        </div>
      `;


      document.body.appendChild(
        modal
      );


      modal
        .querySelector(
          "#closeEventChallenge"
        )
        .onclick =
          () =>
            modal.remove();


      modal
        .querySelector(
          "#eventChallengeForm"
        )
        .onsubmit =
          async event => {

            event.preventDefault();

            const form =
              new FormData(
                event.target
              );

            const lab =
              String(
                form.get(
                  "lab"
                ) || ""
              ).trim();


            if (
              lab &&
              !safeHttpUrl(
                lab
              )
            ) {

              toast(
                "URL du laboratoire invalide."
              );

              return;
            }


            const {
              data: challengeId,
              error
            } =
              await state.sb.rpc(
                "create_ctf_challenge",
                {
                  p_event:
                    eventId,

                  p_title:
                    form.get(
                      "title"
                    ),

                  p_category:
                    form.get(
                      "category"
                    ),

                  p_difficulty:
                    form.get(
                      "difficulty"
                    ),

                  p_base_points:
                    Number(
                      form.get(
                        "base"
                      )
                    ),

                  p_min_points:
                    Number(
                      form.get(
                        "min"
                      )
                    ),

                  p_dynamic:
                    form.get(
                      "dynamic"
                    ) === "on",

                  p_description:
                    form.get(
                      "description"
                    ),

                  p_flag:
                    form.get(
                      "flag"
                    ),

                  p_hint:
                    form.get(
                      "hint"
                    ),

                  p_lab_url:
                    lab
                }
              );


            if (error) {

              toast(
                errFr(error)
              );

              return;
            }


            const file =
              form.get(
                "file"
              );


            if (
              file &&
              file.size
            ) {

              if (
                file.size >
                50 * 1024 * 1024
              ) {

                toast(
                  "Défi créé, mais le fichier dépasse 50 Mo."
                );

              } else {

                const safeName =
                  file.name.replace(
                    /[^a-zA-Z0-9._-]/g,
                    "_"
                  );


                const path =
                  `${challengeId}/${crypto.randomUUID()}-${safeName}`;


                const upload =
                  await state.sb.storage
                    .from(
                      "challenge-files"
                    )
                    .upload(
                      path,
                      file,
                      {
                        upsert:
                          false
                      }
                    );


                if (
                  upload.error
                ) {

                  toast(
                    `Défi créé, fichier non envoyé : ${errFr(
                      upload.error
                    )}`
                  );

                } else {

                  const {
                    error:
                      attachError
                  } =
                    await state.sb.rpc(
                      "attach_ctf_challenge_file",
                      {
                        p_challenge:
                          challengeId,

                        p_original_name:
                          file.name.slice(
                            0,
                            255
                          ),

                        p_storage_path:
                          path
                      }
                    );


                  if (
                    attachError
                  ) {

                    toast(
                      `Fichier envoyé mais métadonnées non enregistrées : ${errFr(
                        attachError
                      )}`
                    );
                  }
                }
              }
            }


            toast(
              "Défi créé et ajouté au CTF."
            );


            modal.remove();
            manageModal.remove();

            await organizer(
              parent
            );
          };
    };


  return {
    organizer
  };
};


export {
  createOrganizerPage
};