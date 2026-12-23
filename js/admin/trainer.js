import { state } from "../core/state.js";
import {
  esc,
  errFr,
  safeHttpUrl,
  empty,
  raw,
  table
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

const createTrainerPage = ({
  go,
  toast
}) => {

  /* =====================================================
     CHARGEMENT
     ===================================================== */

  const loadTrainerData =
    async () => {

      const sb =
        state.sb;

      if (!sb) {
        throw new Error(
          "Client Supabase non initialisé."
        );
      }

      const [
        coursesResult,
        challengesResult,
        eventsResult
      ] = await Promise.all([

        sb
          .from("courses")
          .select("*")
          .order(
            "created_at",
            {
              ascending: false
            }
          ),

        sb
          .from("challenges")
          .select("*")
          .order(
            "created_at",
            {
              ascending: false
            }
          ),

        sb
          .from("ctf_events")
          .select(
            "id,title,is_open,leaderboard_visible,starts_at"
          )
          .order(
            "starts_at",
            {
              ascending: false
            }
          )
          .limit(30)

      ]);

      if (coursesResult.error) {
        throw coursesResult.error;
      }

      if (challengesResult.error) {
        throw challengesResult.error;
      }

      if (eventsResult.error) {
        throw eventsResult.error;
      }

      state.cache.courses =
        coursesResult.data || [];

      state.cache.challenges =
        challengesResult.data || [];

      return {
        courses:
          coursesResult.data || [],

        challenges:
          challengesResult.data || [],

        events:
          eventsResult.data || []
      };
    };

  /* =====================================================
     PAGE PRINCIPALE
     ===================================================== */

  const trainer =
    async container => {

      const {
        courses,
        challenges,
        events
      } =
        await loadTrainerData();

      container.innerHTML = `

        <section class="hero">

          <span class="badge purple">
            Espace pédagogique
          </span>

          <h1>
            Formateur
          </h1>

          <p>
            Crée et gère les contenus
            d'entraînement du Cyber Club.
          </p>

        </section>

        <div class="grid cols2">

          <!-- =============================
               COURS
               ============================= -->

          <form
            id="trainerCourseForm"
            class="card form"
          >

            <div class="between">

              <div>

                <span class="muted">
                  FORMATION
                </span>

                <h2>
                  Nouveau cours
                </h2>

              </div>

              <span class="badge cyan">
                COURS
              </span>

            </div>

            <label>
              Titre

              <input
                name="title"
                maxlength="120"
                required
                placeholder="Titre du cours"
              >

            </label>

            <label>
              Description

              <textarea
                name="description"
                maxlength="5000"
                rows="4"
                placeholder="Description du cours"
              ></textarea>

            </label>

            <div class="two">

              <label>
                Niveau

                <select name="level">

                  <option>
                    Débutant
                  </option>

                  <option>
                    Intermédiaire
                  </option>

                  <option>
                    Avancé
                  </option>

                </select>

              </label>

              <label>
                Icône

                <input
                  name="icon"
                  maxlength="8"
                  value="CC"
                >

              </label>

            </div>

            <label>
              Leçons

              <textarea
                name="lessons"
                rows="7"
                placeholder="Une leçon par ligne"
              ></textarea>

            </label>

            <button
              class="btn primary"
              type="submit"
            >
              Créer le cours
            </button>

          </form>

          <!-- =============================
               DEFI
               ============================= -->

          <form
            id="trainerChallengeForm"
            class="card form"
          >

            <div class="between">

              <div>

                <span class="muted">
                  ENTRAÎNEMENT
                </span>

                <h2>
                  Nouveau défi
                </h2>

              </div>

              <span class="badge red">
                CHALLENGE
              </span>

            </div>

            <p class="muted">
              Ce défi sera disponible dans
              l'arène d'entraînement.
            </p>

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
                            value="${esc(value)}"
                          >
                            ${esc(label)}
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
                rows="5"
                required
                placeholder="Description du challenge"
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
              Fichier du challenge

              <input
                name="file"
                type="file"
              >

            </label>

            <button
              class="btn primary"
              type="submit"
            >
              Créer le défi
            </button>

          </form>

        </div>

        <!-- =============================
             COURS EXISTANTS
             ============================= -->

        ${
          table(
            "Cours",
            [
              "Titre",
              "Niveau",
              "Actions"
            ],
            courses.map(
              course => [

                course.title,

                course.level,

                raw(`
                  <div class="actions">

                    <button
                      class="btn secondary"
                      data-edit-course="${esc(
                        course.id
                      )}"
                    >
                      Modifier
                    </button>

                    <button
                      class="btn danger"
                      data-del-course="${esc(
                        course.id
                      )}"
                    >
                      Supprimer
                    </button>

                  </div>
                `)

              ]
            )
          )
        }

        <!-- =============================
             DEFIS EXISTANTS
             ============================= -->

        ${
          table(
            "Défis",
            [
              "Titre",
              "Usage",
              "Catégorie",
              "Points",
              "Actions"
            ],
            challenges.map(
              challenge => [

                challenge.title,

                challenge.training_enabled
                  ? "Entraînement"
                  : "CTF uniquement",

                categoryLabel(
                  challenge.category
                ),

                challenge.base_points,

                raw(`
                  <div class="actions">

                    <button
                      class="btn secondary"
                      data-edit-ch="${esc(
                        challenge.id
                      )}"
                    >
                      Modifier
                    </button>

                    <button
                      class="btn danger"
                      data-del-ch="${esc(
                        challenge.id
                      )}"
                    >
                      Supprimer
                    </button>

                  </div>
                `)

              ]
            )
          )
        }

        <!-- =============================
             VISIBILITE CLASSEMENTS
             ============================= -->

        <div class="card mt">

          <div class="between">

            <div>

              <span class="muted">
                COMPÉTITIONS
              </span>

              <h2>
                Classements CTF
              </h2>

            </div>

          </div>

          <p class="muted">
            La fermeture d'un CTF conserve
            son classement. Sa visibilité
            publique peut être modifiée ici.
          </p>

          ${
            events.length
              ? events
                  .map(
                    event => `
                      <div
                        class="lesson between"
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
                            ${
                              event.is_open
                                ? "Ouvert"
                                : "Fermé"
                            }
                          </small>

                        </div>

                        <button
                          class="btn ${
                            event.leaderboard_visible
                              ? "danger"
                              : "success"
                          }"
                          data-lbvis="${esc(
                            event.id
                          )}"
                          data-visible="${
                            event.leaderboard_visible
                              ? "false"
                              : "true"
                          }"
                        >
                          ${
                            event.leaderboard_visible
                              ? "Retirer du classement"
                              : "Restaurer le classement"
                          }
                        </button>

                      </div>
                    `
                  )
                  .join("")
              : empty(
                  "Aucun CTF."
                )
          }

        </div>

        <!-- =============================
             QUIZ
             ============================= -->

        <form
          id="trainerQuizForm"
          class="card form mt"
        >

          <span class="muted">
            ÉVALUATION
          </span>

          <h2>
            Créer / remplacer un quiz
          </h2>

          <label>
            Cours

            <select name="course">

              ${
                courses.length
                  ? courses
                      .map(
                        course => `
                          <option
                            value="${esc(
                              course.id
                            )}"
                          >
                            ${esc(
                              course.title
                            )}
                          </option>
                        `
                      )
                      .join("")
                  : ""
              }

            </select>

          </label>

          <label>
            Titre

            <input
              name="title"
              required
              placeholder="Titre du quiz"
            >

          </label>

          <label>
            Questions JSON

            <textarea
              name="questions"
              rows="8"
              required
              placeholder='Une question JSON par ligne, par exemple :
{"question":"Quel port utilise HTTP ?","options":["22","80","443"],"answer":1}'
            ></textarea>

          </label>

          <button
            class="btn secondary"
            type="submit"
          >
            Enregistrer le quiz
          </button>

        </form>

        <!-- =============================
             WRITE-UP
             ============================= -->

        <form
          id="trainerWriteupForm"
          class="card form mt"
        >

          <span class="muted">
            DOCUMENTATION
          </span>

          <h2>
            Write-up
          </h2>

          <label>
            Défi

            <select name="challenge">

              ${
                challenges.length
                  ? challenges
                      .map(
                        challenge => `
                          <option
                            value="${esc(
                              challenge.id
                            )}"
                          >
                            ${esc(
                              challenge.title
                            )}
                          </option>
                        `
                      )
                      .join("")
                  : ""
              }

            </select>

          </label>

          <label>
            Titre

            <input
              name="title"
              required
              placeholder="Titre du write-up"
            >

          </label>

          <label>
            Contenu

            <textarea
              name="content"
              rows="10"
              required
              placeholder="Explication de la résolution..."
            ></textarea>

          </label>

          <label>
            Déverrouillage

            <input
              name="unlock"
              type="datetime-local"
            >

          </label>

          <button
            class="btn secondary"
            type="submit"
          >
            Enregistrer
          </button>

        </form>
      `;

      bindTrainerEvents(
        container
      );
    };

  /* =====================================================
     EVENEMENTS
     ===================================================== */

  const bindTrainerEvents =
    container => {

      const courseForm =
        container.querySelector(
          "#trainerCourseForm"
        );

      const challengeForm =
        container.querySelector(
          "#trainerChallengeForm"
        );

      const quizForm =
        container.querySelector(
          "#trainerQuizForm"
        );

      const writeupForm =
        container.querySelector(
          "#trainerWriteupForm"
        );

      if (
        !courseForm &&
        !challengeForm &&
        !quizForm &&
        !writeupForm
      ) {
        return;
      }

      if (courseForm) {
        courseForm.onsubmit =
          saveCourse;
      }

      if (challengeForm) {
        challengeForm.onsubmit =
          saveChallenge;
      }

      if (quizForm) {
        quizForm.onsubmit =
          saveQuiz;
      }

      if (writeupForm) {
        writeupForm.onsubmit =
          saveWriteup;
      }

      container
        .querySelectorAll(
          "[data-edit-course]"
        )
        .forEach(
          button => {

            button.onclick =
              () =>
                editCourse(
                  button.dataset
                    .editCourse
                );
          }
        );

      container
        .querySelectorAll(
          "[data-edit-ch]"
        )
        .forEach(
          button => {

            button.onclick =
              () =>
                editChallenge(
                  button.dataset
                    .editCh
                );
          }
        );

      container
        .querySelectorAll(
          "[data-del-course]"
        )
        .forEach(
          button => {

            button.onclick =
              () =>
                deleteItem(
                  "course",
                  button.dataset
                    .delCourse
                );
          }
        );

      container
        .querySelectorAll(
          "[data-del-ch]"
        )
        .forEach(
          button => {

            button.onclick =
              () =>
                deleteItem(
                  "challenge",
                  button.dataset
                    .delCh
                );
          }
        );

      container
        .querySelectorAll(
          "[data-lbvis]"
        )
        .forEach(
          button => {

            button.onclick =
              async () => {

                const {
                  error
                } =
                  await state.sb.rpc(
                    "set_event_leaderboard_visibility",
                    {
                      p_event:
                        button.dataset
                          .lbvis,

                      p_visible:
                        button.dataset
                          .visible ===
                        "true"
                    }
                  );

                toast(
                  error
                    ? errFr(error)
                    : "Classement mis à jour."
                );

                if (!error) {
                  await trainer(
                    container
                  );
                }
              };
          }
        );
    };

  /* =====================================================
     CREATION COURS
     ===================================================== */

  const saveCourse =
    async event => {

      event.preventDefault();

      const form =
        new FormData(
          event.target
        );

      const lessons =
        String(
          form.get(
            "lessons"
          ) || ""
        )
          .split("\n")
          .map(
            value =>
              value.trim()
          )
          .filter(Boolean);

      const {
        error
      } =
        await state.sb.rpc(
          "save_course",
          {
            p_id:
              null,

            p_title:
              form.get(
                "title"
              ),

            p_slug:
              "",

            p_description:
              form.get(
                "description"
              ),

            p_level:
              form.get(
                "level"
              ),

            p_icon:
              form.get(
                "icon"
              ),

            p_published:
              true,

            p_lessons:
              lessons
          }
        );

      if (error) {

        toast(
          errFr(error)
        );

        return;
      }

      toast(
        "Cours créé."
      );

      await go(
        "trainer"
      );
    };

  /* =====================================================
     CREATION DEFI
     ===================================================== */

  const saveChallenge =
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
          "save_challenge",
          {
            p_id:
              null,

            p_title:
              form.get(
                "title"
              ),

            p_slug:
              "",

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

            p_published:
              true,

            p_training:
              true,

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

          await go(
            "trainer"
          );

          return;
        }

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
            `Fichier non envoyé : ${errFr(
              upload.error
            )}`
          );

        } else {

          const {
            error:
              metadataError
          } =
            await state.sb
              .from(
                "challenge_files"
              )
              .insert({
                challenge_id:
                  challengeId,

                original_name:
                  file.name.slice(
                    0,
                    255
                  ),

                storage_path:
                  path
              });

          if (
            metadataError
          ) {

            toast(
              `Fichier envoyé mais métadonnées non enregistrées : ${errFr(
                metadataError
              )}`
            );
          }
        }
      }

      toast(
        "Défi d'entraînement créé."
      );

      await go(
        "trainer"
      );
    };

  /* =====================================================
     QUIZ
     ===================================================== */

  const saveQuiz =
    async event => {

      event.preventDefault();

      const form =
        new FormData(
          event.target
        );

      let questions = [];

      try {

        questions =
          String(
            form.get(
              "questions"
            ) || ""
          )
            .split("\n")
            .map(
              value =>
                value.trim()
            )
            .filter(Boolean)
            .map(
              value =>
                JSON.parse(
                  value
                )
            );

      } catch {

        toast(
          "JSON de quiz invalide. Une question JSON par ligne."
        );

        return;
      }

      if (
        !questions.length
      ) {

        toast(
          "Ajoute au moins une question."
        );

        return;
      }

      const {
        error
      } =
        await state.sb.rpc(
          "save_quiz",
          {
            p_course:
              form.get(
                "course"
              ),

            p_title:
              form.get(
                "title"
              ),

            p_questions:
              questions
          }
        );

      toast(
        error
          ? errFr(error)
          : "Quiz enregistré."
      );
    };

  /* =====================================================
     WRITE-UP
     ===================================================== */

  const saveWriteup =
    async event => {

      event.preventDefault();

      const form =
        new FormData(
          event.target
        );

      const unlock =
        form.get(
          "unlock"
        );

      const {
        error
      } =
        await state.sb.rpc(
          "save_writeup",
          {
            p_challenge:
              form.get(
                "challenge"
              ),

            p_title:
              form.get(
                "title"
              ),

            p_content:
              form.get(
                "content"
              ),

            p_unlock_after:
              unlock
                ? new Date(
                    unlock
                  ).toISOString()
                : null
          }
        );

      toast(
        error
          ? errFr(error)
          : "Write-up enregistré."
      );
    };

  /* =====================================================
     MODIFICATION COURS
     ===================================================== */

  const editCourse =
    async id => {

      const course =
        state.cache.courses.find(
          item =>
            item.id === id
        );

      if (!course) {
        return;
      }

      const {
        data: lessons,
        error
      } =
        await state.sb
          .from("lessons")
          .select("*")
          .eq(
            "course_id",
            id
          )
          .order(
            "position"
          );

      if (error) {
        toast(
          errFr(error)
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

            <h2>
              Modifier le cours
            </h2>

            <button
              id="closeCourseModal"
              type="button"
            >
              Fermer
            </button>

          </div>

          <form
            id="editCourseForm"
            class="form"
          >

            <label>
              Titre

              <input
                name="title"
                value="${esc(
                  course.title
                )}"
                required
              >

            </label>

            <label>
              Description

              <textarea
                name="description"
                rows="5"
              >${esc(
                course.description ||
                ""
              )}</textarea>

            </label>

            <div class="two">

              <label>
                Niveau

                <select name="level">

                  ${
                    [
                      "Débutant",
                      "Intermédiaire",
                      "Avancé"
                    ]
                      .map(
                        level =>
                          `
                            <option
                              ${
                                course.level ===
                                level
                                  ? "selected"
                                  : ""
                              }
                            >
                              ${esc(
                                level
                              )}
                            </option>
                          `
                      )
                      .join("")
                  }

                </select>

              </label>

              <label>
                Icône

                <input
                  name="icon"
                  value="${esc(
                    course.icon ||
                    ""
                  )}"
                >

              </label>

            </div>

            <label>
              Leçons

              <textarea
                name="lessons"
                rows="8"
              >${(lessons || [])
                .map(
                  lesson =>
                    lesson.title ||
                    ""
                )
                .join("\n")}</textarea>

            </label>

            <button
              class="btn primary"
            >
              Enregistrer
            </button>

          </form>

        </div>
      `;

      document.body.appendChild(
        modal
      );

      modal
        .querySelector(
          "#closeCourseModal"
        )
        .onclick =
          () =>
            modal.remove();

      modal
        .querySelector(
          "#editCourseForm"
        )
        .onsubmit =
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
                "save_course",
                {
                  p_id:
                    id,

                  p_title:
                    form.get(
                      "title"
                    ),

                  p_slug:
                    "",

                  p_description:
                    form.get(
                      "description"
                    ),

                  p_level:
                    form.get(
                      "level"
                    ),

                  p_icon:
                    form.get(
                      "icon"
                    ),

                  p_published:
                    true,

                  p_lessons:
                    String(
                      form.get(
                        "lessons"
                      ) || ""
                    )
                      .split(
                        "\n"
                      )
                      .map(
                        value =>
                          value.trim()
                      )
                      .filter(
                        Boolean
                      )
                }
              );

            toast(
              error
                ? errFr(error)
                : "Cours modifié."
            );

            if (!error) {

              modal.remove();

              await go(
                "trainer"
              );
            }
          };
    };

  /* =====================================================
     MODIFICATION DEFI
     ===================================================== */

  const editChallenge =
    async id => {

      const challenge =
        state.cache.challenges.find(
          item =>
            item.id === id
        );

      if (!challenge) {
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

            <h2>
              Modifier le défi
            </h2>

            <button
              id="closeChallengeModal"
              type="button"
            >
              Fermer
            </button>

          </div>

          <form
            id="editChallengeForm"
            class="form"
          >

            <label>
              Titre

              <input
                name="title"
                maxlength="120"
                value="${esc(
                  challenge.title
                )}"
                required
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
                            value="${esc(value)}"
                            ${
                              challenge.category ===
                              value
                                ? "selected"
                                : ""
                            }
                          >
                            ${esc(label)}
                          </option>
                        `
                    )
                    .join("")}

                </select>

              </label>

              <label>
                Difficulté

                <select name="difficulty">

                  ${
                    Object.entries(
                      difficultyLabels
                    )
                      .map(
                        ([value, label]) =>
                          `
                            <option
                              value="${esc(
                                value
                              )}"
                              ${
                                challenge.difficulty ===
                                value
                                  ? "selected"
                                  : ""
                              }
                            >
                              ${esc(
                                label
                              )}
                            </option>
                          `
                      )
                      .join("")
                  }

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
                  value="${esc(
                    challenge.base_points
                  )}"
                >

              </label>

              <label>
                Points minimum

                <input
                  name="min"
                  type="number"
                  min="1"
                  max="10000"
                  value="${esc(
                    challenge.min_points
                  )}"
                >

              </label>

            </div>

            <label>
              Description

              <textarea
                name="description"
                maxlength="10000"
                rows="6"
              >${esc(
                challenge.description ||
                ""
              )}</textarea>

            </label>

            <label>
              Flag

              <input
                name="flag"
                maxlength="512"
                autocomplete="off"
                value=""
                placeholder="Entrer le flag pour le modifier"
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
                value="${esc(
                  challenge.hint ||
                  ""
                )}"
              >

            </label>

            <label>
              Laboratoire

              <input
                name="lab"
                type="url"
                value="${esc(
                  challenge.lab_url ||
                  ""
                )}"
              >

            </label>

            <label>

              <input
                class="inlinecheck"
                name="dynamic"
                type="checkbox"
                ${
                  challenge.dynamic_enabled
                    ? "checked"
                    : ""
                }
              >

              Points dynamiques

            </label>

            <label>

              <input
                class="inlinecheck"
                name="training"
                type="checkbox"
                ${
                  challenge.training_enabled
                    ? "checked"
                    : ""
                }
              >

              Disponible à l'entraînement

            </label>

            <button
              class="btn primary"
            >
              Enregistrer
            </button>

          </form>

        </div>
      `;

      document.body.appendChild(
        modal
      );

      modal
        .querySelector(
          "#closeChallengeModal"
        )
        .onclick =
          () =>
            modal.remove();

      modal
        .querySelector(
          "#editChallengeForm"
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

            const flag =
              String(
                form.get(
                  "flag"
                ) || ""
              ).trim();

            const {
              error
            } =
              await state.sb.rpc(
                "save_challenge",
                {
                  p_id:
                    id,

                  p_title:
                    form.get(
                      "title"
                    ),

                  p_slug:
                    "",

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
                    flag ||
                    null,

                  p_hint:
                    form.get(
                      "hint"
                    ),

                  p_published:
                    true,

                  p_training:
                    form.get(
                      "training"
                    ) === "on",

                  p_lab_url:
                    lab
                }
              );

            toast(
              error
                ? errFr(error)
                : "Défi modifié."
            );

            if (!error) {

              modal.remove();

              await go(
                "trainer"
              );
            }
          };
    };

  /* =====================================================
     SUPPRESSION
     ===================================================== */

  const deleteItem =
    async (
      type,
      id
    ) => {

      if (
        !window.confirm(
          "Confirmer la suppression ?"
        )
      ) {
        return;
      }

      const rpc =
        type === "course"
          ? "delete_course"
          : "delete_challenge";

      const {
        error
      } =
        await state.sb.rpc(
          rpc,
          {
            p_id:
              id
          }
        );

      toast(
        error
          ? errFr(error)
          : "Élément supprimé."
      );

      if (!error) {

        await go(
          "trainer"
        );
      }
    };

  return {
    trainer
  };
};

export {
  createTrainerPage
};