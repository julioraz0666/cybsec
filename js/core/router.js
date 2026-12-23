import { state } from "./state.js";
import { esc, errFr } from "./utils.js";


const createRouter = ({
  setCyberBotContext,
  routeLabels,
  pages = {}
}) => {

  const go = async route => {

    state.page = route;

    setCyberBotContext({
      page: route
    });


    document
      .querySelectorAll(".nav-btn")
      .forEach(button => {

        button.classList.toggle(
          "active",
          button.dataset.r === route
        );

      });


    document
      .querySelector(".sidebar")
      ?.classList.remove("open");


    const content =
      document.getElementById(
        "content"
      );


    if (!content) {
      return;
    }


    content.innerHTML = `
      <div
        class="boot"
        style="min-height:280px"
      >
        Chargement…
      </div>
    `;


    const title =
      document.getElementById("pt");


    if (title) {

      title.textContent =
        routeLabels[route] ||
        route;

    }


    const page =
      pages[route] ||
      pages.dashboard;


    if (typeof page !== "function") {

      content.innerHTML = `
        <div class="card">

          <h2>
            Page indisponible
          </h2>

          <p>
            La page
            <strong>${esc(route)}</strong>
            n'est pas encore disponible.
          </p>

        </div>
      `;

      return;
    }


    try {

      await page(content);

    } catch (error) {

      console.error(
        `Erreur page ${route}`,
        error
      );


      content.innerHTML = `
        <div class="card">

          <h2>
            Erreur
          </h2>

          <p>
            ${esc(errFr(error))}
          </p>

        </div>
      `;

    }

  };


  const setPages = nextPages => {

    Object.assign(
      pages,
      nextPages
    );

  };


  return {
    go,
    setPages
  };

};


export {
  createRouter
};