import { state } from "../core/state.js";
import {
  esc,
  errFr
} from "../core/utils.js";

const createAssistant = ({
  go,
  openCourse,
  toast
}) => {

  /* =========================================================
     DESIGN CYBERBOT
     ========================================================= */

  const ensureCyberBotStyles = () => {

    if (
      document.getElementById(
        "cyberbotModernStyles"
      )
    ) {
      return;
    }

    const style =
      document.createElement("style");

    style.id =
      "cyberbotModernStyles";

    style.textContent = `

      /* =========================
         FLOATING CYBERBOT
         ========================= */

      #cyberbotWidget {
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 1200;

        display: flex;
        align-items: flex-end;
        gap: 12px;

        touch-action: none;
        user-select: none;
      }

      #cyberbotWidget .cb-bubble {
        max-width: 270px;

        padding: 11px 14px;

        background:
          rgba(11,15,24,.96);

        border:
          1px solid
          rgba(255,255,255,.10);

        border-left:
          2px solid
          #e5484d;

        border-radius:
          10px 10px 3px 10px;

        color:
          #e8edf5;

        font-size:
          13px;

        line-height:
          1.45;

        box-shadow:
          0 18px 50px
          rgba(0,0,0,.42);

        opacity:
          0;

        transform:
          translateY(8px);

        pointer-events:
          none;

        transition:
          .22s ease;
      }

      #cyberbotWidget.show-bubble
      .cb-bubble {
        opacity: 1;
        transform: none;
      }

      #cyberbotWidget
      .cb-mascot {

        width: 64px;
        height: 64px;

        padding: 0;

        border:
          1px solid
          rgba(255,255,255,.12);

        border-radius:
          16px;

        background:
          #0c111b;

        cursor: grab;

        box-shadow:
          0 18px 45px
          rgba(0,0,0,.48);

        transition:
          transform .2s ease,
          border-color .2s ease,
          box-shadow .2s ease;
      }

      #cyberbotWidget
      .cb-mascot:hover {
        transform:
          translateY(-3px);

        border-color:
          rgba(229,72,77,.65);

        box-shadow:
          0 20px 55px
          rgba(229,72,77,.15);
      }

      #cyberbotWidget
      .cb-mascot:active {
        cursor: grabbing;
      }

      /* =========================
         MODAL
         ========================= */

      .cyberbot-modal {
        width:
          min(920px, 94vw);

        height:
          min(760px, 88vh);

        display:
          flex;

        flex-direction:
          column;

        overflow:
          hidden;

        padding:
          0 !important;

        background:
          #090d14;

        border:
          1px solid
          rgba(255,255,255,.10);

        box-shadow:
          0 30px 100px
          rgba(0,0,0,.65);

        border-radius:
          16px;
      }

      /* =========================
         HEADER
         ========================= */

      .cyberbot-header {

        display:
          flex;

        align-items:
          center;

        justify-content:
          space-between;

        gap:
          16px;

        padding:
          18px 20px;

        border-bottom:
          1px solid
          rgba(255,255,255,.08);

        background:
          #0d131d;
      }

      .cyberbot-brand {

        display:
          flex;

        align-items:
          center;

        gap:
          12px;
      }

      .cyberbot-mark {

        width:
          40px;

        height:
          40px;

        display:
          grid;

        place-items:
          center;

        border-radius:
          10px;

        background:
          #e5484d;

        color:
          white;

        font-weight:
          900;

        font-size:
          14px;

        letter-spacing:
          .08em;
      }

      .cyberbot-title {
        margin:
          0;

        font-size:
          16px;
      }

      .cyberbot-status {

        display:
          flex;

        align-items:
          center;

        gap:
          7px;

        margin-top:
          3px;

        color:
          #8995a8;

        font-size:
          11px;
      }

      .cyberbot-status-dot {

        width:
          7px;

        height:
          7px;

        border-radius:
          50%;

        background:
          #61d99b;

        box-shadow:
          0 0 10px
          rgba(97,217,155,.5);
      }

      /* =========================
         CONTEXT BAR
         ========================= */

      .cyberbot-context {

        display:
          flex;

        align-items:
          center;

        gap:
          8px;

        padding:
          9px 20px;

        background:
          rgba(255,255,255,.025);

        border-bottom:
          1px solid
          rgba(255,255,255,.06);

        font-size:
          12px;

        color:
          #9ca8ba;
      }

      .cyberbot-context-label {
        color:
          #667386;

        text-transform:
          uppercase;

        letter-spacing:
          .08em;

        font-size:
          10px;
      }

      /* =========================
         CHAT
         ========================= */

      .cyberbot-chat {

        flex:
          1;

        overflow-y:
          auto;

        padding:
          28px;

        display:
          flex;

        flex-direction:
          column;

        gap:
          18px;

        scrollbar-width:
          thin;

        scrollbar-color:
          #2b3443 transparent;
      }

      .cyberbot-welcome {

        max-width:
          650px;

        margin:
          auto;

        text-align:
          center;

        padding:
          35px 20px;
      }

      .cyberbot-welcome-mark {

        width:
          58px;

        height:
          58px;

        margin:
          0 auto 18px;

        display:
          grid;

        place-items:
          center;

        border:
          1px solid
          rgba(229,72,77,.4);

        border-radius:
          14px;

        color:
          #e5484d;

        font-weight:
          900;

        letter-spacing:
          .08em;
      }

      .cyberbot-welcome h2 {
        margin:
          0 0 8px;

        font-size:
          22px;
      }

      .cyberbot-welcome p {
        margin:
          0;

        color:
          #8995a8;

        line-height:
          1.6;
      }

      /* =========================
         MESSAGES
         ========================= */

      .cyberbot-message {

        width:
          fit-content;

        max-width:
          min(760px, 86%);

        padding:
          12px 15px;

        border:
          1px solid
          rgba(255,255,255,.08);

        border-radius:
          12px;

        line-height:
          1.6;

        font-size:
          14px;
      }

      .cyberbot-message.model {

        align-self:
          flex-start;

        background:
          #101722;

        border-left:
          2px solid
          #e5484d;
      }

      .cyberbot-message.user {

        align-self:
          flex-end;

        background:
          #171d28;

        color:
          #edf2f7;
      }

      .cyberbot-message.error {

        align-self:
          flex-start;

        background:
          rgba(229,72,77,.08);

        border-color:
          rgba(229,72,77,.25);

        color:
          #ff9b9f;
      }

      .cyberbot-message-meta {

        margin-bottom:
          5px;

        color:
          #687588;

        font-size:
          10px;

        text-transform:
          uppercase;

        letter-spacing:
          .08em;
      }

      /* =========================
         SOURCES
         ========================= */

      .cyberbot-sources {

        display:
          flex;

        flex-wrap:
          wrap;

        gap:
          7px;

        margin-top:
          12px;

        padding-top:
          10px;

        border-top:
          1px solid
          rgba(255,255,255,.06);
      }

      .cyberbot-source {

        padding:
          7px 10px;

        border:
          1px solid
          rgba(255,255,255,.09);

        border-radius:
          8px;

        background:
          rgba(255,255,255,.025);

        color:
          #aab6c7;

        font-size:
          11px;

        cursor:
          pointer;

        transition:
          .18s ease;
      }

      .cyberbot-source:hover {

        color:
          white;

        border-color:
          rgba(229,72,77,.45);

        background:
          rgba(229,72,77,.07);
      }

      /* =========================
         QUICK ACTIONS
         ========================= */

      .cyberbot-quick {

        display:
          flex;

        flex-wrap:
          wrap;

        gap:
          8px;

        margin:
          0 auto;

        max-width:
          700px;
      }

      .cyberbot-quick button {

        padding:
          8px 11px;

        border:
          1px solid
          rgba(255,255,255,.09);

        border-radius:
          8px;

        background:
          rgba(255,255,255,.025);

        color:
          #aeb9c8;

        cursor:
          pointer;

        font-size:
          11px;

        transition:
          .18s ease;
      }

      .cyberbot-quick button:hover {

        border-color:
          rgba(229,72,77,.45);

        color:
          white;
      }

      /* =========================
         COMPOSER
         ========================= */

      .cyberbot-composer {

        padding:
          14px 18px 18px;

        border-top:
          1px solid
          rgba(255,255,255,.08);

        background:
          #0c121b;
      }

      .cyberbot-input-wrap {

        display:
          flex;

        align-items:
          flex-end;

        gap:
          10px;

        padding:
          9px;

        border:
          1px solid
          rgba(255,255,255,.10);

        border-radius:
          12px;

        background:
          #080c12;

        transition:
          border-color .18s ease;
      }

      .cyberbot-input-wrap:focus-within {
        border-color:
          rgba(229,72,77,.55);
      }

      .cyberbot-input {

        flex:
          1;

        min-height:
          44px;

        max-height:
          150px;

        resize:
          vertical;

        border:
          0 !important;

        outline:
          0 !important;

        background:
          transparent !important;

        color:
          #edf2f7;

        padding:
          9px;

        font:
          inherit;
      }

      .cyberbot-send {

        min-width:
          92px;

        height:
          42px;

        border:
          0;

        border-radius:
          9px;

        background:
          #e5484d;

        color:
          white;

        font-weight:
          700;

        cursor:
          pointer;

        transition:
          .18s ease;
      }

      .cyberbot-send:hover {
        background:
          #f05a5f;
      }

      .cyberbot-send:disabled {
        opacity:
          .5;

        cursor:
          wait;
      }

      .cyberbot-disclaimer {

        margin:
          8px 3px 0;

        color:
          #5f6b7c;

        font-size:
          10px;
      }

      /* =========================
         TYPING
         ========================= */

      .cyberbot-typing {

        display:
          flex;

        align-items:
          center;

        gap:
          5px;
      }

      .cyberbot-typing span {

        width:
          5px;

        height:
          5px;

        border-radius:
          50%;

        background:
          #8794a7;

        animation:
          cyberTyping 1.1s infinite;
      }

      .cyberbot-typing span:nth-child(2) {
        animation-delay:
          .15s;
      }

      .cyberbot-typing span:nth-child(3) {
        animation-delay:
          .3s;
      }

      @keyframes cyberTyping {
        0%, 60%, 100% {
          opacity: .25;
          transform: translateY(0);
        }

        30% {
          opacity: 1;
          transform: translateY(-3px);
        }
      }

      /* =========================
         MOBILE
         ========================= */

      @media(max-width:700px) {

        #cyberbotWidget {
          right:
            12px;

          bottom:
            12px;
        }

        #cyberbotWidget
        .cb-bubble {
          display:
            none;
        }

        .cyberbot-modal {
          width:
            96vw;

          height:
            92vh;

          border-radius:
            12px;
        }

        .cyberbot-chat {
          padding:
            18px 14px;
        }

        .cyberbot-message {
          max-width:
            94%;
        }

        .cyberbot-send {
          min-width:
            72px;
        }
      }
    `;

    document.head.appendChild(
      style
    );
  };

  /* =========================================================
     CONTEXT
     ========================================================= */

  const contextLabel = context => {

    if (context?.lesson?.title) {
      return `Leçon : ${context.lesson.title}`;
    }

    if (context?.course?.title) {
      return `Cours : ${context.course.title}`;
    }

    if (context?.challenge?.title) {
      return `Défi : ${context.challenge.title}`;
    }

    if (context?.page === "ctf") {
      return "Espace CTF";
    }

    if (context?.page === "training") {
      return "Arène d'entraînement";
    }

    if (context?.page === "statistics") {
      return "Statistiques";
    }

    return "Plateforme CYBSEC ENI";
  };

  /* =========================================================
     NAVIGATION NATURELLE
     ========================================================= */

  const tryCyberBotNavigation =
    async (
      message,
      modal
    ) => {

      const text =
        String(
          message || ""
        )
          .toLowerCase()
          .normalize("NFD")
          .replace(
            /[\u0300-\u036f]/g,
            ""
          );

      const routes = [
        [
          /\b(calendrier|prochain evenement|evenements?)\b/,
          "calendar",
          "J’ouvre le calendrier."
        ],

        [
          /\b(profil|photo de profil)\b/,
          "profile",
          "J’ouvre ton profil."
        ],

        [
          /\b(classement|classements|rang)\b/,
          "leaderboard",
          "J’ouvre les classements."
        ],

        [
          /\b(equipe|equipes)\b/,
          "teams",
          "J’ouvre les équipes."
        ],

        [
          /\b(entrainement|training|arene)\b/,
          "training",
          "J’ouvre l’arène d’entraînement."
        ],

        [
          /\b(archives? ctf|anciens? ctf)\b/,
          "archives",
          "J’ouvre les archives CTF."
        ],

        [
          /\b(ctf hebdomadaire|weekly ctf|competition)\b/,
          "ctf",
          "J’ouvre le CTF hebdomadaire."
        ],

        [
          /\b(cours|lecons?)\b/,
          "courses",
          "J’ouvre les cours."
        ]
      ];

      if (
        !/(ouvre|aller|va |montre|affiche|emmene|navigue|trouve)/
          .test(text)
      ) {
        return null;
      }

      if (
        /cours/.test(text)
      ) {

        let courses =
          state.cache.courses ||
          [];

        if (
          !courses.length &&
          state.sb
        ) {

          const {
            data
          } =
            await state.sb
              .from("courses")
              .select(
                "id,title"
              )
              .eq(
                "published",
                true
              );

          courses =
            data || [];

          state.cache.courses =
            courses;
        }

        const normalized =
          value =>
            String(
              value || ""
            )
              .toLowerCase()
              .normalize("NFD")
              .replace(
                /[\u0300-\u036f]/g,
                ""
              );

        const found =
          courses.find(
            item =>
              text.includes(
                normalized(
                  item.title
                )
              )
          );

        if (found) {

          modal?.remove();

          await go(
            "courses"
          );

          setTimeout(
            () =>
              openCourse(
                found.id
              ),
            80
          );

          return `J’ouvre le cours « ${found.title} ».`;
        }
      }

      const route =
        routes.find(
          ([regexp]) =>
            regexp.test(text)
        );

      if (!route) {
        return null;
      }

      modal?.remove();

      await go(
        route[1]
      );

      return route[2];
    };

  /* =========================================================
     API IA
     ========================================================= */

  const askAi =
    async (
      message,
      context,
      history = []
    ) => {

      const sb =
        state.sb;

      if (!sb) {
        throw new Error(
          "Client Supabase non initialisé."
        );
      }

      const {
        data,
        error
      } =
        await sb.functions.invoke(
          "cyberclub-ai",
          {
            body: {
              message,
              context,
              history
            }
          }
        );

      if (error) {
        throw new Error(
          error.message ||
          "Assistant IA indisponible."
        );
      }

      if (data?.error) {
        throw new Error(
          data.error
        );
      }

      return {
        answer:
          data?.answer || "",

        sources:
          Array.isArray(
            data?.sources
          )
            ? data.sources
            : []
      };
    };

  /* =========================================================
     MODAL CYBERBOT
     ========================================================= */

  const showAiModal =
    (
      context = null
    ) => {

      ensureCyberBotStyles();

      const currentContext =
        context ||
        {
          ...state.cyberBotContext,
          page:
            state.cyberBotContext
              ?.page ||
            state.page
        };

      const modal =
        document.createElement(
          "div"
        );

      modal.className =
        "modalbg";

      const greeting =
        currentContext.lesson?.title
          ? `Je vois que tu travailles sur « ${currentContext.lesson.title} ». Pose-moi une question sur cette leçon.`

          : currentContext.course?.title
            ? `Je peux consulter les leçons publiées de « ${currentContext.course.title} » pour t’aider.`

            : currentContext.challenge?.title
              ? `Tu travailles sur le défi « ${currentContext.challenge.title} ». Je peux t'aider à raisonner sans révéler directement la solution.`

              : "Je peux expliquer les ressources du club, t’aider à apprendre une notion de cybersécurité ou naviguer dans la plateforme.";

      modal.innerHTML = `

        <div
          class="cyberbot-modal"
        >

          <header
            class="cyberbot-header"
          >

            <div
              class="cyberbot-brand"
            >

              <div
                class="cyberbot-mark"
              >
                CB
              </div>

              <div>

                <h2
                  class="cyberbot-title"
                >
                  CyberBot
                </h2>

                <div
                  class="cyberbot-status"
                >

                  <span
                    class="cyberbot-status-dot"
                  ></span>

                  Assistant CYBSEC ENI

                </div>

              </div>

            </div>

            <button
              id="cyberbotClose"
              class="btn ghost"
              type="button"
            >
              Fermer
            </button>

          </header>

          <div
            class="cyberbot-context"
          >

            <span
              class="cyberbot-context-label"
            >
              Contexte
            </span>

            <span>
              ${esc(
                contextLabel(
                  currentContext
                )
              )}
            </span>

          </div>

          <main
            id="cyberbotChat"
            class="cyberbot-chat"
          >

            <div
              class="cyberbot-welcome"
            >

              <div
                class="cyberbot-welcome-mark"
              >
                CB
              </div>

              <h2>
                Comment puis-je t'aider ?
              </h2>

              <p>
                Pose une question sur les réseaux,
                Linux, Windows, cybersécurité,
                CTF ou les cours du club.
              </p>

            </div>

            <div
              class="cyberbot-message model"
            >

              <div
                class="cyberbot-message-meta"
              >
                CyberBot
              </div>

              ${esc(
                greeting
              )}

            </div>

            <div
              class="cyberbot-quick"
            >

              <button
                type="button"
                data-prompt="Explique-moi cette notion simplement."
              >
                Expliquer cette notion
              </button>

              <button
                type="button"
                data-prompt="Que dois-je apprendre ensuite ?"
              >
                Que travailler ensuite ?
              </button>

              <button
                type="button"
                data-prompt="Ouvre le calendrier."
              >
                Voir le calendrier
              </button>

            </div>

          </main>

          <footer
            class="cyberbot-composer"
          >

            <form
              id="cyberbotForm"
            >

              <div
                class="cyberbot-input-wrap"
              >

                <textarea
                  id="cyberbotInput"
                  name="message"
                  class="cyberbot-input"
                  maxlength="4000"
                  rows="2"
                  required
                  placeholder="Écris ta question..."
                ></textarea>

                <button
                  id="cyberbotSend"
                  class="cyberbot-send"
                  type="submit"
                >
                  Envoyer
                </button>

              </div>

              <div
                class="cyberbot-disclaimer"
              >
                Les flags secrets et les réponses privées
                ne sont jamais transmis à l'IA.
              </div>

            </form>

          </footer>

        </div>
      `;

      document.body.appendChild(
        modal
      );

      const chat =
        modal.querySelector(
          "#cyberbotChat"
        );

      const form =
        modal.querySelector(
          "#cyberbotForm"
        );

      const input =
        modal.querySelector(
          "#cyberbotInput"
        );

      const send =
        modal.querySelector(
          "#cyberbotSend"
        );

      const history =
        [];

      modal
        .querySelector(
          "#cyberbotClose"
        )
        .onclick =
          () =>
            modal.remove();

      modal.onclick =
        event => {

          if (
            event.target ===
            modal
          ) {
            modal.remove();
          }
        };

      /* -------------------------
         ADD MESSAGE
         ------------------------- */

      const addMessage =
        (
          role,
          text,
          sources = []
        ) => {

          const message =
            document.createElement(
              "div"
            );

          message.className =
            `cyberbot-message ${role}`;

          const label =
            role === "user"
              ? "Vous"
              : role === "error"
                ? "Erreur"
                : "CyberBot";

          message.innerHTML = `

            <div
              class="cyberbot-message-meta"
            >
              ${label}
            </div>

            <div>
              ${esc(
                text
              ).replace(
                /\n/g,
                "<br>"
              )}
            </div>

          `;

          if (
            role === "model" &&
            sources.length
          ) {

            const sourceBox =
              document.createElement(
                "div"
              );

            sourceBox.className =
              "cyberbot-sources";

            sources
              .slice(0, 5)
              .forEach(
                source => {

                  const button =
                    document.createElement(
                      "button"
                    );

                  button.type =
                    "button";

                  button.className =
                    "cyberbot-source";

                  button.textContent =
                    `${source.course_title || "Cours"} → ${source.lesson_title || "Leçon"}`;

                  button.onclick =
                    async () => {

                      modal.remove();

                      if (
                        source.course_id
                      ) {

                        await go(
                          "courses"
                        );

                        setTimeout(
                          () =>
                            openCourse(
                              source.course_id,
                              source.lesson_id
                            ),
                          80
                        );
                      }
                    };

                  sourceBox.appendChild(
                    button
                  );
                }
              );

            message.appendChild(
              sourceBox
            );
          }

          chat.appendChild(
            message
          );

          chat.scrollTop =
            chat.scrollHeight;

          return message;
        };

      /* -------------------------
         TYPING INDICATOR
         ------------------------- */

      const showTyping =
        () => {

          const typing =
            document.createElement(
              "div"
            );

          typing.className =
            "cyberbot-message model";

          typing.id =
            "cyberbotTyping";

          typing.innerHTML = `

            <div
              class="cyberbot-message-meta"
            >
              CyberBot
            </div>

            <div
              class="cyberbot-typing"
            >

              <span></span>
              <span></span>
              <span></span>

            </div>
          `;

          chat.appendChild(
            typing
          );

          chat.scrollTop =
            chat.scrollHeight;
        };

      const removeTyping =
        () => {

          document
            .getElementById(
              "cyberbotTyping"
            )
            ?.remove();
        };

      /* -------------------------
         QUICK ACTIONS
         ------------------------- */

      modal
        .querySelectorAll(
          "[data-prompt]"
        )
        .forEach(
          button => {

            button.onclick =
              () => {

                input.value =
                  button.dataset.prompt;

                input.focus();
              };
          }
        );

      /* -------------------------
         SEND
         ------------------------- */

      form.onsubmit =
        async event => {

          event.preventDefault();

          const message =
            String(
              input.value || ""
            ).trim();

          if (!message) {
            return;
          }

          addMessage(
            "user",
            message
          );

          history.push({
            role: "user",
            text: message
          });

          input.value =
            "";

          input.focus();

          send.disabled =
            true;

          send.textContent =
            "Analyse...";

          showTyping();

          try {

            const navigation =
              await tryCyberBotNavigation(
                message,
                modal
              );

            if (
              navigation
            ) {

              removeTyping();

              addMessage(
                "model",
                navigation
              );

              history.push({
                role: "model",
                text: navigation
              });

              return;
            }

            const response =
              await askAi(
                message,
                currentContext,
                history.slice(-8)
              );

            removeTyping();

            addMessage(
              "model",
              response.answer,
              response.sources
            );

            history.push({
              role: "model",
              text:
                response.answer
            });

          } catch (
            error
          ) {

            removeTyping();

            addMessage(
              "error",
              errFr(error)
            );

          } finally {

            if (
              document.body.contains(
                send
              )
            ) {

              send.disabled =
                false;

              send.textContent =
                "Envoyer";
            }
          }
        };

      setTimeout(
        () =>
          input.focus(),
        80
      );
    };

  /* =========================================================
     FLOATING BOT
     ========================================================= */

  const botHint =
    () => {

      const page =
        state.page;

      if (
        page === "courses"
      ) {
        return "Besoin d'une explication sur une leçon ?";
      }

      if (
        page === "training"
      ) {
        return "Besoin d'un indice pédagogique ?";
      }

      if (
        page === "ctf"
      ) {
        return "Je respecte les règles IA du CTF.";
      }

      if (
        page === "statistics"
      ) {
        return "Je peux t'aider à comprendre ta progression.";
      }

      return "Besoin d'aide ? Je suis CyberBot.";
    };

  const cyberBotSvg =
    () => `

      <svg
        viewBox="0 0 64 64"
        width="100%"
        height="100%"
        aria-hidden="true"
      >

        <rect
          x="8"
          y="14"
          width="48"
          height="38"
          rx="10"
          fill="#111923"
          stroke="#e5484d"
          stroke-width="2"
        />

        <rect
          x="16"
          y="23"
          width="32"
          height="18"
          rx="5"
          fill="#080d14"
        />

        <circle
          cx="26"
          cy="32"
          r="3"
          fill="#e5484d"
        />

        <circle
          cx="38"
          cy="32"
          r="3"
          fill="#e5484d"
        />

        <path
          d="M26 38 Q32 42 38 38"
          fill="none"
          stroke="#8b98aa"
          stroke-width="2"
          stroke-linecap="round"
        />

        <path
          d="M32 14 V8"
          stroke="#e5484d"
          stroke-width="2"
        />

        <circle
          cx="32"
          cy="7"
          r="2"
          fill="#e5484d"
        />

      </svg>
    `;

  const mountCyberBot =
    () => {

      ensureCyberBotStyles();

      document
        .getElementById(
          "cyberbotWidget"
        )
        ?.remove();

      if (
        !state.me ||
        !state.appState.ai_enabled
      ) {
        return;
      }

      const widget =
        document.createElement(
          "div"
        );

      widget.id =
        "cyberbotWidget";

      widget.className =
        "show-bubble";

      widget.innerHTML = `

        <div
          class="cb-bubble"
        >
          ${esc(
            botHint()
          )}
        </div>

        <button
          class="cb-mascot"
          type="button"
          aria-label="Ouvrir CyberBot"
        >
          ${cyberBotSvg()}
        </button>
      `;

      document.body.appendChild(
        widget
      );

      const button =
        widget.querySelector(
          ".cb-mascot"
        );

      let start =
        null;

      let moved =
        false;

      const saved =
        localStorage.getItem(
          "cyberbot-pos"
        );

      if (saved) {

        try {

          const position =
            JSON.parse(
              saved
            );

          if (
            Number.isFinite(
              position.x
            ) &&
            Number.isFinite(
              position.y
            )
          ) {

            widget.style.right =
              "auto";

            widget.style.bottom =
              "auto";

            widget.style.left =
              `${Math.max(
                4,
                Math.min(
                  innerWidth - 75,
                  position.x
                )
              )}px`;

            widget.style.top =
              `${Math.max(
                4,
                Math.min(
                  innerHeight - 75,
                  position.y
                )
              )}px`;
          }

        } catch {
          // Position invalide :
          // on utilise la position par défaut.
        }
      }

      button.addEventListener(
        "pointerdown",
        event => {

          start = {
            x:
              event.clientX,

            y:
              event.clientY,

            left:
              widget.getBoundingClientRect()
                .left,

            top:
              widget.getBoundingClientRect()
                .top
          };

          moved =
            false;

          state.cyberBotDrag =
            true;

          button.setPointerCapture(
            event.pointerId
          );
        }
      );

      button.addEventListener(
        "pointermove",
        event => {

          if (
            !start ||
            !state.cyberBotDrag
          ) {
            return;
          }

          const dx =
            event.clientX -
            start.x;

          const dy =
            event.clientY -
            start.y;

          if (
            Math.abs(dx) +
              Math.abs(dy) >
            7
          ) {
            moved =
              true;
          }

          if (!moved) {
            return;
          }

          widget.style.right =
            "auto";

          widget.style.bottom =
            "auto";

          widget.style.left =
            `${Math.max(
              4,
              Math.min(
                innerWidth - 75,
                start.left + dx
              )
            )}px`;

          widget.style.top =
            `${Math.max(
              4,
              Math.min(
                innerHeight - 75,
                start.top + dy
              )
            )}px`;
        }
      );

      button.addEventListener(
        "pointerup",
        event => {

          if (
            start &&
            moved
          ) {

            const rect =
              widget.getBoundingClientRect();

            localStorage.setItem(
              "cyberbot-pos",
              JSON.stringify({
                x:
                  rect.left,
                y:
                  rect.top
              })
            );

          } else {

            showAiModal({
              ...state.cyberBotContext,

              page:
                state.cyberBotContext
                  ?.page ||
                state.page
            });
          }

          start =
            null;

          state.cyberBotDrag =
            false;

          try {
            button.releasePointerCapture(
              event.pointerId
            );
          } catch {
            // Rien à faire.
          }
        }
      );

      setTimeout(
        () =>
          widget.classList.remove(
            "show-bubble"
          ),
        5200
      );
    };

  /* =========================================================
     CONTEXT UPDATE
     ========================================================= */

  const setCyberBotContext =
    (
      context = {}
    ) => {

      state.cyberBotContext = {
        ...state.cyberBotContext,
        ...context,
        page:
          context.page ||
          state.page
      };

      const widget =
        document.getElementById(
          "cyberbotWidget"
        );

      const bubble =
        widget?.querySelector(
          ".cb-bubble"
        );

      if (bubble) {
        bubble.textContent =
          botHint();
      }
    };

  const removeCyberBot =
    () => {

      document
        .getElementById(
          "cyberbotWidget"
        )
        ?.remove();
    };

  /* =========================================================
     PAGE ASSISTANT
     ========================================================= */

  const assistant =
    async container => {

      ensureCyberBotStyles();

      const enabled =
        Boolean(
          state.appState.ai_enabled
        );

      container.innerHTML = `

        <section
          class="hero"
        >

          <span
            class="badge cyan"
          >
            Intelligence pédagogique
          </span>

          <h1>
            Assistant IA
          </h1>

          <p>
            CyberBot accompagne ton apprentissage
            en cybersécurité et peut utiliser le
            contexte de la plateforme pour fournir
            des explications plus pertinentes.
          </p>

        </section>

        ${
          enabled
            ? `

              <div
                class="grid cols2"
              >

                <div
                  class="card"
                >

                  <div
                    class="between"
                  >

                    <div>

                      <span
                        class="badge green"
                      >
                        Disponible
                      </span>

                      <h2>
                        CyberBot
                      </h2>

                    </div>

                    <strong
                      style="
                        font-size:28px;
                        letter-spacing:.04em;
                      "
                    >
                      CB
                    </strong>

                  </div>

                  <p>
                    Pose tes questions sur les cours,
                    les réseaux, les systèmes,
                    la cybersécurité ou les CTF.
                  </p>

                  <div
                    class="actions"
                  >

                    <button
                      class="btn primary"
                      id="openCyberBot"
                    >
                      Ouvrir CyberBot
                    </button>

                  </div>

                </div>

                <div
                  class="card"
                >

                  <span
                    class="muted"
                  >
                    CONTEXTE ACTUEL
                  </span>

                  <h2>
                    ${esc(
                      contextLabel(
                        state.cyberBotContext
                      )
                    )}
                  </h2>

                  <p>
                    CyberBot adapte son aide
                    au contexte de la page.
                  </p>

                  <div
                    class="actions"
                  >

                    <span
                      class="badge"
                    >
                      Cours
                    </span>

                    <span
                      class="badge"
                    >
                      CTF
                    </span>

                    <span
                      class="badge"
                    >
                      Réseaux
                    </span>

                    <span
                      class="badge"
                    >
                      Systèmes
                    </span>

                  </div>

                </div>

              </div>

              <div
                class="grid cols3 mt"
              >

                <div
                  class="card"
                >

                  <span
                    class="muted"
                  >
                    APPRENTISSAGE
                  </span>

                  <h3>
                    Explications
                  </h3>

                  <p>
                    Comprendre une notion,
                    une leçon ou une technologie
                    étape par étape.
                  </p>

                </div>

                <div
                  class="card"
                >

                  <span
                    class="muted"
                  >
                    NAVIGATION
                  </span>

                  <h3>
                    Accès rapide
                  </h3>

                  <p>
                    Retrouver un cours,
                    le calendrier ou les classements
                    avec une demande naturelle.
                  </p>

                </div>

                <div
                  class="card"
                >

                  <span
                    class="muted"
                  >
                    SOURCES
                  </span>

                  <h3>
                    Cours du club
                  </h3>

                  <p>
                    Les réponses peuvent pointer
                    vers les cours et leçons
                    publiés sur la plateforme.
                  </p>

                </div>

              </div>

              <div
                class="card mt"
              >

                <div
                  class="between"
                >

                  <div>

                    <span
                      class="muted"
                    >
                      POLITIQUE IA
                    </span>

                    <h2>
                      Utilisation pendant les CTF
                    </h2>

                  </div>

                  <span
                    class="badge yellow"
                  >
                    ${
                      state.appState.ai_ctf_mode ===
                      "disabled"
                        ? "Désactivé"
                        : state.appState.ai_ctf_mode ===
                          "hints"
                          ? "Indices"
                          : "Général"
                    }
                  </span>

                </div>

                <p>
                  ${
                    state.appState.ai_ctf_mode ===
                    "disabled"
                      ? "CyberBot est désactivé pendant une compétition ouverte."
                      : state.appState.ai_ctf_mode ===
                        "hints"
                        ? "Pendant un CTF, CyberBot peut fournir des indications pédagogiques sans donner directement la solution finale."
                        : "Pendant un CTF, les questions doivent rester générales et respecter les règles de la compétition."
                  }
                </p>

              </div>

            `
            : `

              <div
                class="card"
              >

                <span
                  class="badge yellow"
                >
                  Désactivé
                </span>

                <h2>
                  Assistant IA indisponible
                </h2>

                <p>
                  L'administrateur n'a pas encore
                  activé CyberBot pour les membres.
                </p>

              </div>

            `
        }
      `;

      const open =
        container.querySelector(
          "#openCyberBot"
        );

      if (open) {

        open.onclick =
          () =>
            showAiModal({
              page:
                "assistant"
            });
      }
    };

  return {
    assistant,
    askAi,
    showAiModal,
    mountCyberBot,
    removeCyberBot,
    setCyberBotContext
  };
};

export {
  createAssistant
};