import { state } from "../core/state.js";
import {
  esc,
  errFr
} from "../core/utils.js";

const createCoursesPage = ({
  go,
  toast,
  refreshMe,
  showAiModal
}) => {

  const renderQuiz = async (element, quiz) => {
    const sb = state.sb;
    const me = state.me;

    const [
      { data: questions },
      { data: result }
    ] = await Promise.all([
      sb
        .from("quiz_questions")
        .select("*")
        .eq("quiz_id", quiz.id)
        .order("position"),

      sb
        .from("quiz_results")
        .select("*")
        .eq("quiz_id", quiz.id)
        .eq("user_id", me.id)
        .maybeSingle()
    ]);

    element.innerHTML = `
      <div class="card">
        <h2>${esc(quiz.title)}</h2>

        ${
          result
            ? `
              <p>
                ${result.score}/${result.total}
                —
                ${result.passed ? "Réussi" : "À refaire"}
              </p>
            `
            : ""
        }

        <form id="qf" class="form">

          ${(questions || [])
            .map(
              (question, index) => `
                <div class="panel">

                  <strong>
                    ${index + 1}.
                    ${esc(question.question)}
                  </strong>

                  ${(question.options || [])
                    .map(
                      (option, optionIndex) => `
                        <label>
                          <input
                            class="inlinecheck"
                            type="radio"
                            name="q${index}"
                            value="${optionIndex}"
                            required
                          >

                          ${esc(option)}
                        </label>
                      `
                    )
                    .join("")}

                </div>
              `
            )
            .join("")}

          <button class="btn primary">
            Envoyer
          </button>

        </form>
      </div>
    `;

    const form = element.querySelector("#qf");

    if (!form) {
      return;
    }

    form.onsubmit = async event => {
      event.preventDefault();

      const formData =
        new FormData(event.target);

      const answers =
        (questions || []).map(
          (_, index) =>
            Number(
              formData.get(`q${index}`)
            )
        );

      const {
        data,
        error
      } = await sb.rpc(
        "submit_quiz",
        {
          p_quiz: quiz.id,
          p_answers: answers
        }
      );

      if (error) {
        toast(`Erreur : ${errFr(error)}`);
        return;
      }

      toast(
        `${data.passed ? "Réussi" : "À refaire"} ` +
        `${data.score}/${data.total}`
      );

      await renderQuiz(
        element,
        quiz
      );
    };
  };

  const openCourse = async (
    id,
    focusLessonId = null
  ) => {

    const sb = state.sb;
    const me = state.me;

    if (!sb || !me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    const content =
      document.getElementById("content");

    if (!content) {
      return;
    }

    const [
      { data: course },
      { data: lessons },
      { data: progress },
      { data: quiz }
    ] = await Promise.all([

      sb
        .from("courses")
        .select("*")
        .eq("id", id)
        .single(),

      sb
        .from("lessons")
        .select("*")
        .eq("course_id", id)
        .order("position"),

      sb
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", me.id),

      sb
        .from("quizzes")
        .select("*")
        .eq("course_id", id)
        .maybeSingle()
    ]);

    if (!course) {
      throw new Error(
        "Cours introuvable."
      );
    }

    const completedLessons =
      new Set(
        (progress || [])
          .map(x => x.lesson_id)
      );

    state.cyberBotContext = {
      page: "course",
      course: {
        id: course.id,
        title: course.title
      }
    };

    content.innerHTML = `
      <button
        class="btn ghost"
        id="back"
      >
        ← Retour
      </button>

      <section class="hero mt">

        <h1>
          ${esc(course.icon)}
          ${esc(course.title)}
        </h1>

        <p>
          ${esc(course.description || "")}
        </p>

        ${
          state.appState.ai_enabled
            ? `
              <button
                class="btn secondary"
                id="askAiCourse"
              >
                Demander à CyberBot
                sur ce cours
              </button>
            `
            : ""
        }

      </section>

      <div class="card">

        ${(lessons || [])
          .map(
            lesson => `
              <div
                class="lesson between"
                data-lesson-id="${lesson.id}"
              >

                <div>

                  <strong>
                    ${esc(lesson.title)}
                  </strong>

                  <p>
                    ${esc(lesson.content || "")}
                  </p>

                  ${
                    state.appState.ai_enabled
                      ? `
                        <button
                          class="btn ghost ai-lesson-btn"
                          data-ai-lesson="${lesson.id}"
                        >
                          Expliquer cette leçon
                        </button>
                      `
                      : ""
                  }

                </div>

                <button
                  class="btn ${
                    completedLessons.has(lesson.id)
                      ? "success"
                      : "secondary"
                  }"
                  data-l="${lesson.id}"
                >
                  ${
                    completedLessons.has(lesson.id)
                      ? "Validé"
                      : "Valider"
                  }
                </button>

              </div>
            `
          )
          .join("")}

      </div>

      <div
        id="quiz"
        class="mt"
      ></div>
    `;

    const back =
      content.querySelector("#back");

    if (back) {
      back.onclick = () =>
        go("courses");
    }

    const askAiCourse =
      content.querySelector(
        "#askAiCourse"
      );

    if (askAiCourse) {
      askAiCourse.onclick = () =>
        showAiModal({
          page: "course",
          course: {
            id: course.id,
            title: course.title
          }
        });
    }

    content
      .querySelectorAll(
        "[data-ai-lesson]"
      )
      .forEach(button => {

        button.onclick = () => {

          const lesson =
            (lessons || []).find(
              x =>
                x.id ===
                button.dataset.aiLesson
            );

          if (!lesson) {
            return;
          }

          showAiModal({
            page: "course",
            course: {
              id: course.id,
              title: course.title
            },
            lesson: {
              id: lesson.id,
              title: lesson.title
            }
          });
        };

      });

    content
      .querySelectorAll("[data-l]")
      .forEach(button => {

        button.onclick = async () => {

          const {
            data,
            error
          } = await sb.rpc(
            "mark_lesson_complete",
            {
              p_lesson:
                button.dataset.l
            }
          );

          if (error) {
            toast(
              `Erreur : ${errFr(error)}`
            );
            return;
          }

          toast(
            data.new
              ? `+${data.xp} XP`
              : "Déjà validé"
          );

          await refreshMe();

          await openCourse(
            id,
            button.dataset.l
          );
        };

      });

    const quizElement =
      content.querySelector("#quiz");

    if (quiz) {
      await renderQuiz(
        quizElement,
        quiz
      );
    }

    if (focusLessonId) {

      setTimeout(() => {

        const lessonElement =
          content.querySelector(
            `[data-lesson-id="${CSS.escape(
              String(focusLessonId)
            )}"]`
          );

        if (!lessonElement) {
          return;
        }

        lessonElement.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });

        lessonElement.style.outline =
          "2px solid rgba(103,217,255,.65)";

        setTimeout(() => {
          lessonElement.style.outline = "";
        }, 2200);

      }, 120);
    }
  };

  const courses = async content => {

    const sb = state.sb;
    const me = state.me;

    if (!sb || !me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    const [
      { data: coursesData },
      { data: lessons },
      { data: progress }
    ] = await Promise.all([

      sb
        .from("courses")
        .select("*")
        .eq("published", true)
        .order("created_at"),

      sb
        .from("lessons")
        .select("id,course_id"),

      sb
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", me.id)

    ]);

    state.cache.courses =
      coursesData || [];

    const completedLessons =
      new Set(
        (progress || [])
          .map(x => x.lesson_id)
      );

    content.innerHTML = `
      <section class="hero">
        <h1>Cours</h1>
      </section>

      <div class="grid cols3">

        ${(coursesData || [])
          .map(course => {

            const courseLessons =
              (lessons || [])
                .filter(
                  lesson =>
                    lesson.course_id ===
                    course.id
                );

            const completed =
              courseLessons.filter(
                lesson =>
                  completedLessons.has(
                    lesson.id
                  )
              ).length;

            const percentage =
              courseLessons.length
                ? completed * 100 /
                  courseLessons.length
                : 0;

            return `
              <div class="card course-card">

                <div class="course-icon">
                  ${esc(course.icon)}
                </div>

                <h3>
                  ${esc(course.title)}
                </h3>

                <span class="badge">
                  ${esc(course.level)}
                </span>

                <p>
                  ${completed}/${courseLessons.length}
                  leçons
                </p>

                <div class="progress">
                  <span
                    style="width:${percentage}%"
                  ></span>
                </div>

                <button
                  class="btn secondary"
                  data-course="${course.id}"
                >
                  Ouvrir
                </button>

              </div>
            `;
          })
          .join("")}

      </div>
    `;

    content
      .querySelectorAll(
        "[data-course]"
      )
      .forEach(button => {

        button.onclick = () =>
          openCourse(
            button.dataset.course
          );

      });
  };

  return {
    courses,
    openCourse
  };
};

export {
  createCoursesPage
};