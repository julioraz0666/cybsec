import { state } from "../core/state.js";
import {
  esc,
  errFr,
  safeHttpUrl,
  copyText
} from "../core/utils.js";

const difficultyLabels = {
  Easy: "Facile",
  Medium: "Moyen",
  Hard: "Difficile"
};

const categoryLabels = {
  Crypto: "Cryptographie",
  Web: "Web",
  Forensics: "Analyse forensique",
  Steganography: "Stéganographie",
  OSINT: "OSINT",
  Reverse: "Rétro-ingénierie",
  Pwn: "Exploitation binaire",
  Misc: "Divers"
};

const difficultyLabel = value =>
  difficultyLabels[value] || value || "—";

const categoryLabel = value =>
  categoryLabels[value] || value || "—";

const createTrainingPage = ({
  go,
  toast,
  refreshMe,
  showAiModal
}) => {

  const getSupabase = () => {
    if (!state.sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    return state.sb;
  };

  const getUser = () => {
    if (!state.me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    return state.me;
  };

  /*
   * Liste les challenges disponibles.
   */
  const challengeList = async (
    eventId = null
  ) => {

    const sb = getSupabase();
    const me = getUser();

    let {
      data: challenges,
      error
    } = await sb
      .from("challenges")
      .select("*")
      .eq("published", true)
      .order("base_points");

    if (error) {
      throw error;
    }

    challenges = challenges || [];

    /*
     * En mode entraînement,
     * seuls les challenges activés pour
     * l'entraînement sont affichés.
     */
    if (!eventId) {

      challenges =
        challenges.filter(
          challenge =>
            challenge.training_enabled
        );

    } else {

      const {
        data: links,
        error: linkError
      } = await sb
        .from("ctf_event_challenges")
        .select("challenge_id")
        .eq("event_id", eventId);

      if (linkError) {
        throw linkError;
      }

      const allowed =
        new Set(
          (links || []).map(
            x => x.challenge_id
          )
        );

      challenges =
        challenges.filter(
          challenge =>
            allowed.has(challenge.id)
        );
    }

    const {
      data: solves,
      error: solveError
    } = await sb
      .from("solves")
      .select(
        "challenge_id,event_id"
      )
      .eq(
        "user_id",
        me.id
      );

    if (solveError) {
      throw solveError;
    }

    return challenges.map(
      challenge => ({
        ...challenge,

        solved:
          (solves || []).some(
            solve =>
              solve.challenge_id ===
                challenge.id &&
              (
                eventId
                  ? solve.event_id === eventId
                  : !solve.event_id
              )
          )
      })
    );
  };

  /*
   * Barre de filtrage.
   */
  const filterBar = () => `
    <div class="filterbar">

      <input
        id="search"
        placeholder="Rechercher un défi…"
      >

      <select id="cat">
        <option value="">
          Toutes les catégories
        </option>

        ${Object.keys(categoryLabels)
          .map(
            category => `
              <option value="${esc(category)}">
                ${esc(categoryLabel(category))}
              </option>
            `
          )
          .join("")}
      </select>

      <select id="dif">
        <option value="">
          Toutes les difficultés
        </option>

        ${[
          "Easy",
          "Medium",
          "Hard"
        ]
          .map(
            difficulty => `
              <option value="${esc(difficulty)}">
                ${esc(difficultyLabel(difficulty))}
              </option>
            `
          )
          .join("")}
      </select>

      <select id="status">
        <option value="">
          Tous les statuts
        </option>
        <option value="0">
          À résoudre
        </option>
        <option value="1">
          Déjà résolus
        </option>
      </select>

    </div>
  `;

  /*
   * Active les boutons et les filtres
   * des challenges.
   */
  const bindChallenges = (
    container,
    eventId
  ) => {

    container
      .querySelectorAll("[data-ch]")
      .forEach(button => {

        button.onclick = () =>
          challenge(
            button.dataset.ch,
            eventId
          );

      });

    const search =
      container.querySelector(
        "#search"
      );

    const category =
      container.querySelector(
        "#cat"
      );

    const difficulty =
      container.querySelector(
        "#dif"
      );

    const status =
      container.querySelector(
        "#status"
      );

    if (
      !search ||
      !category ||
      !difficulty
    ) {
      return;
    }

    const applyFilters = () => {

      const searchValue =
        search.value
          .toLowerCase()
          .trim();

      const categoryValue =
        category.value;

      const difficultyValue =
        difficulty.value;

      const statusValue =
        status ? status.value : "";

      container
        .querySelectorAll(
          "[data-card]"
        )
        .forEach(card => {

          const matchesSearch =
            !searchValue ||
            card.dataset.title
              .includes(
                searchValue
              );

          const matchesCategory =
            !categoryValue ||
            card.dataset.cat ===
              categoryValue;

          const matchesDifficulty =
            !difficultyValue ||
            card.dataset.dif ===
              difficultyValue;

          const matchesStatus =
            !statusValue ||
            card.dataset.solved ===
              statusValue;

          card.style.display =
            matchesSearch &&
            matchesCategory &&
            matchesDifficulty &&
            matchesStatus
              ? ""
              : "none";
        });
    };

    search.addEventListener(
      "input",
      applyFilters
    );

    category.addEventListener(
      "change",
      applyFilters
    );

    difficulty.addEventListener(
      "change",
      applyFilters
    );

    if (status) {
      status.addEventListener(
        "change",
        applyFilters
      );
    }
  };

  /*
   * Page Entraînement.
   */
  const training = async container => {

    const challenges =
      await challengeList();

    state.cache.challenges =
      challenges;

    const totalCount =
      challenges.length;

    const solvedCount =
      challenges.filter(
        c => c.solved
      ).length;

    const totalPoints =
      challenges
        .filter(c => c.solved)
        .reduce(
          (acc, c) =>
            acc +
            Number(c.base_points || 0),
          0
        );

    const percentage =
      totalCount
        ? Math.round(
            (solvedCount / totalCount) *
            100
          )
        : 0;

    container.innerHTML = `
      <section class="hero">

        <h1>
          Arène d’entraînement
        </h1>

        <p>
          Défis pratiques en cybersécurité, indices avec pénalité,
          points dynamiques et validation de flags.
        </p>

      </section>

      <div class="stat-strip">
        <div class="stat-strip-info">
          <div>
            <strong style="color:var(--text);font-size:1.05rem;">
              Progression : ${solvedCount} / ${totalCount} résolus (${percentage}%)
            </strong>
            <small style="display:block;color:var(--muted);margin-top:3px;">
              Points débloqués : <span style="color:#f87171;font-weight:700;">+${totalPoints} pts</span>
            </small>
          </div>
        </div>
        <div class="stat-strip-progress">
          <div class="progress">
            <span style="width:${percentage}%"></span>
          </div>
        </div>
      </div>

      ${filterBar()}

      <div class="grid cols3">

        ${
          challenges.length
            ? challenges
                .map(
                  challenge => {
                    const diffBadge =
                      {
                        Easy: "green",
                        Medium: "yellow",
                        Hard: "red"
                      }[challenge.difficulty] || "";

                    return `
                      <div
                        class="card challenge-card ${
                          challenge.solved
                            ? "solved"
                            : ""
                        }"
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
                        data-solved="${
                          challenge.solved
                            ? "1"
                            : "0"
                        }"
                      >

                        <div class="actions">

                          <span class="badge">
                            ${esc(
                              categoryLabel(
                                challenge.category
                              )
                            )}
                          </span>

                          <span class="badge ${diffBadge}">
                            ${esc(
                              difficultyLabel(
                                challenge.difficulty
                              )
                            )}
                          </span>

                          ${
                            challenge.dynamic_enabled
                              ? `
                                <span class="badge cyan">
                                  Dynamique
                                </span>
                              `
                              : ""
                          }

                          ${
                            challenge.solved
                              ? `
                                <span class="badge green">
                                  ✓ Résolu
                                </span>
                              `
                              : ""
                          }

                        </div>

                        <h3 style="${
                          challenge.solved
                            ? "color:#a7f3d0;"
                            : ""
                        }">
                          ${esc(
                            challenge.title
                          )}
                        </h3>

                        <p>
                          ${esc(
                            challenge.description
                          )}
                        </p>

                        <div class="between">

                          <strong>
                            ${challenge.base_points}
                            pts
                          </strong>

                          <button
                            class="btn ${
                              challenge.solved
                                ? "secondary"
                                : "primary"
                            }"
                            data-ch="${esc(
                              challenge.id
                            )}"
                          >
                            ${
                              challenge.solved
                                ? "Revoir"
                                : "Résoudre"
                            }
                          </button>

                        </div>

                      </div>
                    `;
                  }
                )
                .join("")
            : `
              <div class="card">
                <p class="muted">
                  Aucun challenge disponible.
                </p>
              </div>
            `
        }

      </div>
    `;

    bindChallenges(
      container,
      null
    );
  };

  /*
   * Ouvre un challenge.
   */
  const challenge = async (
    id,
    eventId = null
  ) => {

    const sb = getSupabase();
    const me = getUser();

    const [
      challengeResult,
      filesResult,
      hintsResult,
      writeupResult,
      solveResult
    ] = await Promise.all([

      sb
        .from("challenges")
        .select("*")
        .eq("id", id)
        .single(),

      sb
        .from("challenge_files")
        .select("*")
        .eq(
          "challenge_id",
          id
        ),

      sb
        .from("hint_usage")
        .select("*")
        .eq(
          "user_id",
          me.id
        )
        .eq(
          "challenge_id",
          id
        ),

      sb
        .from("writeups")
        .select("*")
        .eq(
          "challenge_id",
          id
        )
        .maybeSingle(),

      eventId
        ? sb
            .from("solves")
            .select("*")
            .eq(
              "challenge_id",
              id
            )
            .eq(
              "event_id",
              eventId
            )
            .eq(
              "user_id",
              me.id
            )
            .maybeSingle()
        : sb
            .from("solves")
            .select("*")
            .eq(
              "challenge_id",
              id
            )
            .is(
              "event_id",
              null
            )
            .eq(
              "user_id",
              me.id
            )
            .maybeSingle()
    ]);

    const {
      data: challengeData,
      error: challengeError
    } = challengeResult;

    if (challengeError) {
      throw challengeError;
    }

    const files =
      filesResult.data || [];

    const hints =
      hintsResult.data || [];

    const writeup =
      writeupResult.data;

    const solve =
      solveResult.data;

    const hintUsage =
      hints.find(
        item =>
          (item.event_id || null) ===
          (eventId || null)
      );

    const modal =
      document.createElement(
        "div"
      );

    modal.className =
      "modalbg";

    const labUrl =
      safeHttpUrl(
        challengeData?.lab_url
      );

    modal.innerHTML = `
      <div class="modal">

        <div class="modal-head">

          <h2>
            ${esc(
              challengeData.title
            )}
          </h2>

          <button
            id="x"
            class="btn secondary"
            type="button"
          >
            Fermer
          </button>

        </div>

        <p>
          ${esc(
            challengeData.description
          )}
        </p>

        <div class="actions">

          <span class="badge">
            ${esc(
              categoryLabel(
                challengeData.category
              )
            )}
          </span>

          <strong>
            ${challengeData.base_points}
            pts
          </strong>

          ${
            solve
              ? `
                <span class="badge green">
                  ${solve.points} pts
                </span>
              `
              : ""
          }

        </div>

        ${
          state.appState.ai_enabled
            ? `
              <p>
                <button
                  class="btn secondary"
                  id="askAiChallenge"
                >
                  Demander un indice à l’IA
                </button>
              </p>
            `
            : ""
        }

        ${
          labUrl
            ? `
              <p>
                <a
                  class="btn warning"
                  href="${esc(labUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ouvrir le laboratoire
                </a>
              </p>
            `
            : ""
        }

        <div
          id="files"
          class="actions mt"
        ></div>

        <div class="panel mt">

          <h3>
            Indice
          </h3>

          ${
            hintUsage
              ? `
                <p>
                  ${esc(
                    challengeData.hint ||
                    ""
                  )}
                </p>

                <span class="badge yellow">
                  -${hintUsage.penalty}
                  pts
                </span>
              `
              : `
                <button
                  class="btn warning"
                  id="hint"
                >
                  Débloquer
                </button>
              `
          }

        </div>

        <form
          id="ff"
          class="form mt"
        >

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

          <button
            class="btn primary"
            type="submit"
          >
            Soumettre
          </button>

        </form>

        ${
          writeup && solve
            ? `
              <div class="panel mt">

                <h3>
                  ${esc(
                    writeup.title
                  )}
                </h3>

                <p>
                  ${esc(
                    writeup.content
                  )}
                </p>

              </div>
            `
            : ""
        }

      </div>
    `;

    document.body.appendChild(
      modal
    );

    const closeButton =
      modal.querySelector("#x");

    if (closeButton) {
      closeButton.onclick = () =>
        modal.remove();
    }

    /*
     * Assistant IA pour le challenge.
     */
    if (
      state.appState.ai_enabled
    ) {

      const aiButton =
        modal.querySelector(
          "#askAiChallenge"
        );

      if (aiButton) {

        aiButton.onclick = () => {

          if (
            typeof showAiModal ===
            "function"
          ) {

            showAiModal({
              page: eventId
                ? "ctf"
                : "training",

              event_id:
                eventId || null,

              challenge: {
                title:
                  challengeData.title,

                category:
                  categoryLabel(
                    challengeData.category
                  ),

                difficulty:
                  difficultyLabel(
                    challengeData.difficulty
                  ),

                description:
                  challengeData.description,

                hint:
                  hintUsage
                    ? challengeData.hint
                    : null
              }
            });
          }
        };
      }
    }

    /*
     * Fichiers du challenge.
     */
    if (files.length) {

      const filesRoot =
        modal.querySelector(
          "#files"
        );

      if (filesRoot) {
        filesRoot.innerHTML =
          files
            .map(
              file => `
                <button
                  class="btn secondary"
                  data-file="${esc(
                    file.storage_path
                  )}"
                  data-name="${esc(
                    file.original_name
                  )}"
                >
                  ${esc(
                    file.original_name
                  )}
                </button>
              `
            )
            .join("");
      }

      modal
        .querySelectorAll(
          "[data-file]"
        )
        .forEach(button => {

          button.onclick = () =>
            download(
              button.dataset.file,
              button.dataset.name
            );

        });
    }

    /*
     * Déblocage de l'indice.
     */
    const hintButton =
      modal.querySelector(
        "#hint"
      );

    if (
      hintButton &&
      !hintUsage
    ) {

      hintButton.onclick =
        async () => {

          const {
            data,
            error
          } = await sb.rpc(
            "use_hint",
            {
              p_challenge: id,
              p_event:
                eventId
            }
          );

          if (error) {

            toast(
              errFr(error)
            );

            return;
          }

          toast(
            `Indice débloqué : -${data.penalty} pts`
          );

          modal.remove();

          await challenge(
            id,
            eventId
          );
        };
    }

    /*
     * Soumission du flag.
     */
    const form =
      modal.querySelector(
        "#ff"
      );

    if (!form) {
      return;
    }

    form.onsubmit =
      async event => {

        event.preventDefault();

        const formData =
          new FormData(
            event.target
          );

        const flag =
          formData.get(
            "flag"
          );

        const {
          data,
          error
        } = await sb.rpc(
          "submit_flag",
          {
            p_challenge: id,
            p_flag: flag,
            p_event: eventId
          }
        );

        if (error) {

          toast(
            errFr(error)
          );

          return;
        }

        if (!data.ok) {

          toast(
            "Drapeau incorrect"
          );

          return;
        }

        toast(
          data.new_solve
            ? `+${data.points} pts${
                data.first_blood
                  ? " • Première résolution"
                  : ""
              }`
            : "Déjà résolu"
        );

        modal.remove();

        if (
          typeof refreshMe ===
          "function"
        ) {
          await refreshMe();
        }

        go(
          eventId
            ? "ctf"
            : "training"
        );
      };
  };

  /*
   * Téléchargement d'un fichier
   * depuis Supabase Storage.
   */
  const download = async (
    path,
    name
  ) => {

    const sb =
      getSupabase();

    const {
      data,
      error
    } = await sb
      .storage
      .from(
        "challenge-files"
      )
      .download(
        path
      );

    if (error) {

      toast(
        errFr(error)
      );

      return;
    }

    const url =
      URL.createObjectURL(
        data
      );

    const link =
      document.createElement(
        "a"
      );

    link.href = url;
    link.download = name;

    link.click();

    URL.revokeObjectURL(
      url
    );
  };

  return {
    training,
    challengeList,
    challenge,
    download
  };
};

export {
  createTrainingPage
};